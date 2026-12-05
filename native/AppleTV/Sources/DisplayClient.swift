import Foundation
import Security

private final class NoRedirect: NSObject, URLSessionTaskDelegate {
    func urlSession(_ session: URLSession, task: URLSessionTask,
                    willPerformHTTPRedirection response: HTTPURLResponse,
                    newRequest request: URLRequest,
                    completionHandler: @escaping (URLRequest?) -> Void) {
        completionHandler(nil)
    }
}

struct DisplayClient: DisplayService {
    let origin: URL
    private let session: URLSession
    private let credentialKey: [String: Any]

    init(origin: URL) throws {
        guard let parts = URLComponents(url: origin, resolvingAgainstBaseURL: false),
              parts.scheme?.lowercased() == "https", let host = parts.host, !host.isEmpty,
              parts.user == nil, parts.password == nil,
              parts.query == nil, parts.fragment == nil, ["", "/"].contains(parts.path)
        else { throw URLError(.badURL) }
        var root = parts
        root.scheme = "https"
        root.host = host.lowercased()
        if root.port == 443 { root.port = nil }
        root.path = ""
        guard let normalized = root.url else { throw URLError(.badURL) }
        self.origin = normalized
        let configuration = URLSessionConfiguration.ephemeral
        configuration.httpShouldSetCookies = false
        configuration.httpCookieStorage = nil
        configuration.urlCache = nil
        session = URLSession(configuration: configuration, delegate: NoRedirect(), delegateQueue: nil)
        credentialKey = [kSecClass as String: kSecClassGenericPassword,
                         kSecAttrService as String: "home-display.tv.session",
                         kSecAttrAccount as String: self.origin.absoluteString]
    }

    private func credential() throws -> String? {
        var query = credentialKey
        query[kSecReturnData as String] = true
        var data: CFTypeRef?
        let status = SecItemCopyMatching(query as CFDictionary, &data)
        if status == errSecItemNotFound { return nil }
        guard status == errSecSuccess, let bytes = data as? Data, let value = String(data: bytes, encoding: .utf8)
        else { throw NSError(domain: NSOSStatusErrorDomain, code: Int(status)) }
        return value
    }

    private func saveCredential(_ value: String) throws {
        let attributes: [String: Any] = [kSecValueData as String: Data(value.utf8),
                                          kSecAttrAccessible as String: kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly]
        var status = SecItemUpdate(credentialKey as CFDictionary, attributes as CFDictionary)
        if status == errSecItemNotFound {
            status = SecItemAdd(credentialKey.merging(attributes) { _, new in new } as CFDictionary, nil)
        }
        guard status == errSecSuccess else { throw NSError(domain: NSOSStatusErrorDomain, code: Int(status)) }
    }

    func forgetCredential() throws {
        let status = SecItemDelete(credentialKey as CFDictionary)
        guard status == errSecItemNotFound || status == errSecSuccess else {
            throw NSError(domain: NSOSStatusErrorDomain, code: Int(status))
        }
    }

    private func request(_ action: String, authenticated: Bool = false) throws -> URLRequest {
        var request = URLRequest(url: origin.appendingPathComponent("api/household/" + action))
        request.setValue(origin.absoluteString, forHTTPHeaderField: "Origin")
        if authenticated, let value = try credential() {
            request.setValue("home_display_display=" + value, forHTTPHeaderField: "Cookie")
        }
        return request
    }

    private func post<T: Encodable>(_ action: String, _ body: T, authenticated: Bool = false) async throws -> (Data, HTTPURLResponse) {
        var request = try request(action, authenticated: authenticated)
        request.httpMethod = "POST"
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.httpBody = try JSONEncoder().encode(body)
        request.timeoutInterval = 10
        let (data, response) = try await session.data(for: request)
        guard let http = response as? HTTPURLResponse else { throw URLError(.badServerResponse) }
        guard (200..<300).contains(http.statusCode) else { throw HTTPStatus(code: http.statusCode) }
        return (data, http)
    }

    func start() async throws -> PairChallenge {
        let (data, _) = try await post("pair-start", [String: String]())
        return try JSONDecoder().decode(PairChallenge.self, from: data)
    }

    func poll(_ challenge: PairChallenge) async throws -> PollResult {
        let (data, response) = try await post("pair-poll", ["id": challenge.id, "proof": challenge.proof])
        let result = try JSONDecoder().decode(PollResult.self, from: data)
        if result.paired {
            guard let header = response.value(forHTTPHeaderField: "Set-Cookie"),
                  let cookie = HTTPCookie.cookies(withResponseHeaderFields: ["Set-Cookie": header], for: origin)
                    .first(where: { $0.name == "home_display_display" && $0.isSecure && $0.path == "/api/household" })
            else { throw URLError(.cannotParseResponse) }
            try Task.checkCancellation()
            try saveCredential(cookie.value)
        }
        return result
    }

    func snapshot(_ cursor: SyncCursor) async throws -> SyncResult {
        let (data, _) = try await post("display-sync", cursor, authenticated: true)
        return try JSONDecoder().decode(SyncResult.self, from: data)
    }

    func householdTimeZone() async throws -> TimeZone {
        struct Defaults: Decodable { let timeZone: String }
        var request = URLRequest(url: origin.appendingPathComponent("household.json"))
        request.timeoutInterval = 10
        let (data, response) = try await session.data(for: request)
        guard (response as? HTTPURLResponse)?.statusCode == 200,
              let zone = try TimeZone(identifier: JSONDecoder().decode(Defaults.self, from: data).timeZone)
        else { throw URLError(.cannotParseResponse) }
        return zone
    }

    // Refresh after connecting so a write between the snapshot and subscription cannot be lost.
    // Dropped notifications are coalesced; each read covers every change since the last snapshot.
    func changes(transport: String?) -> ChangeFeed {
        var continuation: AsyncStream<Void>.Continuation!
        let events = AsyncStream<Void>(bufferingPolicy: .bufferingNewest(1)) { continuation = $0 }
        let output = continuation!
        let heartbeat = Task {
            while !Task.isCancelled {
                try await Task.sleep(nanoseconds: 15_000_000_000)
                output.yield(())
            }
        }
        let listener = Task {
            while !Task.isCancelled {
                do {
                    if transport == "websocket" {
                        var live = try request("display-live", authenticated: true)
                        var url = URLComponents(url: live.url!, resolvingAgainstBaseURL: false)!
                        url.scheme = "wss"
                        live.url = url.url
                        let socket = session.webSocketTask(with: live)
                        socket.resume()
                        try await withTaskCancellationHandler(operation: {
                            defer { socket.cancel(with: .goingAway, reason: nil) }
                            socket.sendPing { error in
                                if error == nil { output.yield(()) }
                            }
                            while !Task.isCancelled {
                                if case .string("refresh") = try await socket.receive() { output.yield(()) }
                            }
                        }, onCancel: { socket.cancel(with: .goingAway, reason: nil) })
                    } else if transport == "events" {
                        let (bytes, response) = try await session.bytes(for: request("display-events", authenticated: true))
                        guard (response as? HTTPURLResponse)?.statusCode == 200 else { throw URLError(.badServerResponse) }
                        output.yield(())
                        for try await line in bytes.lines where line == "data: refresh" { output.yield(()) }
                    } else { break }
                } catch {
                    if Task.isCancelled { break }
                }
                output.yield(())
                try await Task.sleep(nanoseconds: 3_000_000_000)
            }
        }
        return ChangeFeed(events: events) { heartbeat.cancel(); listener.cancel(); output.finish() }
    }
}
