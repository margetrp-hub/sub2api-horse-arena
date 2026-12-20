/**
 * Unified single-family minimalist brass linear SVG icon set (1.5px stroke, 16x16 viewBox).
 * Zero mixed icon packs and zero Emoji in UI chrome.
 */
export type BunkerIconName =
  | "coin"
  | "pickaxe"
  | "bolt"
  | "trophy"
  | "gacha"
  | "tasks"
  | "plug"
  | "crate"
  | "soundOn"
  | "soundOff"
  | "settings"
  | "zoomIn"
  | "zoomOut"
  | "reset"
  | "lock"
  | "upgrade"
  | "coffee"
  | "steam"
  | "crystal"
  | "cat"
  | "check"
  | "close"
  | "spark"
  | "layers"
  | "crew"
  | "chip"
  | "codex"
  | "star"
  | "flask"
  | "gift"
  | "help"
  | "expand"
  | "flame"
  | "heart"
  | "visit"
  | "poster";

const PATHS: Record<BunkerIconName, string> = {
  coin: `<circle cx="8" cy="8" r="5.5"/><path d="M8 5v6M6.5 6.8h3M6.5 9.2h3"/>`,
  pickaxe: `<path d="M3 13l6.5-6.5M5.5 3.5c2.8-.6 5.4.8 7 3.5M10.5 5.5l2 2"/>`,
  bolt: `<path d="M9.2 2L4 8.8h4L6.8 14 12 7.2H8z"/>`,
  trophy: `<path d="M5 3h6v3.2a3 3 0 0 1-6 0V3zM5 4.2H3a1.5 1.5 0 0 0 1.5 2.6M11 4.2h2a1.5 1.5 0 0 1-1.5 2.6M8 9.2V12M5.5 13h5"/>`,
  gacha: `<rect x="4" y="8.5" width="8" height="5" rx="1.2"/><circle cx="8" cy="5.5" r="3.5"/><circle cx="8" cy="11" r="1"/>`,
  tasks: `<rect x="3" y="2.5" width="10" height="11" rx="1.5"/><path d="M5.5 6h5M5.5 8.8h5M5.5 11.4h3"/>`,
  plug: `<path d="M6 2.5v3M10 2.5v3M4.5 5.5h7v2.2a3.5 3.5 0 0 1-7 0V5.5zM8 11.2V14"/>`,
  crate: `<rect x="2.5" y="4.5" width="11" height="9" rx="1.2"/><path d="M2.5 7.5h11M6.5 4.5V2.8h3v1.7"/>`,
  soundOn: `<path d="M3 6.2h2.6L9 3.5v9L5.6 9.8H3zM11.2 5.6a3.5 3.5 0 0 1 0 4.8M13 4a5.8 5.8 0 0 1 0 8"/>`,
  soundOff: `<path d="M3 6.2h2.6L9 3.5v9L5.6 9.8H3zM11 6l3 4M14 6l-3 4"/>`,
  settings: `<circle cx="8" cy="8" r="2.3"/><path d="M8 2.2v1.6M8 12.2v1.6M2.2 8h1.6M12.2 8h1.6M3.9 3.9l1.1 1.1M11 11l1.1 1.1M12.1 3.9L11 5M5 11l-1.1 1.1"/>`,
  zoomIn: `<path d="M8 3.5v9M3.5 8h9"/>`,
  zoomOut: `<path d="M3.5 8h9"/>`,
  reset: `<circle cx="8" cy="8" r="4.5"/><circle cx="8" cy="8" r="1.2"/><path d="M8 1.8v1.7M8 12.5v1.7M1.8 8h1.7M12.5 8h1.7"/>`,
  lock: `<rect x="3.5" y="7.2" width="9" height="6.3" rx="1.4"/><path d="M5.5 7.2V5.4a2.5 2.5 0 0 1 5 0v1.8"/>`,
  upgrade: `<path d="M8 12.5V4M4.5 7.2L8 3.6l3.5 3.6M4.5 13h7"/>`,
  coffee: `<path d="M3.5 6.5h7v4a3 3 0 0 1-3 3h-1a3 3 0 0 1-3-3v-4zM10.5 7.5h1.3a1.4 1.4 0 0 1 0 2.8h-1.3M5.5 4.2v-1.4M8.5 4.2v-1.4"/>`,
  steam: `<path d="M4.5 11.5c1-1.6-1-3.2 0-4.8M8 12.5c1-1.8-1-3.6 0-5.4M11.5 11.5c1-1.6-1-3.2 0-4.8"/>`,
  crystal: `<path d="M8 2l4 4.5L8 14 4 6.5 8 2zM4 6.5h8"/>`,
  cat: `<path d="M4 7.5L5 3.5l2.2 2h1.6l2.2-2 1 4a4 4 0 0 1-8 0zM6.5 8.5h.1M9.5 8.5h.1"/>`,
  check: `<path d="M3.5 8.4l3 3 6-6.4"/>`,
  close: `<path d="M4.2 4.2l7.6 7.6M11.8 4.2l-7.6 7.6"/>`,
  spark: `<path d="M8 2.2l1.4 4.4L13.8 8l-4.4 1.4L8 13.8l-1.4-4.4L2.2 8l4.4-1.4z"/>`,
  layers: `<path d="M8 2.5L2.5 5.5 8 8.5l5.5-3L8 2.5zM2.5 8.5L8 11.5l5.5-3M2.5 11.3L8 14l5.5-2.7"/>`,
  crew: `<circle cx="6" cy="5.5" r="2.2"/><path d="M2.2 13a3.8 3.8 0 0 1 7.6 0"/><circle cx="11.2" cy="6.2" r="1.7"/><path d="M10.4 13a3 3 0 0 1 3.6-2.9"/>`,
  chip: `<rect x="4.5" y="4.5" width="7" height="7" rx="1"/><path d="M6.5 2v2.5M9.5 2v2.5M6.5 11.5V14M9.5 11.5V14M2 6.5h2.5M2 9.5h2.5M11.5 6.5H14M11.5 9.5H14"/>`,
  codex: `<path d="M3 3h4.5a1.5 1.5 0 0 1 1.5 1.5V13a1.5 1.5 0 0 0-1.5-1.2H3V3zM13 3H8.5A1.5 1.5 0 0 0 7 4.5V13a1.5 1.5 0 0 1 1.5-1.2H13V3z"/>`,
  star: `<path d="M8 2.2l1.8 3.6 4 .6-2.9 2.8.7 4L8 11.3 4.4 13.2l.7-4-2.9-2.8 4-.6z"/>`,
  flask: `<path d="M6 2.5h4M7 2.5v3.2L3.5 12a1.4 1.4 0 0 0 1.2 2h6.6a1.4 1.4 0 0 0 1.2-2L9 5.7V2.5M5 10.2h6"/>`,
  gift: `<rect x="2.5" y="6.5" width="11" height="7" rx="1"/><path d="M2.5 9.2h11M8 6.5v7M8 6.5c-1.8 0-3-1-2.5-2.2.5-1 2-.5 2.5 2.2zm0 0c1.8 0 3-1 2.5-2.2-.5-1-2-.5-2.5 2.2z"/>`,
  help: `<circle cx="8" cy="8" r="5.8"/><path d="M6.3 6.2a1.8 1.8 0 0 1 3.4.7c0 1.1-1.7 1.3-1.7 2.4M8 11.6h.01"/>`,
  expand: `<path d="M3 6.5V3h3.5M13 6.5V3H9.5M3 9.5V13h3.5M13 9.5V13H9.5"/>`,
  flame: `<path d="M8.5 2.2c.4 2.4-1.8 3.4-1.6 5.4.1 1 .9 1.6 1.7 1.4.8-.2 1.2-1.1 1.1-2 1.8 1 2.6 3.1 1.8 5a4 4 0 0 1-7-1.8c0-2.4 1.8-4.1 4-8z"/>`,
  heart: `<path d="M8 13.4S2.5 10 2.5 6.2A2.9 2.9 0 0 1 8 4.8a2.9 2.9 0 0 1 5.5 1.4C13.5 10 8 13.4 8 13.4z"/>`,
  visit: `<path d="M2.5 8h8M7.5 5l3 3-3 3M10.5 3h2.2a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1h-2.2"/>`,
  poster: `<rect x="2.5" y="3" width="11" height="10" rx="1.4"/><circle cx="6" cy="6.4" r="1.1"/><path d="M3.5 11.5l3-2.8 2.2 2 2.3-2.4 2.5 3.2"/>`,
};

export function uiIcon(name: BunkerIconName, size = 15): string {
  return `<svg class="ui-ico" width="${size}" height="${size}" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PATHS[name]}</svg>`;
}
