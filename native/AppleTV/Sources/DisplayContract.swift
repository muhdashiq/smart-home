import Foundation

struct PairChallenge: Decodable {
    let id: String
    let shortCode: String
    let proof: String
    let expiresIn: Int?

    static func manualURL(on origin: URL) -> URL {
        origin.appendingPathComponent("planner/")
    }

    func link(on origin: URL) -> URL {
        var parts = URLComponents(url: Self.manualURL(on: origin), resolvingAgainstBaseURL: false)!
        parts.fragment = "pair=" + id
        return parts.url!
    }
}

struct PollResult: Decodable {
    let paired: Bool
    let connected: Bool?
}

struct ClockOptions: Decodable {
    let format: String?
    let showSeconds: Bool?
    let showDate: Bool?
    let mode: String?
    let style: String?
    let cities: [String]?
    let city: String?
    let dayNight: Bool?
    let accent: String?
}

struct DisplayProfile: Decodable {
    struct Board: Decodable {
        struct Widget: Decodable {
            let id: String?
            let type: String
            let size: String
            let settings: ClockOptions?
        }
        let id: String
        let name: String?
        let layout: String?
        let slots: [NativeBoardLayout.Slot]?
        let widgets: [Widget]
    }

    let id: String
    let views: [String]
    let customViews: [Board]?
    let timeZone: String?
    let clockFormat: String?
    let burnIn: Bool?
    let theme: String?

    var activeCustomBoard: Board? {
        customViews?.first(where: { $0.id == views.first })
    }

    func fullscreenClock(defaultZone: TimeZone) -> ClockConfiguration? {
        guard let board = activeCustomBoard, board.widgets.count == 1,
              let widget = board.widgets.first, widget.size == "F" else { return nil }
        return clockConfiguration(for: widget, defaultZone: defaultZone)
    }

    func clockConfiguration(for widget: Board.Widget, defaultZone: TimeZone) -> ClockConfiguration? {
        guard widget.type == "clock", ["S", "M", "L", "W", "F", "compact", "wide"].contains(widget.size) else { return nil }
        let options = widget.settings
        let mode = options?.mode ?? "Digital"
        guard ["Digital", "Analog", "Word", "Flip"].contains(mode) else { return nil }
        let hour24: Bool
        switch options?.format {
        case "24-hour": hour24 = true
        case "12-hour": hour24 = false
        default: hour24 = clockFormat == "24"
        }
        return ClockConfiguration(timeZone: timeZone.flatMap(TimeZone.init(identifier:)) ?? defaultZone,
                                  hour24: hour24, showSeconds: options?.showSeconds ?? false,
                                  showDate: options?.showDate ?? true, burnIn: burnIn ?? true, theme: theme,
                                  mode: mode, style: options?.style ?? "Minimal",
                                  cities: options?.cities ?? options?.city.map { [$0] } ?? [],
                                  dayNight: options?.dayNight ?? true, accent: options?.accent ?? "Theme")
    }
}

struct ClockConfiguration {
    let timeZone: TimeZone
    let hour24: Bool
    let showSeconds: Bool
    let showDate: Bool
    let burnIn: Bool
    let theme: String?
    let mode: String
    let style: String
    let cities: [String]
    let dayNight: Bool
    let accent: String
}

struct DisplayDelta: Decodable {
    struct Changes: Decodable {
        // A removed or unavailable board is always sent as a full snapshot.
        let screen: DisplayProfile?
    }
    let base: String
    let since: Int
    let changes: Changes
}

struct SyncResult: Decodable {
    let baseline: String?
    let delta: DisplayDelta?
    let revision: Int?
    let unchanged: Bool?
    let screen: DisplayProfile?
    let appearanceRevision: Int?
    let photoOverride: Bool?
    let transport: String?
}

// Matching profile, appearance and photo override lets the service safely omit an unchanged board.
struct SyncCursor: Encodable {
    let screen = "default"
    let build = "tvos-clock-1"
    let syncProtocol = "changes-v1"
    let boardGeometry = 1
    var baseline: String?
    var since: Int?
    var profile: String?
    var appearanceRevision: Int?
    var photoOverride: Bool?

    enum Update {
        case keepBoard
        case replaceBoard(DisplayProfile?)
    }

    struct MissingBaseline: Error {}

    mutating func accept(_ result: SyncResult) throws -> Update {
        if let delta = result.delta {
            guard let since, since < Int.max, delta.since == since, delta.base == baseline,
                  result.baseline != nil, result.revision == since + 1,
                  appearanceRevision == result.appearanceRevision, photoOverride == result.photoOverride else {
                throw MissingBaseline()
            }
            if let replacement = delta.changes.screen, replacement.id != profile { throw MissingBaseline() }
            self.since = result.revision
            baseline = result.baseline
            return delta.changes.screen.map(Update.replaceBoard) ?? .keepBoard
        }
        if result.unchanged == true {
            guard since != nil, result.baseline == baseline else { throw MissingBaseline() }
            return .keepBoard
        }
        guard result.revision != nil else { throw MissingBaseline() }
        since = result.revision
        profile = result.screen?.id
        appearanceRevision = result.appearanceRevision
        photoOverride = result.photoOverride
        baseline = result.baseline
        return .replaceBoard(result.screen)
    }
}

struct HTTPStatus: Error {
    let code: Int
}

struct ChangeFeed {
    let events: AsyncStream<Void>
    let close: () -> Void
}

protocol DisplayService {
    var origin: URL { get }
    func start() async throws -> PairChallenge
    func poll(_ challenge: PairChallenge) async throws -> PollResult
    func snapshot(_ cursor: SyncCursor) async throws -> SyncResult
    func householdTimeZone() async throws -> TimeZone
    func forgetCredential() throws
    func changes(transport: String?) -> ChangeFeed
}
