import Combine
import Foundation

private func assertThat(_ condition: @autoclosure () -> Bool, _ message: String) {
    guard condition() else { fatalError(message) }
}

// Ordered server responses exercise the same driver that the tvOS view uses.
private final class Rehearsal: DisplayService {
    let origin = URL(string: "https://display.example")!
    private(set) var starts = 0
    private(set) var proofs: [String] = []
    private(set) var cleared = 0
    private(set) var feedsClosed = 0
    private(set) var defaultReads = 0
    private var reads = 0

    func start() async throws -> PairChallenge {
        starts += 1
        return PairChallenge(id: "device-\(starts)", shortCode: "12345\(starts)", proof: "local-\(starts)", expiresIn: 600)
    }

    func poll(_ challenge: PairChallenge) async throws -> PollResult {
        proofs.append(challenge.proof)
        switch proofs.count {
        case 1: throw URLError(.timedOut)
        case 2: throw HTTPStatus(code: 410)
        case 3: return PollResult(paired: false, connected: true)
        case 4: return PollResult(paired: true, connected: nil)
        default:
            try await Task.sleep(nanoseconds: 60_000_000_000)
            throw CancellationError()
        }
    }

    func snapshot(_ cursor: SyncCursor) async throws -> SyncResult {
        reads += 1
        switch reads {
        case 1: throw HTTPStatus(code: 401)
        case 2:
            assertThat(cursor.since == nil, "Newly paired TV needs a full snapshot")
            return try Self.result(3, format: "12-hour", seconds: false)
        case 3:
            assertThat(cursor.since == 3 && cursor.profile == "ambient" && cursor.appearanceRevision == 2, "Incorrect cursor")
            return try Self.result(9, format: "24-hour", seconds: true)
        case 4:
            let delta = #"{"revision":10,"appearanceRevision":2,"photoOverride":false,"baseline":"ten","delta":{"base":"v9","since":9,"changes":{"events":[]}}}"#
            return try JSONDecoder().decode(SyncResult.self, from: Data(delta.utf8))
        case 5:
            assertThat(cursor.since == 10 && cursor.baseline == "ten", "Content-only delta preserves clock and advances cursor")
            let stale = #"{"revision":11,"baseline":"wrong","delta":{"base":"v9","since":9,"changes":{}}}"#
            return try JSONDecoder().decode(SyncResult.self, from: Data(stale.utf8))
        case 6:
            assertThat(cursor.since == nil && cursor.baseline == nil, "Wrong base requires a fresh snapshot")
            return try Self.result(11, format: "24-hour", seconds: true)
        case 7:
            assertThat(cursor.since == 11, "Full snapshot after revision gap should become current")
            return try JSONDecoder().decode(SyncResult.self, from: Data(#"{"unchanged":true,"baseline":"v11"}"#.utf8))
        case 8:
            assertThat(cursor.since == 11, "Unchanged snapshot must keep revision")
            throw HTTPStatus(code: 401)
        default: fatalError("Unexpected sync")
        }
    }

    static func result(_ revision: Int, format: String, seconds: Bool) throws -> SyncResult {
        let json = """
        {"revision":\(revision),"baseline":"v\(revision)","appearanceRevision":2,"photoOverride":false,"transport":"websocket",
         "screen":{"id":"ambient","views":["v1"],"clockFormat":"24","customViews":[{"id":"v1","widgets":[
         {"type":"clock","size":"F","settings":{"format":"\(format)","showSeconds":\(seconds)}}]}]}}
        """
        return try JSONDecoder().decode(SyncResult.self, from: Data(json.utf8))
    }

    func forgetCredential() throws { cleared += 1 }
    func householdTimeZone() async throws -> TimeZone {
        defaultReads += 1
        return TimeZone(identifier: "Asia/Kolkata")!
    }
    func changes(transport: String?) -> ChangeFeed {
        assertThat(transport == "websocket", "Wrong subscription")
        let events = AsyncStream<Void> { output in
            for _ in 0..<5 { output.yield(()) }
            output.finish()
        }
        return ChangeFeed(events: events) { self.feedsClosed += 1 }
    }
}

// A response can already be in flight when tvOS backgrounds, and arrive after a new activation.
private actor InterruptedPairing: DisplayService {
    let origin = URL(string: "https://display.example")!
    private(set) var starts = 0
    private(set) var polled: [String] = []
    private var paired = false
    private var suspended: CheckedContinuation<Void, Never>?
    var hasSuspendedPoll: Bool { suspended != nil }

    func start() async throws -> PairChallenge {
        starts += 1
        return PairChallenge(id: "scan-\(starts)", shortCode: "00000\(starts)", proof: "secret-\(starts)", expiresIn: 600)
    }
    func poll(_ challenge: PairChallenge) async throws -> PollResult {
        polled.append(challenge.proof)
        if polled.count == 1 {
            await withCheckedContinuation { suspended = $0 }
            throw HTTPStatus(code: 410)
        }
        paired = true
        return PollResult(paired: true, connected: nil)
    }
    func finishLateResponse() { suspended?.resume(); suspended = nil }
    func snapshot(_ cursor: SyncCursor) async throws -> SyncResult {
        guard paired else { throw HTTPStatus(code: 401) }
        return try Rehearsal.result(1, format: "12-hour", seconds: true)
    }
    func householdTimeZone() async throws -> TimeZone { .current }
    nonisolated func forgetCredential() throws {}
    nonisolated func changes(transport: String?) -> ChangeFeed {
        let (events, continuation) = AsyncStream<Void>.makeStream()
        return ChangeFeed(events: events) { continuation.finish() }
    }
}

@MainActor
private func checkInterruption(backgroundSeconds: Double) async throws {
    let service = InterruptedPairing()
    var instant = Date()
    let model = DisplayModel(service: service, now: { instant }, wait: { _ in try Task.checkCancellation() })
    let first = Task { await model.run() }
    let deadline = Date().addingTimeInterval(5)
    while !(await service.hasSuspendedPoll) && Date() < deadline { try await Task.sleep(nanoseconds: 1_000_000) }
    guard await service.hasSuspendedPoll else { fatalError("Never reached first poll") }
    first.cancel()
    instant.addTimeInterval(backgroundSeconds)
    let resumed = Task { await model.run() }
    await Task.yield()
    await service.finishLateResponse()
    await first.value
    while Date() < deadline {
        if case .clock = model.state { break }
        try await Task.sleep(nanoseconds: 1_000_000)
    }
    resumed.cancel()
    await resumed.value
    guard case .clock = model.state else { fatalError("Phone approval was lost during scene reactivation") }
    let count = await service.starts
    let proofs = await service.polled
    let expected = backgroundSeconds < 600 ? 1 : 2
    assertThat(count == expected && proofs == ["secret-1", "secret-\(expected)"],
               "Keep an unexpired scan across interruption, replace an expired scan")
}

// Keep historic portrait widths when present, and accept explicit standard-template
// frames (M = 4×2) without rescaling. Validate both axes before SwiftUI draws.
private func checkBoardLayout() throws {
    func frame(_ col: Int, _ row: Int, _ width: Int, _ height: Int) -> [String: Int] {
        ["col": col, "row": row, "width": width, "height": height]
    }
    let widgets = [
        ["id": "a", "type": "clock", "size": "M"],
        ["id": "b", "type": "calendar", "size": "S"]
    ]
    func decode(_ slots: [[String: Any]], widgets placed: [[String: String]] = []) throws -> NativeBoardLayout? {
        let board: [String: Any] = ["id": "v", "name": "Kitchen", "layout": "board",
                                    "widgets": placed.isEmpty ? widgets : placed, "slots": slots]
        let input: [String: Any] = ["id": "p", "views": ["v"], "customViews": [board]]
        let data = try JSONSerialization.data(withJSONObject: input)
        let profile = try JSONDecoder().decode(DisplayProfile.self, from: data)
        return NativeBoardLayout(profile: profile, defaultZone: .current, supportsClock: { _, _ in true })
    }

    let calendar: [String: Any] = ["title": "Calendar", "landscape": frame(1, 1, 2, 2), "portrait": frame(5, 1, 2, 2)]
    for width in [3, 4] {
        let clock: [String: Any] = ["title": "Clock", "landscape": frame(7, 3, 4, 2), "portrait": frame(1, 1, width, 2)]
        let layout = try decode([clock, calendar])
        assertThat(layout?.cells.count == 2 && layout?.cells[0].id == "a" && layout?.cells[0].landscape.col == 7
                   && layout?.cells[0].portrait.width == width && layout?.cells[0].clock != nil,
                   "Use the supplied frames in each orientation")
        assertThat(layout?.cells[1].title == "Calendar" && layout?.cells[1].clock == nil, "Preserve a named placeholder")
        var overlap = calendar
        overlap["portrait"] = frame(2, 1, 2, 2)
        let overlapping = try decode([clock, overlap])
        assertThat(overlapping == nil, "Reject overlap in either orientation")
        var outside = calendar
        outside["landscape"] = frame(Int.max, 1, 2, 2)
        let invalid = try decode([clock, outside])
        assertThat(invalid == nil, "Reject out-of-bounds positions before arithmetic")
    }

    let single: [String: Any] = ["title": "Clock", "landscape": frame(1, 1, 2, 2), "portrait": frame(1, 1, 2, 2)]
    let sizes = [("S", 2, 2, 2, 2), ("M", 4, 2, 3, 2), ("L", 4, 4, 3, 4),
                 ("W", 8, 2, 6, 2), ("F", 12, 6, 6, 10)]
    for (size, w, h, pw, ph) in sizes {
        let slot: [String: Any] = ["title": "Clock", "landscape": frame(1, 1, w, h), "portrait": frame(1, 1, pw, ph)]
        let layout = try decode([slot], widgets: [["type": "clock", "size": size]])
        assertThat(layout?.cells[0].clock != nil, "Clock declared size should render")
    }
    let statusWall = (0..<15).map { index -> [String: Any] in
        ["title": "Clock", "landscape": frame(1 + 2 * (index % 6), 1 + 2 * (index / 6), 2, 2),
         "portrait": frame(1 + 2 * (index % 3), 1 + 2 * (index / 3), 2, 2)]
    }
    let filledWall = try decode(statusWall, widgets: Array(repeating: ["type": "clock", "size": "S"], count: 15))
    assertThat(filledWall?.cells.count == 15, "Status wall preserves all fifteen slots")
    let wrongSize = try decode([single], widgets: [["type": "clock", "size": "F"]])
    assertThat(wrongSize == nil, "Reject a slot whose declared size differs from its frames")
    let countMismatch = try decode([single])
    assertThat(countMismatch == nil, "Reject a partial set of frames")
}

@main
private struct ContractCheck {
    @MainActor static func main() async throws {
        try checkBoardLayout()
        let api = Rehearsal()
        let model = DisplayModel(service: api, wait: { _ in try Task.checkCancellation(); await Task.yield() })
        var claims: [String] = []
        var clocks: [ClockConfiguration] = []
        var removed = false
        let observation = model.$state.sink { state in
            switch state {
            case let .pairing(challenge, _, connected, wasRemoved):
                assertThat(challenge.link(on: api.origin).absoluteString == "https://display.example/planner/#pair=" + challenge.id,
                           "QR should carry only the claim ID")
                if connected { claims.append(challenge.id) }
                removed = wasRemoved
            case let .clock(options): clocks.append(options)
            default: break
            }
        }
        let run = Task { await model.run() }
        let deadline = Date().addingTimeInterval(3)
        while !removed && Date() < deadline { try await Task.sleep(nanoseconds: 1_000_000) }
        run.cancel()
        await run.value
        observation.cancel()
        assertThat(removed && api.starts == 3 && api.cleared == 2, "Expiry/revocation should create fresh codes")
        assertThat(Array(api.proofs.prefix(4)) == ["local-1", "local-1", "local-2", "local-2"], "Retry must retain proof")
        assertThat(claims == ["device-2"], "Phone-connected state was missing")
        assertThat(clocks.count == 3 && !clocks[0].hour24 && !clocks[0].showSeconds && clocks[1].hour24 && clocks[1].showSeconds,
                   "A phone edit should change visible format and seconds")
        assertThat(clocks[1].timeZone.identifier == "Asia/Kolkata" && api.defaultReads == 1, "Use household timezone")
        assertThat(api.feedsClosed == 1, "Revoked TV must close its display subscription")
        let date = Date(timeIntervalSince1970: 17 * 3600)
        let utc = TimeZone(identifier: "UTC")!
        let runtime = model.clockRuntime
        let time = runtime.render(date: date, timeZone: utc, hour24: true, showSeconds: false)
        assertThat(time != runtime.render(date: date, timeZone: utc, hour24: false, showSeconds: false), "12/24 edit")
        assertThat(time != runtime.render(date: date, timeZone: utc, hour24: true, showSeconds: true), "Seconds edit")
        assertThat(time != runtime.render(date: date, timeZone: clocks[1].timeZone, hour24: true, showSeconds: false), "Time zone edit")

        for mode in ["Digital", "Analog", "Word", "Flip"] {
            let json = """
            {"id":"test","views":["v"],"customViews":[{"id":"v","widgets":[{"type":"clock","size":"F",
            "settings":{"mode":"\(mode)","style":"Outline","city":"Tokyo","dayNight":false,"accent":"Blue"}}]}]}
            """
            let profile = try JSONDecoder().decode(DisplayProfile.self, from: Data(json.utf8))
            let clock = profile.fullscreenClock(defaultZone: utc)
            assertThat(clock?.mode == mode && clock?.style == "Outline" && clock?.cities == ["Tokyo"]
                       && clock?.dayNight == false && clock?.accent == "Blue", "Configured clock preferences survive decoding")
        }
        for bad in ["http://display.example", "https://name@display.example", "https://display.example/other"] {
            assertThat((try? DisplayClient(origin: URL(string: bad)!)) == nil, "Reject unsafe service origin")
        }
        let canonical = try DisplayClient(origin: URL(string: "HTTPS://DISPLAY.EXAMPLE:443/")!)
        assertThat(canonical.origin.absoluteString == "https://display.example", "Canonical HTTPS Origin must match the service")
        let valid = try DisplayClient(origin: URL(string: "https://DISPLAY.EXAMPLE:8443/")!)
        assertThat(valid.origin.absoluteString == "https://display.example:8443", "Origin header must preserve port")
        assertThat(PairChallenge.manualURL(on: valid.origin).absoluteString == "https://display.example:8443/planner/",
                   "Manual entry must point to the same host and port as the QR")
        try await checkInterruption(backgroundSeconds: 10)
        try await checkInterruption(backgroundSeconds: 601)
        print("Passed app-interruption, expiry, origin, native Clock contract, pairing recovery, revision jump, live edit and revocation.")
    }
}
