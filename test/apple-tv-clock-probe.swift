import Foundation

@main
struct ClockSnapshotProbe {
    @MainActor
    static func main() throws {
        let data = FileHandle.standardInput.readDataToEndOfFile()
        let snapshots = try JSONDecoder().decode([SyncResult].self, from: data)
        guard snapshots.count == 5,
              let initialRevision = snapshots[0].revision,
              snapshots[3].revision == initialRevision + 2,
              let initialProfile = snapshots[0].screen,
              let editedProfile = snapshots[3].screen,
              initialProfile.id == editedProfile.id,
              initialProfile.views == editedProfile.views else {
            fatalError("Expected the same assigned board across two saved revisions")
        }
        var cursor = SyncCursor()
        guard case .replaceBoard = try cursor.accept(snapshots[0]) else { fatalError("Missing baseline") }
        for delta in snapshots[1...2] {
            guard delta.delta != nil,
                  case let .replaceBoard(profile) = try cursor.accept(delta),
                  profile?.fullscreenClock(defaultZone: .current)?.showSeconds == true else {
                fatalError("Swift could not apply an actual changed Clock projection")
            }
        }
        guard cursor.since == snapshots[3].revision else { fatalError("Delta consumer diverged from full recovery") }
        let utc = TimeZone(identifier: "UTC")!
        guard let initial = initialProfile.fullscreenClock(defaultZone: utc),
              let edited = editedProfile.fullscreenClock(defaultZone: utc),
              !initial.showSeconds, edited.showSeconds, edited.hour24 else {
            fatalError("Expected the assigned Ambient board and its edited Clock settings")
        }

        let runtime = ClockRuntime()
        guard let mixed = snapshots[4].screen,
              let layout = NativeBoardLayout(profile: mixed, defaultZone: utc, supportsClock: runtime.supports),
              layout.name == "Pinned focus", layout.cells.map(\.title) == ["Calendar", "Clock", "List"],
              layout.cells[0].clock == nil, layout.cells[2].clock == nil, layout.cells[1].clock != nil,
              layout.cells[1].landscape.col == 9, layout.cells[1].landscape.row == 5,
              layout.cells[1].portrait.width == 3 else { fatalError("Incorrect assigned board or native placement") }
        // Both instants fall in the same minute. This comparison works in every numeral system.
        let instant = Date(timeIntervalSince1970: 20)
        func secondsAreVisible(_ clock: ClockConfiguration) -> Bool {
            func render(_ date: Date) -> String {
                runtime.render(date: date, timeZone: clock.timeZone, hour24: clock.hour24, showSeconds: clock.showSeconds)
            }
            let first = render(instant)
            let next = render(instant.addingTimeInterval(1))
            precondition(!first.isEmpty && !next.isEmpty, "Clock must render visible text")
            return first != next
        }
        precondition(!secondsAreVisible(initial) && secondsAreVisible(edited), "Clock must start displaying seconds after the edit")
        print("Swift applied both live service deltas and rendered the same Clock settings as full recovery.")
    }
}
