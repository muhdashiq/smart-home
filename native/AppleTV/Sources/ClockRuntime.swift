import Foundation
import JavaScriptCore

/// Reads only the first-party Clock package installed with the app. Each loaded
/// package owns a JSContext with no native callbacks, I/O, credentials or storage.
@MainActor
struct ClockPackage {
    private struct Manifest: Decodable {
        struct HostAPI: Decodable { let min, max: Int }
        struct Settings: Decodable {
            struct Mode: Decodable { let options: [String] }
            let mode: Mode
        }
        let packageId, version, nativeEntry: String
        let hostApi: HostAPI
        let sizes, capabilities: [String]
        let settings: Settings
    }

    enum LoadError: Error { case unsupportedManifest, invalidRenderer }
    let sizes, modes: Set<String>
    private let renderer: JSValue

    init(directory: URL) throws {
        let raw = try Data(contentsOf: directory.appendingPathComponent("manifest.json"))
        let manifest = try JSONDecoder().decode(Manifest.self, from: raw)
        sizes = Set(manifest.sizes)
        modes = Set(manifest.settings.mode.options)
        guard manifest.packageId == "home-display/clock", manifest.hostApi.min == 1, manifest.hostApi.max >= 1,
              manifest.version.range(of: #"^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$"#, options: .regularExpression) != nil,
              manifest.capabilities.isEmpty, manifest.nativeEntry == "clock.js",
              !sizes.isEmpty, sizes.count == manifest.sizes.count,
              sizes.isSubset(of: ["S", "M", "L", "W", "XL", "F", "compact", "wide", "full"]),
              !modes.isEmpty, modes.count == manifest.settings.mode.options.count,
              modes.isSubset(of: ["Digital", "Analog", "Word", "Flip"]) else {
            throw LoadError.unsupportedManifest
        }
        let source = try String(contentsOf: directory.appendingPathComponent(manifest.nativeEntry), encoding: .utf8)
        guard let context = JSContext(), let entry = context.evaluateScript(source),
              context.exception == nil, entry.isObject,
              JSObjectIsFunction(context.jsGlobalContextRef, entry.jsValueRef) else { throw LoadError.invalidRenderer }
        renderer = entry
    }

    func label(mode: String, date: Date, zone: TimeZone, hour24: Bool, seconds: Bool) -> String? {
        let locale = Locale.current.identifier.components(separatedBy: "@")[0].replacingOccurrences(of: "_", with: "-")
        let props: [String: Any] = [
            "mode": mode, "locale": locale, "timezone": zone.identifier,
            "config": ["hour24": hour24, "showSeconds": seconds],
            "data": ["instantMilliseconds": date.timeIntervalSince1970 * 1000,
                     "utcOffsetSeconds": Double(zone.secondsFromGMT(for: date))]
        ]
        guard let result = renderer.call(withArguments: [props]), result.isString else { return nil }
        return result.toString()
    }
}

@MainActor
final class ClockRuntime {
    static var bundledDirectory: URL {
        (Bundle.main.resourceURL ?? Bundle.main.bundleURL).appendingPathComponent("Widgets/Clock", isDirectory: true)
    }

    private let package: ClockPackage?

    init() {
        package = try? ClockPackage(directory: Self.bundledDirectory)
    }

    func supports(size: String, mode: String) -> Bool {
        package?.sizes.contains(size) == true && package?.modes.contains(mode) == true
    }

    func words(date: Date, timeZone: TimeZone) -> String {
        package?.label(mode: "Word", date: date, zone: timeZone, hour24: false, seconds: false) ?? "Clock unavailable"
    }

    func render(date: Date, timeZone: TimeZone, hour24: Bool, showSeconds: Bool) -> String {
        package?.label(mode: "Digital", date: date, zone: timeZone, hour24: hour24, seconds: showSeconds) ?? "Clock unavailable"
    }
}
