import SwiftUI
import CoreImage
#if os(tvOS)
import UIKit
#endif

@main
struct HomeDisplayTV: App {
    private let service: DisplayClient?
    init() {
        let configured = Bundle.main.object(forInfoDictionaryKey: "HomeDisplayOrigin") as? String
        service = configured.flatMap(URL.init(string:)).flatMap { try? DisplayClient(origin: $0) }
    }

    var body: some Scene {
        WindowGroup {
            if let service { TVBoard(service: service) }
            else { Text("Set a valid HTTPS Home Display origin in the app’s build settings.") }
        }
    }
}

@MainActor
private struct TVBoard: View {
    @StateObject private var model: DisplayModel
    @Environment(\.scenePhase) private var phase
    let origin: URL

    init(service: DisplayClient) {
        origin = service.origin
        _model = StateObject(wrappedValue: DisplayModel(service: service))
    }

    var body: some View {
        ZStack {
            Color.black.ignoresSafeArea()
            switch model.state {
            case .connecting: Text("Connecting to Home Display…")
            case let .pairing(challenge, expiry, connected, removed):
                TimelineView(.periodic(from: .now, by: 1)) { timeline in
                    if timeline.date < expiry {
                        PairScreen(challenge: challenge, origin: origin, connected: connected, removed: removed)
                    } else { Text("Refreshing pairing code…") }
                }
            case let .clock(clock): BoardClock(clock: clock, runtime: model.clockRuntime)
            case let .board(layout): PlacedBoard(board: layout)
            case .chooseClock: Text("Choose an Ambient clock or a custom board for this Apple TV in Companion.")
            }
        }
        .foregroundStyle(.white)
        .overlay(alignment: .bottomTrailing) {
            if model.reconnecting { Text("Reconnecting…").font(.caption).padding() }
        }
        .task(id: phase) {
            if phase == .active { await model.run() }
        }
        #if os(tvOS)
        .onChange(of: phase) { UIApplication.shared.isIdleTimerDisabled = $0 == .active }
        .onAppear { UIApplication.shared.isIdleTimerDisabled = phase == .active }
        .onDisappear { UIApplication.shared.isIdleTimerDisabled = false }
        #endif
    }
}

private struct PairScreen: View {
    let challenge: PairChallenge
    let origin: URL
    let connected: Bool
    let removed: Bool
    @StateObject private var codeImage = CodeImage()

    var body: some View {
        HStack(spacing: 80) {
            VStack(alignment: .leading, spacing: 32) {
                Text(connected ? "Finish setup on your phone" : (removed ? "Pair this Apple TV again" : "Pair this Apple TV"))
                    .font(.title)
                Text("Scan with your phone camera, then choose Ambient clock in Companion.")
                Text("Or open \(PairChallenge.manualURL(on: origin).absoluteString), choose Scan and enter")
                Text(challenge.shortCode).font(.system(size: 88, weight: .bold, design: .monospaced))
                    .accessibilityLabel(challenge.shortCode.map(String.init).joined(separator: " "))
                    .accessibilityIdentifier("pairingCode")
            }
            if let qr = codeImage.image(for: challenge.link(on: origin)) {
                Image(decorative: qr, scale: 1).interpolation(.none).resizable()
                    .scaledToFit().frame(width: 340, height: 340).padding(40).background(.white)
            }
        }.padding(70)

    }

}

private final class CodeImage: ObservableObject {
    private var link: URL?
    private var qr: CGImage?
    private let context = CIContext()

    func image(for url: URL) -> CGImage? {
        if url == link { return qr }
        let filter = CIFilter(name: "CIQRCodeGenerator")
        filter?.setValue(Data(url.absoluteString.utf8), forKey: "inputMessage")
        guard let output = filter?.outputImage else { return nil }
        qr = context.createCGImage(output, from: output.extent)
        link = url
        return qr
    }
}

@MainActor
private struct PlacedBoard: View {
    let board: NativeBoardLayout
    @Environment(\.colorScheme) private var scheme

    var body: some View {
        let palette = ClockPalette(theme: board.theme, accent: "Theme", scheme: scheme)
        GeometryReader { viewport in
            let portrait = viewport.size.width < viewport.size.height
            let cellWidth = viewport.size.width / (portrait ? 6 : 12)
            let cellHeight = viewport.size.height / (portrait ? 10 : 6)
            ZStack(alignment: .topLeading) {
                palette.raised
                ForEach(board.cells) { cell in
                    let rect = portrait ? cell.portrait : cell.landscape
                    Group {
                        if let clock = cell.clock {
                            PlacedClock(clock: clock, size: cell.size)
                        } else {
                            VStack(spacing: 8) {
                                Text(cell.title).font(.headline)
                                Text("Unavailable on Apple TV").font(.caption).accessibilityIdentifier("unsupportedWidget")
                            }
                            .foregroundStyle(palette.ink)
                            .frame(maxWidth: .infinity, maxHeight: .infinity)
                            .background(palette.surface)
                        }
                    }
                    .clipShape(RoundedRectangle(cornerRadius: 16))
                    .padding(6)
                    .frame(width: CGFloat(rect.width) * cellWidth, height: CGFloat(rect.height) * cellHeight)
                    .offset(x: CGFloat(rect.col - 1) * cellWidth, y: CGFloat(rect.row - 1) * cellHeight)
                }
            }
        }
        .padding(12)
        .modifier(BurnInShift(enabled: board.burnIn))
        .background(palette.raised.ignoresSafeArea())
    }
}

