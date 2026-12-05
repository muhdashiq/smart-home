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
}

struct DisplayProfile: Decodable {
    struct Board: Decodable {
        struct Widget: Decodable {
            let type: String
            let size: String
            let settings: ClockOptions?
        }
        let id: String
        let widgets: [Widget]
    }

    let id: String
    let views: [String]
    let customViews: [Board]?
    let timeZone: String?
    let clockFormat: String?
    let burnIn: Bool?
    let theme: String?

    func fullscreenClock(defaultZone: TimeZone) -> ClockConfiguration? {
        guard let board = customViews?.first(where: { $0.id == views.first }),
              board.widgets.count == 1,
              let widget = board.widgets.first, widget.type == "clock", widget.size == "F",
              widget.settings?.mode == nil || widget.settings?.mode == "Digital" else { return nil }

        let options = widget.settings
        let hour24: Bool
        switch options?.format {
        case "24-hour": hour24 = true
        case "12-hour": hour24 = false
        default: hour24 = clockFormat == "24"
        }
        return ClockConfiguration(timeZone: timeZone.flatMap(TimeZone.init(identifier:)) ?? defaultZone,
                                  hour24: hour24, showSeconds: options?.showSeconds ?? false,
                                  showDate: options?.showDate ?? true, burnIn: burnIn ?? true, theme: theme)
    }
}

struct ClockConfiguration {
    let timeZone: TimeZone
    let hour24: Bool
    let showSeconds: Bool
    let showDate: Bool
    let burnIn: Bool
    let theme: String?
}

struct SyncResult: Decodable {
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
    var since: Int?
    var profile: String?
    var appearanceRevision: Int?
    var photoOverride: Bool?

    mutating func advance(_ result: SyncResult) {
        guard result.unchanged != true else { return }
        since = result.revision
        profile = result.screen?.id
        appearanceRevision = result.appearanceRevision
        photoOverride = result.photoOverride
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
