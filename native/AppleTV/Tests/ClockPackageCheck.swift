import Foundation

@main
private struct ClockPackageCheck {
    @MainActor static func main() throws {
        let source = ClockRuntime.bundledDirectory
        let package = try ClockPackage(directory: source)
        let runtime = ClockRuntime()
        for size in ["S", "M", "L", "W", "F"] {
            for mode in ["Digital", "Analog", "Word", "Flip"] {
                precondition(runtime.supports(size: size, mode: mode))
            }
        }
        precondition(!runtime.supports(size: "XL", mode: "Digital"))
        precondition(!runtime.supports(size: "F", mode: "unknown"))

        let utc = TimeZone(secondsFromGMT: 0)!
        let instant = Date(timeIntervalSince1970: 13 * 3600 + 15 * 60)
        precondition(runtime.words(date: instant, timeZone: utc) == "quarter past one")
        precondition(runtime.words(date: instant, timeZone: TimeZone(secondsFromGMT: -1800)!) == "quarter to one")

        let directory = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: false)
        defer { try? FileManager.default.removeItem(at: directory) }
        let manifest = try Data(contentsOf: source.appendingPathComponent("manifest.json"))
        let original = try JSONSerialization.jsonObject(with: manifest) as! [String: Any]
        let manifestURL = directory.appendingPathComponent("manifest.json")
        let scriptURL = directory.appendingPathComponent("clock.js")
        try FileManager.default.copyItem(at: source.appendingPathComponent("clock.js"), to: scriptURL)
        for invalid in [
            ["packageId": "other/clock"], ["hostApi": ["min": 2, "max": 2]],
            ["capabilities": ["tasks"]], ["nativeEntry": "../different.js"], ["sizes": ["unexpected"]],
            ["settings": ["mode": ["options": ["unsupported"]]]]
        ] as [[String: Any]] {
            let changed = original.merging(invalid) { _, new in new }
            try JSONSerialization.data(withJSONObject: changed).write(to: manifestURL)
            do {
                _ = try ClockPackage(directory: directory)
                fatalError("Unsupported Clock manifest loaded")
            } catch ClockPackage.LoadError.unsupportedManifest {}
        }
        try manifest.write(to: manifestURL)
        try "42".write(to: scriptURL, atomically: true, encoding: .utf8)
        do {
            _ = try ClockPackage(directory: directory)
            fatalError("Clock with a noncallable entry loaded")
        } catch ClockPackage.LoadError.invalidRenderer {}

        // Inspect only capabilities visible to the first-party package context.
        let isolationProbe = """
            ((props) => {
                const isolated = typeof fetch === 'undefined' && typeof XMLHttpRequest === 'undefined'
                    && typeof process === 'undefined' && typeof require === 'undefined'
                    && typeof localStorage === 'undefined' && typeof document === 'undefined';
                globalThis.counter = (globalThis.counter || 0) + 1;
                return JSON.stringify([isolated, globalThis.counter, Object.keys(props).sort()]);
            })
            """
        try isolationProbe.write(to: scriptURL, atomically: true, encoding: .utf8)
        let firstContext = try ClockPackage(directory: directory)
        let secondContext = try ClockPackage(directory: directory)
        let expected = #"[true,1,["config","data","locale","mode","timezone"]]"#
        for context in [firstContext, secondContext] {
            precondition(context.label(mode: "Digital", date: instant, zone: utc, hour24: true, seconds: false) == expected)
        }

        // Every render must complete within the handoff's 50 ms JS budget on
        // this host. SwiftUI drawing, GPU and sustained device use are separate checks.
        let zones = [utc, TimeZone(identifier: "Asia/Kolkata")!, TimeZone(identifier: "America/New_York")!]
        var samples: [Double] = []
        for i in 0..<240 {
            let start = DispatchTime.now().uptimeNanoseconds
            let label = package.label(mode: i.isMultiple(of: 3) ? "Word" : "Digital",
                                      date: instant.addingTimeInterval(Double(i)), zone: zones[i % zones.count],
                                      hour24: i.isMultiple(of: 2), seconds: i.isMultiple(of: 5))
            samples.append(Double(DispatchTime.now().uptimeNanoseconds - start) / 1_000_000)
            precondition(label?.isEmpty == false)
        }
        samples.sort()
        let maximum = samples.last!
        print(String(format: "Clock package render wall time over %d samples: p95 %.2f ms, maximum %.2f ms",
                     samples.count, samples[Int(Double(samples.count) * 0.95)], maximum))
        precondition(maximum < 50, "Bundled Clock exceeded the 50 ms render budget on this test host")
    }
}
