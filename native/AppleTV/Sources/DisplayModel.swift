import Combine
import Foundation

@MainActor
final class DisplayModel: ObservableObject {
    enum State {
        case connecting
        case pairing(PairChallenge, until: Date, connected: Bool, removed: Bool)
        case clock(ClockConfiguration)
        case board(NativeBoardLayout)
        case chooseClock
    }

    @Published private(set) var state: State = .connecting
    @Published private(set) var reconnecting = false

    let clockRuntime = ClockRuntime()
    private let service: DisplayService
    private let wait: (UInt64) async throws -> Void
    private let now: () -> Date
    private var defaultZone: TimeZone?
    private var active: Task<Void, Never>?
    private var previouslyPaired = false
    private struct Pending {
        let challenge: PairChallenge
        let expiry: Date
        var connected = false
    }
    private var pending: Pending?

    init(service: DisplayService, now: @escaping () -> Date = Date.init,
         wait: @escaping (UInt64) async throws -> Void = { try await Task.sleep(nanoseconds: $0 * 1_000_000) }) {
        self.service = service
        self.wait = wait
        self.now = now
    }

    func run() async {
        // Serialize scene activations even if transport cancellation finishes late.
        let previous = active
        previous?.cancel()
        let next = Task {
            await previous?.value
            guard !Task.isCancelled else { return }
            await observe()
        }
        active = next
        await withTaskCancellationHandler(operation: { await next.value }, onCancel: { next.cancel() })
    }

    private func observe() async {
        // A foreground activation always re-authorizes before redisplaying a clock.
        state = .connecting
        while !Task.isCancelled {
            do {
                try await displayBoard()
            } catch let status as HTTPStatus where status.code == 401 {
                if Task.isCancelled { return }
                state = .connecting
                do {
                    try service.forgetCredential()
                    try await pair(removed: previouslyPaired)
                } catch {
                    if Task.isCancelled { return }
                    reconnecting = true
                    try? await wait(3000)
                }
            } catch {
                if Task.isCancelled { return }
                reconnecting = true
                try? await wait(3000)
            }
        }
    }

    private func pairingChallenge() async throws -> Pending {
        if let pending, pending.expiry > now() { return pending }
        pending = nil
        let started = now()
        let challenge = try await service.start()
        try Task.checkCancellation()
        let expiry = started.addingTimeInterval(TimeInterval(challenge.expiresIn ?? 600))
        let current = Pending(challenge: challenge, expiry: expiry)
        pending = current
        return current
    }

    private func pair(removed: Bool) async throws {
        var retryDelay: UInt64 = 1000
        while !Task.isCancelled {
            let current = try await pairingChallenge()
            reconnecting = false
            state = .pairing(current.challenge, until: current.expiry, connected: current.connected, removed: removed)
            while now() < current.expiry {
                try await wait(retryDelay)
                try Task.checkCancellation()
                guard now() < current.expiry else { break }
                do {
                    let result = try await service.poll(current.challenge)
                    try Task.checkCancellation()
                    if result.paired {
                        pending = nil
                        state = .connecting
                        return
                    }
                    let connected = result.connected == true
                    pending?.connected = connected
                    state = .pairing(current.challenge, until: current.expiry, connected: connected, removed: removed)
                    reconnecting = false
                    retryDelay = 1000
                } catch let status as HTTPStatus where status.code == 410 {
                    try Task.checkCancellation()
                    break
                } catch {
                    try Task.checkCancellation()
                    reconnecting = true
                    retryDelay = min(retryDelay * 2, 8000)
                }
            }
            pending = nil
            state = .connecting
        }
        throw CancellationError()
    }

    private func displayBoard() async throws {
        var cursor = SyncCursor()
        let initial = try await service.snapshot(cursor)
        try Task.checkCancellation()
        previouslyPaired = true
        pending = nil
        try await apply(initial, cursor: &cursor)
        let feed = service.changes(transport: initial.transport)
        defer { feed.close() }
        for await _ in feed.events {
            try Task.checkCancellation()
            let update = try await service.snapshot(cursor)
            do {
                try await apply(update, cursor: &cursor)
            } catch is SyncCursor.MissingBaseline {
                cursor = SyncCursor()
                let full = try await service.snapshot(cursor)
                try await apply(full, cursor: &cursor)
            }
        }
    }

    private func apply(_ result: SyncResult, cursor: inout SyncCursor) async throws {
        try Task.checkCancellation()
        reconnecting = false
        guard case let .replaceBoard(replacement) = try cursor.accept(result) else { return }
        if let profile = replacement {
            if profile.timeZone == nil && defaultZone == nil {
                defaultZone = try await service.householdTimeZone()
            }
            try Task.checkCancellation()
            let zone = defaultZone ?? .current
            if let options = profile.fullscreenClock(defaultZone: zone), clockRuntime.supports(size: "F", mode: options.mode) {
                state = .clock(options)
            } else if let board = NativeBoardLayout(profile: profile, defaultZone: zone, supportsClock: clockRuntime.supports) {
                state = .board(board)
            } else { state = .chooseClock }
        } else { state = .chooseClock }
    }
}
