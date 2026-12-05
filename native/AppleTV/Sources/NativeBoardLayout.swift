import Foundation

/// The service projects the frames used by Companion, in its saved widget order.
struct NativeBoardLayout {
    struct Frame: Decodable, Equatable {
        let col: Int
        let row: Int
        let width: Int
        let height: Int

        func fits(columns: Int, rows: Int) -> Bool {
            (1...columns).contains(width) && (1...rows).contains(height)
                && (1...(columns - width + 1)).contains(col)
                && (1...(rows - height + 1)).contains(row)
        }

        func matches(size: String, portrait: Bool) -> Bool {
            switch size {
            case "S": return width == 2 && height == 2
            case "M", "compact": return (width == 4 || (portrait && width == 3)) && height == 2
            case "L": return (width == 4 || (portrait && width == 3)) && height == 4
            case "W", "wide": return width == (portrait ? 6 : 8) && height == 2
            case "XL": return width == (portrait ? 6 : 8) && height == 4
            case "F", "full": return width == (portrait ? 6 : 12) && height == (portrait ? 10 : 6)
            default: return false
            }
        }

        func overlaps(_ other: Frame) -> Bool {
            col < other.col + other.width && other.col < col + width
                && row < other.row + other.height && other.row < row + height
        }
    }

    struct Slot: Decodable {
        let title: String
        let landscape: Frame
        let portrait: Frame
    }

    struct Cell: Identifiable {
        let id: String
        let title: String
        let size: String
        let clock: ClockConfiguration?
        let landscape: Frame
        let portrait: Frame
    }

    let name: String
    let theme: String?
    let burnIn: Bool
    let cells: [Cell]

    init?(profile: DisplayProfile, defaultZone: TimeZone, supportsClock: (String, String) -> Bool) {
        guard let board = profile.activeCustomBoard, board.layout == "board", let slots = board.slots,
              slots.count == board.widgets.count, slots.count <= 15 else { return nil }

        var cells: [Cell] = []
        for (index, slot) in slots.enumerated() {
            let widget = board.widgets[index]
            guard slot.landscape.matches(size: widget.size, portrait: false), slot.portrait.matches(size: widget.size, portrait: true),
                  slot.landscape.fits(columns: 12, rows: 6), slot.portrait.fits(columns: 6, rows: 10),
                  !cells.contains(where: { $0.landscape.overlaps(slot.landscape) || $0.portrait.overlaps(slot.portrait) })
            else { return nil }
            let id = widget.id ?? "\(board.id)-slot-\(index)"
            guard !cells.contains(where: { $0.id == id }) else { return nil }
            let clock = profile.clockConfiguration(for: widget, defaultZone: defaultZone).flatMap { options in
                supportsClock(widget.size, options.mode) ? options : nil
            }
            cells.append(Cell(id: id, title: slot.title, size: widget.size,
                              clock: clock,
                              landscape: slot.landscape, portrait: slot.portrait))
        }
        self.name = board.name ?? "Board"
        self.theme = profile.theme
        self.burnIn = profile.burnIn ?? true
        self.cells = cells
    }
}