// SwiftUI retains one isolated package context for each placed widget ID.
@MainActor
private final class ClockInstance: ObservableObject {
    let runtime = ClockRuntime()
}

@MainActor
private struct PlacedClock: View {
    let clock: ClockConfiguration
    let size: String
    @StateObject private var instance = ClockInstance()

    var body: some View {
        BoardClock(clock: clock, runtime: instance.runtime, size: size, shiftIndividually: false)
    }
}

private struct BurnInShift: ViewModifier {
    let enabled: Bool
    func body(content: Content) -> some View {
        TimelineView(.periodic(from: .now, by: 180)) { timeline in
            let position = enabled ? Int(timeline.date.timeIntervalSince1970 / 180) % 4 : 0
            content.offset(x: position >= 2 ? 3 : 0, y: position % 2 == 1 ? 3 : 0)
        }
    }
}

private struct ClockPalette {
    let surface: Color
    let raised: Color
    let ink: Color
    let accent: Color

    init(theme: String?, accent override: String, scheme: ColorScheme) {
        let values: (UInt32, UInt32, UInt32, UInt32)
        switch theme {
        case "garden": values = (0xf7f9f3, 0xe9efdf, 0x19271d, 0x285930)
        case "midnight": values = (0x1e2623, 0x303a35, 0xf4f6fa, 0xffac87)
        case "auto" where scheme == .dark: values = (0x1e2623, 0x303a35, 0xf4f6fa, 0xffac87)
        default: values = (0xffffff, 0xeff2ec, 0x1b1f1d, 0x99402b)
        }
        func color(_ rgb: UInt32) -> Color {
            Color(red: Double(rgb >> 16) / 255,
                  green: Double((rgb >> 8) & 255) / 255, blue: Double(rgb & 255) / 255)
        }
        surface = color(values.0)
        raised = color(values.1)
        ink = color(values.2)
        let accents: [String: UInt32] = ["Coral": 0xb8432a, "Blue": 0x2458c6, "Green": 0x157a42, "Violet": 0x7047d6]
        accent = color(accents[override] ?? values.3)
    }
}

@MainActor
private struct BoardClock: View {
    let clock: ClockConfiguration
    let runtime: ClockRuntime
    var size = "F"
    var shiftIndividually = true
    private var full: Bool { size == "F" || size == "full" }
    private var faceSize: CGFloat { full ? 150 : (size == "S" ? 52 : 76) }
    @Environment(\.colorScheme) private var scheme
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    private static let cityZones = [
        "New York": "America/New_York", "Dubai": "Asia/Dubai", "Tokyo": "Asia/Tokyo", "London": "Europe/London",
        "Paris": "Europe/Paris", "Sydney": "Australia/Sydney", "Bengaluru": "Asia/Kolkata", "Singapore": "Asia/Singapore",
        "Berlin": "Europe/Berlin", "Los Angeles": "America/Los_Angeles", "Chicago": "America/Chicago",
        "Toronto": "America/Toronto", "Auckland": "Pacific/Auckland"
    ]

    var body: some View {
        let palette = ClockPalette(theme: clock.theme, accent: clock.accent, scheme: scheme)
        TimelineView(.periodic(from: .now, by: 1)) { timeline in
            let now = timeline.date
            let position = shiftIndividually && clock.burnIn ? Int(now.timeIntervalSince1970 / 180) % 4 : 0
            VStack(spacing: full ? 24 : 6) {
                face(at: now, palette: palette)
                if clock.showDate {
                    Text(now.formatted(Date.FormatStyle(timeZone: clock.timeZone).weekday(.wide).month(.wide).day()))
                        .font(full ? .title3 : .system(size: 24)).lineLimit(1)
                }
                if !clock.cities.isEmpty {
                    HStack(spacing: full ? 36 : 10) {
                        ForEach(clock.cities.prefix(6), id: \.self) { city in
                            if let id = Self.cityZones[city], let zone = TimeZone(identifier: id) {
                                VStack {
                                    HStack {
                                        if clock.dayNight {
                                            let hour = Calendar.current.dateComponents(in: zone, from: now).hour ?? 0
                                            Image(systemName: (6..<18).contains(hour) ? "sun.max" : "moon")
                                                .accessibilityHidden(true)
                                        }
                                        Text(city)
                                    }
                                    Text(label(now, in: zone)).monospacedDigit()
                                }.font(full ? .caption : .system(size: 24))
                            }
                        }
                    }.minimumScaleFactor(0.65).lineLimit(1)
                }
            }
            .foregroundStyle(palette.ink)
            .offset(x: position >= 2 ? 3 : 0, y: position % 2 == 1 ? 3 : 0)
            .padding(full ? 50 : 8)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background {
                if clock.style == "Ambient" {
                    LinearGradient(colors: [palette.surface, palette.raised], startPoint: .topLeading, endPoint: .bottomTrailing)
                        .ignoresSafeArea()
                } else { palette.surface.ignoresSafeArea() }
            }
        }
    }

