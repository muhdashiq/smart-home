import Foundation
import XCTest

final class ClockJourney: XCTestCase {
    // The CI harness creates a new simulator and a temporary household on loopback.
    private let origin = URL(string: "https://127.0.0.1:18443")!
    private let session = URLSession(configuration: .ephemeral)
    private var cookie = ""

    private func api(_ action: String, method: String = "GET", body: [String: Any]? = nil) async throws -> [String: Any] {
        var request = URLRequest(url: URL(string: "/api/household/" + action, relativeTo: origin)!)
        request.httpMethod = method
        request.timeoutInterval = 15
        request.setValue(origin.absoluteString, forHTTPHeaderField: "Origin")
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        if !cookie.isEmpty { request.setValue(cookie, forHTTPHeaderField: "Cookie") }
        if let body { request.httpBody = try JSONSerialization.data(withJSONObject: body) }
        let (data, response) = try await session.data(for: request)
        let http = try XCTUnwrap(response as? HTTPURLResponse)
        guard http.statusCode == 200 else {
            throw NSError(domain: "Companion API", code: http.statusCode,
                          userInfo: [NSLocalizedDescriptionKey: "\(method) \(action) failed (\(http.statusCode))"])
        }
        if action == "unlock" {
            let header = try XCTUnwrap(http.value(forHTTPHeaderField: "Set-Cookie"))
            cookie = String(try XCTUnwrap(header.split(separator: ";").first))
        }
        return try XCTUnwrap(JSONSerialization.jsonObject(with: data) as? [String: Any])
    }

    @MainActor
    func testPairChangeClockRelaunchAndRemove() async throws {
        continueAfterFailure = false
        let app = XCUIApplication()
        app.launch()
        let pairingCode = app.staticTexts["pairingCode"]
        XCTAssertTrue(pairingCode.waitForExistence(timeout: 45), "Display should show a new pairing code")
        let original = pairingCode.label.replacingOccurrences(of: " ", with: "")
        XCTAssertNotNil(original.range(of: #"^[A-Z2-9]{6}$"#, options: .regularExpression))

        _ = try await api("unlock", method: "POST", body: ["code": "SIMULATOR-HOUSEHOLD-ONLY"])
        let challenge = try await api("pair-lookup", method: "POST", body: ["shortCode": original])
        let challengeID = try XCTUnwrap(challenge["id"] as? String)
        _ = try await api("pair-approve", method: "POST",
                          body: ["id": challengeID, "name": "CI Apple TV", "template": "ambient"])

        let clock = app.staticTexts["digitalClock"]
        XCTAssertTrue(clock.waitForExistence(timeout: 30))
        XCTAssertEqual(clock.label.filter { $0 == ":" }.count, 1, "New clock should show hours and minutes")

        let records = try await api("devices")
        let devices = try XCTUnwrap(records["devices"] as? [[String: Any]])
        XCTAssertEqual(devices.count, 1)
        let device = try XCTUnwrap(devices.first)
        let deviceID = try XCTUnwrap(device["id"] as? String)
        let profileID = try XCTUnwrap(device["profileId"] as? String)
        var planner = try await api("planner")
        var profiles = try XCTUnwrap(planner["displays"] as? [[String: Any]])
        let index = try XCTUnwrap(profiles.firstIndex { ($0["id"] as? String) == profileID })
        var boards = try XCTUnwrap(profiles[index]["customViews"] as? [[String: Any]])
        var widgets = try XCTUnwrap(boards.first?["widgets"] as? [[String: Any]])
        XCTAssertEqual(widgets.first?["type"] as? String, "clock")
        var settings = widgets[0]["settings"] as? [String: Any] ?? [:]
        settings["showSeconds"] = true
        widgets[0]["settings"] = settings
        boards[0]["widgets"] = widgets
        profiles[index]["customViews"] = boards
        planner["displays"] = profiles
        _ = try await api("planner", method: "PUT", body: planner)

        let withSeconds = NSPredicate { _, _ in clock.exists && clock.label.filter { $0 == ":" }.count == 2 }
        let updated = XCTNSPredicateExpectation(predicate: withSeconds, object: clock)
        await fulfillment(of: [updated], timeout: 30)
        let firstLabel = clock.label
        let ticking = XCTNSPredicateExpectation(predicate: NSPredicate { _, _ in
            clock.exists && clock.label != firstLabel && clock.label.filter { $0 == ":" }.count == 2
        }, object: clock)
        await fulfillment(of: [ticking], timeout: 8)

        app.terminate()
        app.launch()
        XCTAssertTrue(clock.waitForExistence(timeout: 30), "The saved display credential should survive relaunch")
        XCTAssertEqual(clock.label.filter { $0 == ":" }.count, 2)
        _ = try await api("devices?id=" + deviceID, method: "DELETE")
        XCTAssertTrue(pairingCode.waitForExistence(timeout: 30), "Revoking the TV should clear the clock")
        XCTAssertFalse(clock.exists)
    }
}
