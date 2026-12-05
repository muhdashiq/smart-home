import Foundation

@main
struct ClockSnapshotProbe {
    @MainActor
    static func main() throws {
        let data = FileHandle.standardInput.readDataToEndOfFile()
        let snapshots = try JSONDecoder().decode([SyncResult].self, from: data)
        guard snapshots.count == 2,
              let initialRevision = snapshots[0].revision,
              snapshots[1].revision == initialRevision + 2,
              let initialProfile = snapshots[0].screen,
              let editedProfile = snapshots[1].screen,
              initialProfile.id == editedProfile.id,
              initialProfile.views == editedProfile.views else {
            fatalError("Expected the same assigned board across two saved revisions")
        }
        let utc = TimeZone(identifier: "UTC")!
        guard let initial = initialProfile.fullscreenClock(defaultZone: utc),
              let edited = editedProfile.fullscreenClock(defaultZone: utc),
              !initial.showSeconds, edited.showSeconds, edited.hour24 else {
            fatalError("Expected the assigned Ambient board and its edited Clock settings")
        }

        let runtime = ClockRuntime()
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
        print("Swift decoded both live service snapshots and rendered the saved seconds change.")
    }
}