    private func label(_ date: Date, in zone: TimeZone) -> String {
        runtime.render(date: date, timeZone: zone, hour24: clock.hour24, showSeconds: clock.showSeconds)
    }

    @ViewBuilder
    private func face(at now: Date, palette: ClockPalette) -> some View {
        let time = label(now, in: clock.timeZone)
        switch clock.mode {
        case "Analog":
            ClockDial(components: Calendar.current.dateComponents(in: clock.timeZone, from: now),
                      seconds: clock.showSeconds, palette: palette)
                .aspectRatio(1, contentMode: .fit).frame(maxHeight: full ? 370 : 140)
                .accessibilityElement(children: .ignore).accessibilityLabel(time).accessibilityIdentifier("analogClock")
        case "Word":
            Text(runtime.words(date: now, timeZone: clock.timeZone)).font(.system(size: faceSize * 0.7, weight: .medium))
                .minimumScaleFactor(0.5).lineLimit(2).multilineTextAlignment(.center).accessibilityIdentifier("wordClock")
        case "Flip":
            HStack(spacing: 10) {
                ForEach(Array(time.components(separatedBy: ":").enumerated()), id: \.offset) { _, part in
                    Text(part).padding(.horizontal, 16).padding(.vertical, 4)
                        .background(palette.raised, in: RoundedRectangle(cornerRadius: 16))
                        .id(part)
                        .transition(reduceMotion ? .identity : .asymmetric(
                            insertion: .modifier(active: FlipAngle(degrees: -70), identity: FlipAngle(degrees: 0)),
                            removal: .opacity))
                }
            }
            .animation(reduceMotion ? nil : .easeOut(duration: 0.3), value: time)
            .font(.system(size: faceSize * 0.85, weight: .semibold)).monospacedDigit()
            .accessibilityElement(children: .ignore).accessibilityLabel(time).accessibilityIdentifier("flipClock")
        default:
            Text(time)
                .font(.system(size: faceSize, weight: clock.style == "Bold" ? .heavy : .medium))
                .foregroundColor(clock.style == "Outline" ? palette.surface : palette.ink)
                .shadow(color: palette.ink, radius: clock.style == "Outline" ? 2 : 0)
                .monospacedDigit().minimumScaleFactor(0.6).lineLimit(1)
                .accessibilityIdentifier("digitalClock")
        }
    }
}

private struct FlipAngle: ViewModifier {
    let degrees: Double
    func body(content: Content) -> some View {
        content.rotation3DEffect(.degrees(degrees), axis: (x: 1, y: 0, z: 0), anchor: .top)
    }
}

private struct ClockDial: View {
    let components: DateComponents
    let seconds: Bool
    let palette: ClockPalette

    var body: some View {
        Canvas { context, size in
            let radius = min(size.width, size.height) / 2 - 5
            let center = CGPoint(x: size.width / 2, y: size.height / 2)
            func point(_ turns: Double, _ length: Double) -> CGPoint {
                let angle = turns * 2 * .pi
                return CGPoint(x: center.x + sin(angle) * length * radius, y: center.y - cos(angle) * length * radius)
            }
            func line(_ start: CGPoint, _ end: CGPoint, _ color: Color, _ width: CGFloat) {
                var path = Path()
                path.move(to: start)
                path.addLine(to: end)
                context.stroke(path, with: .color(color), style: StrokeStyle(lineWidth: width, lineCap: .round))
            }
            for index in 0..<12 {
                line(point(Double(index) / 12, 0.9), point(Double(index) / 12, 1), palette.ink, 3)
            }
            let minute = Double(components.minute ?? 0)
            line(center, point((Double(components.hour ?? 0) + minute / 60) / 12, 0.53), palette.ink, 9)
            line(center, point(minute / 60, 0.8), palette.ink, 6)
            if seconds { line(center, point(Double(components.second ?? 0) / 60, 0.88), palette.accent, 3) }
        }
    }
}
