// Canvas, surface, ink and accent are the authored Handoff 2 Theme Gallery values.
const palettes = [
  ['Daylight','light','#e6eae3','#ffffff','#1b1f1d','#b8432a','#eff2ec'],
  ['Garden','light','#d8e3cf','#f7f9f3','#17211a','#2e6b3f','#e9efdf'],
  ['Sky','light','#dce6f2','#f6f9fd','#14202e','#2458c6','#e6edf5'],
  ['Blush','light','#f2dedc','#fff7f6','#2a1716','#a23a4e','#f6e8e7'],
  ['Sand','light','#ece3d2','#fbf7ef','#231c12','#8a5a00','#f0e9db'],
  ['Lavender','light','#e4dff2','#f8f6fd','#1e1830','#6a44c9','#ede9f7'],
  ['Midnight','dark','#111614','#1e2623','#eef2ef','#ff8a5b','#303a35'],
  ['Ocean','dark','#0e1a2b','#182a40','#e8f0fa','#5cb8ff','#233950'],
  ['Forest','dark','#0f1a13','#1b2b20','#e7f2ea','#7fd49a','#2a3e31'],
  ['Plum','dark','#1c1020','#2b1a31','#f3e9f6','#e59af0','#412947'],
  ['Graphite','dark','#18191b','#26282b','#f2f2f2','#f2c14e','#373a3e'],
  ['High contrast','dark','#000000','#141414','#ffffff','#ffd400','#292929'],
];

export const themes = palettes.map(([name, mode, canvas, surface, ink, accent, raised]) => ({
  id:name.toLowerCase().replace(/ /g,'-'), name, mode, canvas, surface, ink, accent, raised,
  muted:mode === 'dark' ? '#ced6df' : '#444e56', line:mode === 'dark' ? '#87949f' : '#cbd2ca',
}));
themes.push({...themes[0], id:'auto', name:'Auto'});
export const defaultTheme = 'daylight';
const byId = new Map(themes.map(theme => [theme.id,theme]));
const retired = new Map([
  ...['pine','tidal-blue','amethyst','ember','rosewood','starlight'].map(id => [id,'midnight']),
  ...['porcelain','sage','linen','glacier','wisteria','blossom','apricot','sea-glass'].map(id => [id,'daylight']),
]);
const customFormat = /^custom:([a-z-]+):([a-z-]+):(default|[a-f0-9]{6}):(solid|gradient|texture|photo)$/;

// Migrate saved IDs at storage boundaries. New writes must pass findTheme directly.
export function migrateThemeId(id) {
  if (retired.has(id)) return retired.get(id);
  if (typeof id !== 'string') return id;
  const match = customFormat.exec(id);
  if (!match) return id;
  const [, base, alternate, color, style] = match;
  if (!retired.has(base) && !retired.has(alternate)) return id;
  const migrated = ['custom',retired.get(base) || base,retired.get(alternate) || alternate,color,style].join(':');
  return findTheme(migrated) ? migrated : id;
}

export function migrateThemeSettings(settings) {
  const theme = migrateThemeId(settings.theme);
  return theme === settings.theme ? settings : {...settings,theme};
}

function luminance(hex) {
  const [red, green, blue] = hex.match(/[0-9a-f]{2}/gi).map(value => parseInt(value, 16) / 255)
    .map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  return red * 0.2126 + green * 0.7152 + blue * 0.0722;
}

function readableAccent(accent, theme) {
  const backgrounds = [theme.canvas, theme.surface, theme.raised].map(luminance);
  const dark = theme.mode === 'dark';
  const channels = accent.match(/[0-9a-f]{2}/gi).map(value => parseInt(value, 16));
  const accessible = color => {
    const fg = luminance(color);
    return backgrounds.every(bg => (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05) >= 4.5);
  };
  if (accessible(accent)) return accent;
  const endpoint = dark ? 255 : 0;
  const mix = factor => '#' + channels.map(channel => Math.round(channel + (endpoint - channel) * factor).toString(16).padStart(2, '0')).join('');
  let low = 0, high = 1;
  for (let step = 0; step < 9; step++) {
    const middle = (low + high) / 2;
    if (accessible(mix(middle))) high = middle;
    else low = middle;
  }
  return mix(high);
}

export function findTheme(id, night = false) {
  if (byId.has(id)) return byId.get(id);
  if (typeof id !== 'string' || id.length > 100) return undefined;
  const match = customFormat.exec(id);
  if (!match) return undefined;
  const [, base, alternate, accentHex, style] = match;
  if (!byId.has(base) || (alternate !== 'none' && (byId.get(alternate)?.mode !== 'dark' || byId.get(base).mode !== 'light'))) return undefined;
  const preset = byId.get(night && alternate !== 'none' ? alternate : base);
  const accent = accentHex === 'default' ? preset.accent : '#' + accentHex;
  return { ...preset, id, accent, style, base, alternate, accentHex };
}

export function themeStyle(theme) {
  return {
    '--board-background': theme.style === 'gradient' ? 'linear-gradient(135deg,' + theme.canvas + ',' + theme.surface + ')'
      : theme.style === 'texture' ? 'repeating-linear-gradient(45deg,' + theme.canvas + ' 0 8px,' + theme.raised + ' 8px 16px)'
      : theme.style === 'photo' ? 'var(--board-photo, ' + theme.canvas + ')' : theme.canvas,
    '--canvas': theme.canvas, '--surface': theme.surface, '--raised': theme.raised,
    '--ink': theme.ink, '--muted': theme.muted, '--theme-accent': theme.accent, '--accent': readableAccent(theme.accent,theme), '--line': theme.line,
  };
}
