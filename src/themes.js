// Keep foregrounds, secondary labels and accents legible on all three surfaces.
const dark = [
  ['Midnight', '#111614', '#1e2623', '#303a35', '#ffac87'],
  ['Pine', '#0c1b16', '#182d24', '#294334', '#a9df9f'],
  ['Tidal blue', '#081a24', '#102c3b', '#204554', '#80dbea'],
  ['Amethyst', '#1a1424', '#2b203a', '#443251', '#d9b2ff'],
  ['Ember', '#201510', '#34221b', '#4b3427', '#ffb384'],
  ['Rosewood', '#211419', '#35222c', '#4a3140', '#ffbad0'],
  ['Graphite', '#141516', '#242628', '#383a3d', '#e2e5e9'],
  ['Starlight', '#11152a', '#202840', '#323955', '#ffe09a'],
];
const light = [
  ['Porcelain', '#eceeed', '#ffffff', '#dce4e1', '#285f50'],
  ['Sage', '#e6ecdf', '#f6f9f1', '#d5e2cc', '#365c2d'],
  ['Linen', '#f1e8d9', '#fffaf0', '#e6dac5', '#714823'],
  ['Glacier', '#e1edf2', '#f7fcff', '#d0e3ed', '#185572'],
  ['Wisteria', '#ede7f2', '#fcf8ff', '#e0d7eb', '#634281'],
  ['Blossom', '#f4e5e7', '#fff7f8', '#ecd5db', '#833954'],
  ['Apricot', '#f6e7dc', '#fff8f0', '#eed9c9', '#80411e'],
  ['Sea glass', '#e0efea', '#f6fcfa', '#cce4da', '#195f51'],
];

function presets(rows, mode, ink, muted, line) {
  return rows.map(([name, canvas, surface, raised, accent]) => ({
    id: name.toLowerCase().replace(/ /g, '-'), name, mode, canvas, surface, raised, accent, ink, muted, line,
  }));
}

const platformThemes = [
  { id: 'daylight', name: 'Daylight', mode: 'light', canvas: '#e6eae3', surface: '#ffffff', raised: '#eff2ec', ink: '#1b1f1d', muted: '#505952', accent: '#99402b', line: '#cbd2ca' },
  { id: 'garden', name: 'Garden', mode: 'light', canvas: '#d8e3cf', surface: '#f7f9f3', raised: '#e9efdf', ink: '#19271d', muted: '#455746', accent: '#285930', line: '#c2d0b9' },
];
export const themes = [
  ...platformThemes,
  { ...platformThemes[0], id: 'auto', name: 'Auto' },
  ...presets(dark, 'dark', '#f4f6fa', '#ced6df', '#87949f'),
  ...presets(light, 'light', '#20262b', '#444e56', '#6b747a'),
];
export const defaultTheme = themes[0].id;
export const findTheme = id => themes.find(theme => theme.id === id);

export function themeStyle(theme) {
  return {
    '--canvas': theme.canvas, '--surface': theme.surface, '--raised': theme.raised,
    '--ink': theme.ink, '--muted': theme.muted, '--accent': theme.accent, '--line': theme.line,
  };
}
