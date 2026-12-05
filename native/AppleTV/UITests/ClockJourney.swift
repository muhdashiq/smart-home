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

    private func phoneAction(_ name: String, body: [String: String] = [:]) async throws -> Date {
        var request = URLRequest(url: origin.appendingPathComponent("__fixture/phone/" + name))
        request.httpMethod = "POST"
        request.timeoutInterval = 90
        request.setValue(origin.absoluteString, forHTTPHeaderField: "Origin")
        request.setValue("ClockJourney", forHTTPHeaderField: "X-Simulator-Fixture")
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.httpBody = try JSONSerialization.data(withJSONObject: body)
        let (data, response) = try await session.data(for: request)
        let http = try XCTUnwrap(response as? HTTPURLResponse)
        XCTAssertEqual(http.statusCode, 200, "Phone UI action failed: " + name)
        struct Action: Decodable { let startedAt: Double }
        let event = try JSONDecoder().decode(Action.self, from: data)
        return Date(timeIntervalSince1970: event.startedAt / 1000)
    }

    private func editBoard(profileID: String, change: (inout [[String: Any]]) throws -> Void) async throws {
        var planner = try await api("planner")
        var profiles = try XCTUnwrap(planner["displays"] as? [[String: Any]])
        let index = try XCTUnwrap(profiles.firstIndex { ($0["id"] as? String) == profileID })
        var boards = try XCTUnwrap(profiles[index]["customViews"] as? [[String: Any]])
        var widgets = try XCTUnwrap(boards.first?["widgets"] as? [[String: Any]])
        try change(&widgets)
        boards[0]["widgets"] = widgets
        profiles[index]["customViews"] = boards
        planner["displays"] = profiles
        _ = try await api("planner", method: "PUT", body: planner)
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

        let pairingStarted = try await phoneAction("pair", body: ["code": original])

        let clock = app.staticTexts["digitalClock"]
        XCTAssertTrue(clock.waitForExistence(timeout: 30))
        print(String(format: "Phone Find display tap to first simulator Clock observation: %.3f s", Date().timeIntervalSince(pairingStarted)))
        XCTAssertEqual(clock.label.filter { $0 == ":" }.count, 1, "New clock should show hours and minutes")

        _ = try await api("unlock", method: "POST", body: ["code": "SIMULATOR-HOUSEHOLD-ONLY"])
        let records = try await api("devices")
        let devices = try XCTUnwrap(records["devices"] as? [[String: Any]])
        XCTAssertEqual(devices.count, 1)
        let device = try XCTUnwrap(devices.first)
        let deviceID = try XCTUnwrap(device["id"] as? String)
        let profileID = try XCTUnwrap(device["profileId"] as? String)
        let editStarted = try await phoneAction("seconds")

        let withSeconds = NSPredicate { _, _ in clock.exists && clock.label.filter { $0 == ":" }.count == 2 }
        let updated = XCTNSPredicateExpectation(predicate: withSeconds, object: clock)
        await fulfillment(of: [updated], timeout: 30)
        print(String(format: "Phone Done tap to visible seconds on the simulator: %.3f s", Date().timeIntervalSince(editStarted)))
        let firstLabel = clock.label
        let ticking = XCTNSPredicateExpectation(predicate: NSPredicate { _, _ in
            clock.exists && clock.label != firstLabel && clock.label.filter { $0 == ":" }.count == 2
        }, object: clock)
        await fulfillment(of: [ticking], timeout: 8)

        var fullscreen: [String: Any] = [:]
        try await editBoard(profileID: profileID) { widgets in
            fullscreen = try XCTUnwrap(widgets.first)
            var settings = try XCTUnwrap(widgets[0]["settings"] as? [String: Any])
            XCTAssertEqual(settings["showSeconds"] as? Bool, true)
            settings["mode"] = "Analog"
            widgets[0]["settings"] = settings
            widgets[0]["size"] = "M"
            widgets.append(["id": "w-aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa", "type": "list", "size": "M",
                            "seconds": 60, "motion": "none"])
        }
        let analog = app.descendants(matching: .any)["analogClock"].firstMatch
        let placeholder = app.descendants(matching: .any)["unsupportedWidget"].firstMatch
        XCTAssertTrue(analog.waitForExistence(timeout: 30), "A supported Clock should occupy the first grid slot")
        XCTAssertTrue(placeholder.waitForExistence(timeout: 30), "The list slot should explain its unavailable renderer")
        XCTAssertLessThan(analog.frame.midX, placeholder.frame.midX, "The two widgets should occupy distinct grid columns")
        try await editBoard(profileID: profileID) { widgets in
            var settings = try XCTUnwrap(widgets[0]["settings"] as? [String: Any])
            settings["mode"] = "Word"
            widgets[0]["settings"] = settings
        }
        XCTAssertTrue(app.descendants(matching: .any)["wordClock"].firstMatch.waitForExistence(timeout: 30))
        XCTAssertTrue(placeholder.exists, "Changing the Clock should preserve the neighboring widget")
        try await editBoard(profileID: profileID) { $0 = [fullscreen] }
        XCTAssertTrue(clock.waitForExistence(timeout: 30), "The fullscreen digital clock should be restored")
        XCTAssertFalse(placeholder.exists)

        app.terminate()
        app.launch()
        XCTAssertTrue(clock.waitForExistence(timeout: 30), "The saved display credential should survive relaunch")
        XCTAssertEqual(clock.label.filter { $0 == ":" }.count, 2)
        _ = try await api("devices?id=" + deviceID, method: "DELETE")
        XCTAssertTrue(pairingCode.waitForExistence(timeout: 30), "Revoking the TV should clear the clock")
        XCTAssertFalse(clock.exists)
    }
}
