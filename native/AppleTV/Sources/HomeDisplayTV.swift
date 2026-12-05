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
            case let .clock(clock): DigitalClock(clock: clock, runtime: model.clockRuntime)
            case .chooseClock: Text("Choose an Ambient clock layout for this Apple TV in Companion.")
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
private struct DigitalClock: View {
    let clock: ClockConfiguration
    let runtime: ClockRuntime

    var body: some View {
        TimelineView(.periodic(from: .now, by: 1)) { timeline in
            let now = timeline.date
            let position = Int(now.timeIntervalSince1970 / 180) % 4
            VStack(spacing: 24) {
                Text(runtime.render(date: now, timeZone: clock.timeZone, hour24: clock.hour24, showSeconds: clock.showSeconds))
                    .font(.system(size: 150, weight: .medium)).monospacedDigit().minimumScaleFactor(0.6).lineLimit(1)
                if clock.showDate {
                    Text(now.formatted(Date.FormatStyle(timeZone: clock.timeZone).weekday(.wide).month(.wide).day()))
                        .font(.title3)
                }
            }
            .offset(x: clock.burnIn && position >= 2 ? 3 : 0, y: clock.burnIn && position % 2 == 1 ? 3 : 0)
            .padding(50)
        }
    }
}
