import Foundation
import JavaScriptCore

/// A bundled first-party renderer. The host supplies the instant and clock
/// settings as values. The context has no native callbacks or device credential.
@MainActor
final class ClockRuntime {
    private let renderer: JSValue?

    init() {
        renderer = JSContext()?.evaluateScript("""
            (() => {
                const formatters = new Map();
                return (instant, zone, hour24, seconds, locale) => {
                    const key = JSON.stringify([zone, hour24, seconds, locale]);
                    let formatter = formatters.get(key);
                    if (!formatter) {
                        formatter = new Intl.DateTimeFormat(locale, {
                            timeZone: zone,
                            hourCycle: hour24 ? 'h23' : 'h12',
                            hour: hour24 ? '2-digit' : 'numeric',
                            minute: '2-digit',
                            second: seconds ? '2-digit' : undefined
                        });
                        if (formatters.size >= 32) formatters.clear();
                        formatters.set(key, formatter);
                    }
                    return formatter.format(instant);
                };
            })()
            """)
    }

    func words(date: Date, timeZone: TimeZone) -> String {
        let parts = Calendar(identifier: .gregorian).dateComponents(in: timeZone, from: date)
        let rounded = ((parts.minute ?? 0) + 2) / 5
        let hour = ((parts.hour ?? 0) + (rounded > 6 ? 1 : 0)) % 12
        let hours = ["twelve", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven"]
        let phrases = ["", "five past", "ten past", "quarter past", "twenty past", "twenty-five past",
                       "half past", "twenty-five to", "twenty to", "quarter to", "ten to", "five to"]
        return rounded % 12 == 0 ? hours[hour] + " o’clock" : phrases[rounded] + " " + hours[hour]
    }

    func render(date: Date, timeZone: TimeZone, hour24: Bool, showSeconds: Bool) -> String {
        let locale = Locale.current.identifier.replacingOccurrences(of: "_", with: "-")
            .components(separatedBy: "@")[0]
        let arguments: [Any] = [
            date.timeIntervalSince1970 * 1000, timeZone.identifier, hour24, showSeconds, locale
        ]
        guard let result = renderer?.call(withArguments: arguments), result.isString else {
            // Foundation also supports fixed-offset zones whose IDs Intl may reject.
            let fallback = DateFormatter()
            fallback.locale = .current
            fallback.timeZone = timeZone
            fallback.dateFormat = hour24
                ? (showSeconds ? "HH:mm:ss" : "HH:mm")
                : (showSeconds ? "h:mm:ss a" : "h:mm a")
            return fallback.string(from: date)
        }
        return result.toString()
    }
}
