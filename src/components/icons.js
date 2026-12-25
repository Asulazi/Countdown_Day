/* 统一 24x24 线条图标路径表（SVG innerHTML）*/
export const ICON_PATHS = {
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  'chevron-left': '<path d="M15 6l-6 6 6 6"/>',
  'chevron-right': '<path d="M9 6l6 6-6 6"/>',
  'chevron-down': '<path d="M6 9l6 6 6-6"/>',
  'chevron-up': '<path d="M18 15l-6-6-6 6"/>',
  refresh: '<path d="M20 11a8 8 0 1 0-2.3 6.4"/><path d="M20 4v7h-7"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  pin: '<path d="M12 17v5M5 9l1-4h12l1 4l-3 3v3H8v-3L5 9zM9 5V3h6v2"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  edit: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  check: '<path d="M5 12l5 5L20 7"/>',
  briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18M12 12v3"/>',
  heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1L12 21l7.7-7.6 1.1-1a5.5 5.5 0 0 0 0-7.8z"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5v14zM4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
  sparkles: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16z"/>',
  tag: '<path d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8zM7 7h.01"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  'sun-moon': '<circle cx="8" cy="12" r="4"/><path d="M8 4v2M8 18v2M2 12h2M14 12h2M3.8 6.3l1.4 1.4M10.8 15.7l1.4 1.4M3.8 17.7l1.4-1.4M10.8 8.3l1.4-1.4M20.5 14.5a4.5 4.5 0 0 1-5-5a4.5 4.5 0 1 0 5 5z"/>',
  download: '<path d="M12 3v12M7 10l5 5 5-5M4 19h16"/>',
  upload: '<path d="M12 15V3M7 8l5-5 5 5M4 19h16"/>',
  archive: '<rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v12h14V8M10 12h4"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  repeat: '<path d="M17 2l4 4-4 4M3 11V9a4 4 0 0 1 4-4h14M7 22l-4-4 4-4M21 13v2a4 4 0 0 1-4 4H3"/>',
  'calendar-clock': '<path d="M3 10h18M8 3v4M16 3v4"/><rect x="3" y="5" width="18" height="16" rx="3"/><circle cx="16.5" cy="16.5" r="3.5"/><path d="M16.5 15v1.5l1 1"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  'arrow-up-down': '<path d="M7 4v16M7 4l-3 3M7 4l3 3M17 20V4M17 20l-3-3M17 20l3-3"/>',
  sort: '<path d="M4 6h16M4 12h10M4 18h6"/>',
  'log-in': '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3"/>',
  home: '<path d="M3 11l9-8 9 8v10a1 1 0 0 1-1 1h-5v-7h-6v7H4a1 1 0 0 1-1-1V11z"/>',
  file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  coffee: '<path d="M17 8h2a3 3 0 0 1 0 6h-2M3 8h14v6a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5V8zM6 2v3M10 2v3M14 2v3"/>',
  briefcaseBusiness: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18M12 12v3"/>',
  restore: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>',
  /* ===== 事件图标（图标选择器用，统一 24x24 线条） ===== */
  cake: '<path d="M4 21h16M5 21v-6h14v6M7 15V9h10v6M12 9V6"/><path d="M12 3.5a1.5 1.5 0 0 0-1.5 1.5c0 .8 1.5 1 1.5 1s1.5-.2 1.5-1A1.5 1.5 0 0 0 12 3.5z"/><path d="M7 12h2M15 12h2"/>',
  gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v8h14v-8M12 8v12"/><path d="M12 8c-2.5 0-4.5-1-4.5-2.5S9.5 3 12 8zm0 0c2.5 0 4.5-1 4.5-2.5S14.5 3 12 8z"/>',
  plane: '<path d="M10.5 13.5L3 11l1.5-1.5L10 10l4-5.5L16.5 3l-1 3.5L11 13l.5 5.5L10 20l-2-5.5L3 13.5"/>',
  train: '<rect x="5" y="3" width="14" height="13" rx="3"/><path d="M5 10h14M9 6h6M8 19l-2 2M16 19l2 2M9 16h.01M15 16h.01"/>',
  car: '<path d="M5 16l1.5-6h11L19 16M3 16h18v3H3zM6 19v1M18 19v1"/><path d="M7.5 13h.01M16.5 13h.01"/>',
  'graduation-cap': '<path d="M2 9l10-5 10 5-10 5L2 9z"/><path d="M6 11.5V16c0 1.5 3 3 6 3s6-1.5 6-3v-4.5M22 9v5"/>',
  'ring': '<circle cx="12" cy="14" r="6"/><path d="M9 5l3-2 3 2-3 3-3-3z"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0V4z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 21h8M9 17h6l1 4H8l1-4z"/>',
  football: '<circle cx="12" cy="12" r="9"/><path d="M12 7l3 2v3l-3 2-3-2V9l3-2zM12 3v4M12 17v4M3.5 9.5L7 11M17 11l3.5-1.5M5 18l3-2.5M19 18l-3-2.5"/>',
  basketball: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3v18M5.6 5.6c3 3 3 9.8 0 12.8M18.4 5.6c-3 3-3 9.8 0 12.8"/>',
  music: '<path d="M9 18V6l10-2v12"/><circle cx="6" cy="18" r="3"/><circle cx="16" cy="16" r="3"/>',
  film: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/>',
  star: '<path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3z"/>',
  flag: '<path d="M5 21V4M5 4h12l-2 4 2 4H5"/>',
  home: '<path d="M3 11l9-8 9 8v10a1 1 0 0 1-1 1h-5v-7h-6v7H4a1 1 0 0 1-1-1V11z"/>',
  dog: '<path d="M7 15c-2 0-3-2-3-4 0-1.5.8-3 2-3.5L5 4l3 2c1.3-.5 2.7-.5 4 0l3-2-1 3.5c1.2.5 2 2 2 3.5 0 2-1 4-3 4l-1 2v4h-2v-3h-2v3H8v-4l-1-2z"/><path d="M9.5 11h.01M14.5 11h.01"/>',
  cat: '<path d="M4 10l1-6 4 3.5c1-.3 2-.5 3-.5s2 .2 3 .5L19 4l1 6c.6.8 1 1.8 1 3 0 4-4 7-9 7s-9-3-9-7c0-1.2.4-2.2 1-3z"/><path d="M9 13h.01M15 13h.01M11 16c.6.5 1.4.5 2 0"/>',
  baby: '<circle cx="12" cy="9" r="5"/><path d="M12 4a2 2 0 0 1 2 2M6 21c0-3 2.5-5 6-5s6 2 6 5M9 9h.01M15 9h.01"/>',
  coins: '<circle cx="9" cy="9" r="6"/><path d="M15.5 7.5a6 6 0 1 1-8 8M9 6v6M7 9h4"/>',
  pill: '<path d="M10.5 20.5a5 5 0 0 1-7-7l10-10a5 5 0 0 1 7 7l-10 10z"/><path d="M8.5 8.5l7 7"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4V8z"/><circle cx="12" cy="13" r="3.5"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3M14 9l2 2"/>',
  umbrella: '<path d="M12 3a9 9 0 0 1 9 9H3a9 9 0 0 1 9-9zM12 12v6a2 2 0 0 0 4 0"/>',
  "wedding-arch": '<path d="M4 21V8M20 21V8M4 8a8 8 0 0 1 16 0"/><path d="M4 12h16M12 3v2"/>',
  balloon: '<ellipse cx="12" cy="9" rx="6" ry="7"/><path d="M12 16l-1 2h2l-1-2zM11 18c-1 2-2 2-2 4M13 18c1 2 2 2 2 4"/>',
  'baby-bottle': '<path d="M9 8h6v12a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2V8z"/><path d="M8 8h8M10 8V5h4v3M10 5c0-1.5 4-1.5 4 0"/>',
  'exam-paper': '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 11h8M8 15h4M15 16l1.5 1.5L19 15"/>',
  stethoscope: '<path d="M5 3v6a4 4 0 0 0 8 0V3M5 3h2M11 3h2M9 13v3a4 4 0 0 0 8 0v-2"/><circle cx="17" cy="11" r="2"/>',
  syringe: '<path d="M14 4l6 6M17 7l-9 9-3-3 9-9 3 3zM8 13l-3 3 3 3 3-3M4 20l2-2M16 6l2 2M13 9l2 2M10 12l2 2"/>',
  'smile-plus': '<circle cx="12" cy="12" r="9"/><path d="M9 10h.01M15 10h.01M8.5 14.5c1 1 2.2 1.5 3.5 1.5s2.5-.5 3.5-1.5M19 3v4M17 5h4"/>',
  anchor: '<circle cx="12" cy="5" r="2"/><path d="M12 7v14M5 12H3a9 9 0 0 0 18 0h-2M8 9h8"/>',
  rocket: '<path d="M12 3c3 2 5 5.5 5 9l-2 2h-6l-2-2c0-3.5 2-7 5-9z"/><circle cx="12" cy="10" r="2"/><path d="M7 14l-3 3 4 1M17 14l3 3-4 1M10 19l1 2h2l1-2"/>',
  'piggy-bank': '<path d="M5 12a7 6 0 0 1 14-1h2v4h-2a7 6 0 0 1-2 3v3h-3v-2H9v2H6v-3a7 6 0 0 1-1-6z"/><path d="M9 8c1.5-1.5 4.5-1.5 6 0M16 12h.01M3 11h2"/>',
  utensils: '<path d="M5 3v7a2 2 0 0 0 4 0V3M7 3v18M15 3v18M15 11c2.5 0 4-2 4-5V3h-4v8z"/>',
  "eye-off": '<path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.2A10 10 0 0 1 12 5c6 0 9 7 9 7a17 17 0 0 1-3 3.9M6.1 6.1A17 17 0 0 0 3 12s3 7 9 7c1.4 0 2.7-.3 3.9-.9"/>',
  eye: '<path d="M3 12s3-7 9-7 9 7 9 7-3 7-9 7-9-7-9-7z"/><circle cx="12" cy="12" r="3"/>',
  palette: '<path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 2-2s-.5-2 1-2h2a4 4 0 0 0 4-4c0-5.5-4-10-9-10z"/><circle cx="7.5" cy="11" r="1.2"/><circle cx="10" cy="7.5" r="1.2"/><circle cx="14.5" cy="7.5" r="1.2"/><circle cx="17" cy="11" r="1.2"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="M21 16l-5-5-6 7-3-3-4 4"/>',
  dumbbell: '<path d="M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12"/>',
  gamepad: '<path d="M6 9h12a4 4 0 0 1 4 4v2a3 3 0 0 1-5.5 1.6L15 15H9l-1.5 1.6A3 3 0 0 1 2 15v-2a4 4 0 0 1 4-4z"/><path d="M7.5 12v2M6.5 13h2M15.5 12.5h.01M17.5 14h.01"/>',
  'paw-print': '<circle cx="7" cy="9" r="2"/><circle cx="17" cy="9" r="2"/><circle cx="4.5" cy="14" r="1.7"/><circle cx="19.5" cy="14" r="1.7"/><path d="M12 11c2.8 0 5 2.2 5 4.7 0 1.7-1.3 2.8-2.8 2.8-1 0-1.6-.5-2.2-.5s-1.2.5-2.2.5C8.3 18.5 7 17.4 7 15.7 7 13.2 9.2 11 12 11z"/>',
  tooth: '<path d="M7 3c-2.5 0-4 2-4 4.5 0 3 1 4.5 1.5 7.5.4 2.3.6 6 2 6s1.4-3 2.5-3 1.1 3 2.5 3 1.6-3.7 2-6c.5-3 1.5-4.5 1.5-7.5C17 5 15.5 3 13 3c-1.5 0-2.5.8-3 .8S8.5 3 7 3z"/>',
  scissors: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8.1 8.1L20 20M8.1 15.9L20 4M14.5 11.5l2.5 2.5"/>',
  'armchair': '<path d="M5 11V7a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v4"/><path d="M3 13a2 2 0 0 1 4 0v1h10v-1a2 2 0 0 1 4 0v5H3v-5zM6 18v2M18 18v2"/>',
  'ticket': '<path d="M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4V8z"/><path d="M9 7v10" stroke-dasharray="2 2"/>',
  'volume-1': '<path d="M11 5L6 9H3v6h3l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',
  'bell-ring': '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9z"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0M4 2C2.6 3.4 2 5 2 7M20 2c1.4 1.4 2 3 2 5"/>',
  'sunrise': '<path d="M12 2v4M5 9l-1.5-1.5M19 9l1.5-1.5M2 14h3M19 14h3M8 14a4 4 0 0 1 8 0M3 19h18M6 22h12"/>',
  'moon-star': '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/><path d="M19 3l.7 1.8L21.5 5.5l-1.8.7L19 8l-.7-1.8L16.5 5.5l1.8-.7L19 3z"/>',
  'zodiac': '<circle cx="12" cy="12" r="9"/><path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6L5.6 18.4"/>',
  'heart-pulse': '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1L12 21l7.7-7.6 1.1-1a5.5 5.5 0 0 0 0-7.8z"/><path d="M3.5 12h4l1.5-3 3 6 1.5-3h6"/>',
  'shield-check': '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z"/><path d="M9 12l2 2 4-4"/>',
  'handshake': '<path d="M8 12l3-3 2 2 3-3 4 4-5 5-2-2-2 2-3-3z"/><path d="M2 9l4-4 3 3M22 9l-4-4-3 3M8 15l2 2M11 17l2 2"/>',
  'hand-heart': '<path d="M12 5.5c1.2-1.6 3.5-1.3 4.3.3.7 1.3 0 2.7-1.2 3.7L12 12l-3.1-2.5C7.7 8.5 7 7.1 7.7 5.8c.8-1.6 3.1-1.9 4.3-.3z"/><path d="M3 14h3l4 3h5a2 2 0 0 1 0 4H9l-4-1M3 14v7"/>',
  "flask": '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4A2 2 0 0 0 19 18l-5-9V3"/><path d="M7.5 15h9"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.6 1 1.5 1 2.5h6c0-1 .3-1.9 1-2.5A6 6 0 0 0 12 3z"/>',
  crown: '<path d="M3 8l4 4 5-7 5 7 4-4-2 11H5L3 8z"/><path d="M5 19h14"/>',
  suitcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M8 11v5M16 11v5"/>',
  /* ===== v1.3.0 新增（彩色 / 线条 / 3D 通用） ===== */
  'party-popper': '<path d="M5.5 9.5L2 22l12.5-3.5M5.5 9.5c2-4 6.5-6 10.5-4.5M5.5 9.5c1.5 3.5 4.5 6.5 9 9M16 5l1.5-1.5M20 9h2M19.5 14.5l1.5 1"/><circle cx="16" cy="8" r="1.3"/><circle cx="12.5" cy="5.5" r="1"/><circle cx="19" cy="12" r="1"/>',
  'confetti': '<path d="M3 21l4-11 7 7-11 4z"/><path d="M14 10l2-2M17 13l3-1M18 6l2-2M11 6V3M15 15l2 2"/><circle cx="20" cy="10" r="1"/><circle cx="9" cy="8" r="1"/>',
  'champagne': '<path d="M9 3h6l-1 8a2 2 0 0 1-4 0L9 3z"/><path d="M8 3h8M12 13v7M8 21h8M9 7h6"/><path d="M6 2l1 2M18 2l-1 2"/>',
  'cake-birthday': '<path d="M4 21h16M5 21v-7h14v7M7 14V10h10v4M12 10V7"/><path d="M12 7c-1 0-1.5-.8-1.5-1.5S12 3 12 3s1.5 1.7 1.5 2.5S13 7 12 7z"/><path d="M7 17.5c.8.8 1.7.8 2.5 0s1.7-.8 2.5 0 1.7.8 2.5 0 1.7-.8 2.5 0"/>',
  'ribbon': '<path d="M12 3l3 3-3 3-3-3 3-3z"/><path d="M9 6L3 9v6l6 3 3-3 3 3 6-3V9l-6-3M9 6v12M15 6v12"/><path d="M12 9v6"/>',
  'bouquet': '<path d="M7 12c-2 0-3.5-1.5-3.5-3.5S5 5 7 5s3.5 1.5 3.5 3.5S9 12 7 12zM17 12c-2 0-3.5-1.5-3.5-3.5S15 5 17 5s3.5 1.5 3.5 3.5S19 12 17 12zM12 9c-1.5 0-2.7-1.2-2.7-2.7S10.5 3.5 12 3.5s2.7 1.2 2.7 2.7S13.5 9 12 9z"/><path d="M12 12v9M8 21l4-4 4 4M9 15l3 2 3-2"/>',
  'medal': '<circle cx="12" cy="14" r="6"/><circle cx="12" cy="14" r="3"/><path d="M8 3l2.5 6M16 3l-2.5 6M12 13l.8 1.5h1.6l-1.2 1 .4 1.6L12 16.2l-1.6 1.2.4-1.6-1.2-1h1.6z"/>',
  'target': '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
  'clipboard-check': '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 11h6M9 15h4M9 8h.01M12 8h.01"/><path d="M13 18l2 2 4-4"/>',
  'laptop': '<rect x="4" y="5" width="16" height="10" rx="2"/><path d="M2 19h20l-2-4H4z"/>',
  'code': '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M13 5l-2 14"/>',
  'presentation': '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M12 16v3M8 21l4-2 4 2M7 11l2 2 4-4 2 2 2-2"/>',
  'calculator': '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01"/>',
  'wallet': '<path d="M3 7a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M3 9h17M16 13h2v3h-2z"/>',
  'credit-card': '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>',
  'chart-up': '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/><path d="M16 8h3v3"/>',
  'banknote': '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="3"/><path d="M6 9v.01M18 15v.01"/>',
  'shopping-bag': '<path d="M5 8h14l-1 13H6L5 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
  'hotel-bed': '<path d="M3 18V8M3 14h18v4M3 11h8a4 4 0 0 1 4 4"/><circle cx="7" cy="9" r="1.5"/>',
  'mountain': '<path d="M2 20l6-11 4 6 3-4 7 9z"/><path d="M6 12l2 1.5L10 11M14 13l1.5 1.5"/>',
  'palm-tree': '<path d="M12 21c0-6 1-10 3-13"/><path d="M15 8c-3-3-7-2-9 1 3-1 6 0 9-1zM15 8c0-4 3-5 6-4-2 1-4 2-6 4zM15 8c3-1 6 0 7 3-3-1-5-1-7-3z"/><path d="M5 21h14"/>',
  'ship': '<path d="M3 15l2 5h14l2-5-9-3-9 3z"/><path d="M12 12V4l5 3-5 2M4 20c1 0 1.5-1 2.5-1s1.5 1 2.5 1 1.5-1 2.5-1 1.5 1 2.5 1 1.5-1 2.5-1 1.5 1 2.5 1"/>',
  'tent': '<path d="M12 3L2 21h20L12 3z"/><path d="M12 3v18M12 12l-5 9M12 12l5 9"/>',
  'bike': '<circle cx="6" cy="17" r="3.5"/><circle cx="18" cy="17" r="3.5"/><path d="M6 17l4-8h5l3 8M10 9l3 8M15 9l-1-3h3"/>',
  'bus': '<rect x="4" y="3" width="16" height="15" rx="3"/><path d="M4 11h16M8 7h.01M16 7h.01M7 18v2M17 18v2M8 15h.01M16 15h.01"/>',
  'dish': '<circle cx="12" cy="13" r="8"/><circle cx="12" cy="13" r="3.5"/><path d="M4 13h16M12 5v16"/>',
  'beer': '<path d="M6 6h10v15H6z"/><path d="M16 9h2a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-2M6 6c-2 0-2-3 0-3s2 3 4 3 2-3 4-3 2 3 4 3M9 10v7M13 10v7"/>',
  'wine': '<path d="M8 3h8l-.5 6a3.5 3.5 0 0 1-7 0L8 3z"/><path d="M12 13v6M8 21h8M8 7h8"/>',
  'music-note': '<path d="M9 18V5l10-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="16" cy="16" r="3"/>',
  'guitar': '<path d="M14 3l7 7-2 2-2-2-2 2c1 2 .5 4-1 5.5-1.5 1.5-3.5 2-5.5 1s-3-3-2-5 3-3 5-2l2-2-2-2 2-2z"/><circle cx="9" cy="15" r="1.5"/>',
  'movie-clapper': '<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M3 8l3-4h4l-3 4M10 8l3-4h4l-3 4M17 8l3-4h1v4"/><path d="M8 13h8"/>',
  'popcorn': '<path d="M6 9h12l-1.5 12h-9L6 9z"/><path d="M6 9c-2 0-2-3 0-3 0-2 3-2 3 0 0-2 3-2 3 0 0-2 3-2 3 0 0-2 3-2 3 0 2 0 2 3 0 3M9 13l6 4M15 13l-6 4"/>',
  'puzzle': '<path d="M4 8h4a2 2 0 1 1 4 0h4v4a2 2 0 1 1 0 4v4h-4a2 2 0 1 0-4 0H4v-4a2 2 0 1 0 0-4V8z"/>',
  'dice': '<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1.2"/><circle cx="15" cy="9" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="9" cy="15" r="1.2"/><circle cx="15" cy="15" r="1.2"/>',
  'chess': '<path d="M8 21h8M9 18h6M9 18l1-4h4l1 4M10 14c-2-2-2-5 0-7l-1-3h6l-1 3c2 2 2 5 0 7h-4z"/>',
  'tv': '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M8 21h8M12 18v3M8 3l4 3 4-3"/>',
  'headphones': '<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/>',
  'mic': '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M8 21h8"/>',
  'shirt': '<path d="M8 3L3 6l2 4 3-1v12h8V9l3 1 2-4-5-3-2 2h-4L8 3z"/>',
  'gem': '<path d="M6 3h12l4 6-10 12L2 9l4-6z"/><path d="M2 9h20M9 3l-1 6 4 12 4-12-1-6"/>',
  'watch': '<circle cx="12" cy="12" r="6"/><path d="M9 12h3l2-2M9 3h6l1 3M9 21h6l1-3"/>',
  'alarm-clock': '<circle cx="12" cy="13" r="7"/><path d="M12 9v4l3 2M4 4L2 6M20 4l2 2"/>',
  'hourglass': '<path d="M6 3h12M6 21h12M7 3c0 5 5 6 5 9s-5 4-5 9M17 3c0 5-5 6-5 9s5 4 5 9"/>',
  'building': '<rect x="5" y="3" width="14" height="18" rx="1"/><path d="M9 7h2M13 7h2M9 11h2M13 11h2M9 15h2M13 15h2M10 21v-3h4v3"/>',
  'factory': '<path d="M3 21V10l5 3V10l5 3V10l5 3V21z"/><path d="M3 21h18M18 10V5h3v5M7 16h2M12 16h2"/>',
  'brain': '<path d="M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 3c0 1 .4 1.9 1 2.5A3 3 0 0 0 6 17a3 3 0 0 0 4 2.8V4zM15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 3c0 1-.4 1.9-1 2.5a3 3 0 0 1 1 3.5 3 3 0 0 1-4 2.8V4z"/><path d="M9 9h2M13 9h2M9 14h2M13 14h2"/>',
  'dna': '<path d="M4 3c8 4 8 14 16 18M20 3C12 7 12 17 4 21M7 6h10M6 10h12M6 14h12M7 18h10"/>',
  'leaf': '<path d="M4 20C4 10 10 4 21 3c0 11-6 17-16 17"/><path d="M4 20c3-6 7-10 12-13"/>',
  'sprout': '<path d="M12 21v-8M12 13c-4 0-7-3-7-7 4 0 7 3 7 7zM12 13c4 0 7-3 7-7-4 0-7 3-7 7zM7 21h10"/>',
  'snowflake': '<path d="M12 2v20M4 5l16 14M20 5L4 19M12 6l3-2M12 6L9 4M12 18l3 2M12 18l-3 2M5.5 7.5l3.5 1M5.5 7.5L6 4M18.5 16.5L15 16M18.5 16.5L18 20M18.5 7.5L15 8.5M18.5 7.5L18 4M5.5 16.5L9 15.5M5.5 16.5L6 20"/>',
  'thermometer': '<path d="M10 4a2 2 0 0 1 4 0v10a4 4 0 1 1-4 0V4z"/><path d="M12 9v7M15 6h3M15 10h3"/>',
  'bandage': '<rect x="2" y="8" width="20" height="8" rx="4" transform="rotate(-45 12 12)"/><path d="M9 12h.01M12 12h.01M12 15h.01M15 12h.01M12 9h.01"/>',
  'first-aid': '<rect x="3" y="6" width="18" height="14" rx="2"/><path d="M9 6V4h6v2M12 10v6M9 13h6"/>',
  'shopping-cart': '<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M3 4h2l2.5 11h11L21 8H6"/>',
  'gift-card': '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M12 6v13M3 10h18"/><path d="M12 6c-1.5 0-3-1-3-2s1-1.5 2-1 1 2 1 3zM12 6c1.5 0 3-1 3-2s-1-1.5-2-1-1 2-1 3z"/>',
  'rings-wedding': '<circle cx="9" cy="14" r="5"/><circle cx="15" cy="14" r="5"/><path d="M12 6l1.5-1.5L15 6l-1.5 1.5L12 6zM9 4l1 1M15 4l-1 1"/>',
  'baby-carriage': '<path d="M7 12a5 5 0 0 1 10 0M4 12h17l-2 5H6zM9 17v2M16 17v2"/><circle cx="8" cy="20" r="1.5"/><circle cx="17" cy="20" r="1.5"/><path d="M17 7l3-3M19 4l2 2"/>',
  'books': '<path d="M4 5h4v15H4zM8 5h4v15H8z"/><path d="M12 6l4-1 3 14-4 1-3-14z"/>',
  'pencil-ruler': '<path d="M3 17l10-10 3 3L6 20H3v-3zM14 6l2-2 3 3-2 2"/><path d="M18 10l3 3-4 4-3-3"/>',
  'lightbulb-on': '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.6 1 1.5 1 2.5h6c0-1 .3-1.9 1-2.5A6 6 0 0 0 12 3z"/><path d="M3 8h1M20 8h1M5 3l1 1M19 3l-1 1"/>',
  'certificate': '<rect x="3" y="4" width="18" height="14" rx="2"/><path d="M7 9h10M7 13h6"/><circle cx="17" cy="15" r="3"/><path d="M15.5 17.5L15 21l2-1 2 1-.5-3.5"/>',
  'language': '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/><path d="M9 8h6l-6 8h6"/>',
  'earth-asia': '<circle cx="12" cy="12" r="9"/><path d="M7 4l2 3-1 3 3 2 1 4-2 3M14 3l-1 3 3 2 3-1 2 3M13 12l2 2-1 3"/>',
  'school': '<path d="M3 21h18M5 21V10l7-5 7 5v11M9 21v-5h6v5M12 10v2"/>',
  'office-chair': '<path d="M8 3h8l1 8H7l1-8z"/><path d="M7 11h10v3H7zM12 14v4M8 21l4-3 4 3M9 18h6"/>',
  'dumbbell-alt': '<path d="M2 12h3M19 12h3M6 8v8M18 8v8M9 6v12M15 6v12M9 12h6"/>',
  'run': '<circle cx="14" cy="4" r="2"/><path d="M14 6l-4 5 3 3-2 7M10 11l-4 1M13 14l4 2 3-1M10 21l-1-3"/>',
  'swim': '<circle cx="16" cy="5" r="2"/><path d="M2 18c2 0 2-2 4-2s2 2 4 2 2-2 4-2 2 2 4 2 2-2 4-2M8 13l4-4 4 2 3-2"/>',
  'yoga': '<circle cx="12" cy="4" r="2"/><path d="M12 6v6M6 20l6-6 6 6M4 13l8 1 8-1"/>',
  'volleyball': '<circle cx="12" cy="12" r="9"/><path d="M12 3c3 4 3 14 0 18M3.5 9c5 1 10 4 12 9M20.5 9c-5 1-10 4-12 9"/>',
  'pingpong': '<circle cx="9" cy="9" r="5"/><path d="M12.5 12.5l7 7"/><path d="M6 7c1.5-1 3.5-1 5 0"/>',
  'badminton': '<path d="M14 10l6 6-2 2-6-6"/><path d="M14 10c-2-2-2-5 0-7 1 2 3 3 5 3 0 2-1 4-3 5"/><path d="M12 12l-8 8"/>',
  'trophy-star': '<path d="M8 4h8v5a4 4 0 0 1-8 0V4z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M9 21h6M10 17h4l1 4H9l1-4z"/><path d="M12 6l.6 1.2 1.3.2-1 0.9.3 1.3-1.2-.7-1.2.7.3-1.3-1-.9 1.3-.2z"/>',
  'chinese-lantern': '<path d="M9 3h6M10 3v2M14 3v2M12 5c-4 0-6 3-6 7s2 7 6 7 6-3 6-7-2-7-6-7z"/><path d="M9 8c-1 2.5-1 5.5 0 8M15 8c1 2.5 1 5.5 0 8M12 5v14M10 19v2M14 19v2"/>',
  'firework': '<path d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="4" r="1"/><circle cx="12" cy="20" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="20" cy="12" r="1"/>',
  'chinese-knot': '<path d="M12 2v3M12 19v3M9 5h6v3H9zM9 16h6v3H9zM8 8l-3 4 3 4M16 8l3 4-3 4M8 8h8M8 16h8M5 12h14"/>',
  'moon-cake': '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><path d="M12 4v3M12 17v3M4 12h3M17 12h3M6.5 6.5l2 2M15.5 15.5l2 2M17.5 6.5l-2 2M8.5 15.5l-2 2"/>',
  'zongzi': '<path d="M12 3l8 12-4 6H8l-4-6 8-12z"/><path d="M4 15h16M8 21l4-6 4 6M9 11l3 2 3-2"/>',
  'red-envelope': '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M4 8h16M12 11l1.5 1.5a2 2 0 1 1-3 0L12 11z"/><circle cx="12" cy="12" r="2"/>',
}

/* ============================================================
 * 彩色（emoji 风）渲染支持
 *
 * 把 ICON_PATHS[key] 的 innerHTML 拆成若干「分区」，按顺序分配角色：
 *  - 首个闭合形状（rect / circle / 闭合 path）→ a 主色
 *  - 第二个闭合形状 → b 辅色
 *  - 其余闭合形状 → c 点缀色
 *  - 开放线条（M... 无 z 且 无 fill 意图的 path）→ s 描边（深色）
 * 没有闭合形状的图标退化为「描边 + 浅色填充」。
 * ============================================================ */
const SHAPE_RE = /<(rect|circle|ellipse|polygon|path)\b([^>]*)\/?>(?:<\/\1>)?/g

/** path 的 d 是否闭合（含 z/Z）或明确为形状（首字母 M 且含 A/C 弧线闭合） */
function isClosedPath(attrs) {
  const d = /\bd="([^"]*)"/.exec(attrs)?.[1] || ''
  if (/[zZ]/.test(d)) return true
  // 无 z 的多段路径：线段数 >= 4 视为形状轮廓（蛋糕胚、车身等），否则视为装饰线条
  const segs = (d.match(/[hlvcsqta]/gi) || []).length
  return segs >= 4
}

/**
 * 拆分图标 innerHTML 为着色分区
 * @returns {{ inner: string, role: 'a'|'b'|'c'|'s' }[]}
 */
export function colorParts(key) {
  const src = ICON_PATHS[key] || ICON_PATHS.tag
  const parts = []
  let shapeIdx = 0
  let m
  SHAPE_RE.lastIndex = 0
  while ((m = SHAPE_RE.exec(src))) {
    const tag = m[1]
    const attrs = m[2]
    // attrs 会带入源码里「/>」的斜杠；拼回去时按「是否已带引号结尾」决定闭合方式，
    // 否则会出现 z""/> 这种非法 XML，导致 canvas / Safari 加载失败
    const clean = attrs.replace(/\s*\/\s*$/, '')
    const inner = /["']$/.test(clean) ? `<${tag}${clean}/>` : `<${tag}${clean}>`
    const isShape = tag !== 'path' || isClosedPath(attrs)
    let role
    let fillIdx = -1
    if (isShape) {
      role = 'f'
      fillIdx = shapeIdx
      shapeIdx++
    } else {
      role = 's'
    }
    parts.push({ inner, role, fillIdx })
  }
  return parts
}

/**
 * 逐部件配色覆盖表：key → 按填充顺序的颜色数组
 * 只写前几个也行，后面的按 colorPalette 的 a/b/c 循环补
 * 这是让彩色图标有「emoji 感」的关键：同一图标的底盘 / 主体 / 装饰各用不同颜色
 */
export const COLOR_PART_OVERRIDES = {
  // ---- 生活 ----
  star: ['#f8d648', '#f2a93b'],
  heart: ['#ee5a6f', '#f590a4'],
  sparkles: ['#f8d648', '#f2a93b', '#9b7bf4'],
  home: ['#f2a93b', '#fff1d6', '#c96f4a'],
  coffee: ['#fffaf0', '#a9744f', '#f2a93b'],
  cake: ['#f6b1cf', '#fff3b0', '#f2a93b', '#e46a6a'],
  utensils: ['#c9d3e0', '#e8a0b4'],
  armchair: ['#e8963c', '#f7c59f', '#a0522d'],
  key: ['#f2c94c', '#f8e71c', '#e67e22'],
  camera: ['#4a5b7a', '#6fb3e0', '#f2c94c'],
  image: ['#4a5b7a', '#8fd0f5', '#f2c94c'],
  'bell-ring': ['#f2c94c', '#f8e71c', '#e67e22'],
  dish: ['#fffaf0', '#f2a93b', '#e879a6'],
  beer: ['#f8e71c', '#fff3b0', '#f2a93b'],
  wine: ['#b91c5b', '#f472b6', '#f2c94c'],
  'shopping-bag': ['#f2994a', '#f7c59f', '#e879a6'],
  shirt: ['#6fb3e0', '#c7e5f7', '#ffffff'],
  watch: ['#5b8def', '#c7e5f7', '#f2c94c'],
  'cake-birthday': ['#f6b1cf', '#fff3b0', '#f2a93b', '#e46a6a'],
  gift: ['#e74c3c', '#f8e71c', '#f2994a'],
  'gift-card': ['#e74c3c', '#f8e71c', '#f2994a'],
  balloon: ['#f472b6', '#fbbf24', '#60a5fa'],
  'party-popper': ['#f2994a', '#bb6bd9', '#60a5fa'],
  confetti: ['#f2994a', '#bb6bd9', '#60a5fa'],
  champagne: ['#f2c94c', '#f8e71c', '#6fcf97'],
  ribbon: ['#f472b6', '#fbbf24', '#6fcf97'],
  'wedding-arch': ['#f472b6', '#fde68a', '#6fcf97'],
  'rings-wedding': ['#f2c94c', '#fbbf24', '#ffffff'],
  ring: ['#f2c94c', '#fbbf24', '#ffffff'],
  bouquet: ['#f472b6', '#fbbf24', '#6fcf97'],
  trophy: ['#f8d648', '#f2a93b', '#e67e22'],
  'trophy-star': ['#f8d648', '#f2a93b', '#e67e22'],
  crown: ['#f8d648', '#f2a93b', '#e46a6a'],
  medal: ['#f8d648', '#f2a93b', '#5b8def'],
  firework: ['#f2994a', '#bb6bd9', '#60a5fa'],
  'chinese-lantern': ['#e74c3c', '#f8e71c', '#f2c94c'],
  'red-envelope': ['#e74c3c', '#f8e71c', '#f2c94c'],
  'chinese-knot': ['#e74c3c', '#f8e71c'],
  'moon-cake': ['#d4a373', '#f5deb3', '#f2c94c'],
  zongzi: ['#6fcf97', '#a7d97a', '#f2c94c'],
  // ---- 出行 ----
  plane: ['#6fb3e0', '#c7e5f7', '#e46a6a'],
  train: ['#f2994a', '#f7c59f', '#60a5fa'],
  car: ['#5b8def', '#c7e5f7', '#2d3a5c'],
  bus: ['#f2994a', '#f7c59f', '#60a5fa'],
  bike: ['#5b8def', '#c7e5f7', '#2d3a5c'],
  ship: ['#4a90c2', '#c7e5f7', '#e46a6a'],
  globe: ['#60a5fa', '#6fcf97', '#f2c94c'],
  'earth-asia': ['#60a5fa', '#6fcf97', '#f2c94c'],
  anchor: ['#4a90c2', '#c7e5f7', '#e46a6a'],
  rocket: ['#6fb3e0', '#f472b6', '#fbbf24'],
  flag: ['#e74c3c', '#f8e71c', '#ffffff'],
  umbrella: ['#f472b6', '#fbbf24', '#60a5fa'],
  suitcase: ['#c98a5a', '#e8b88a', '#f2c94c'],
  'hotel-bed': ['#c98a5a', '#f8e71c', '#f472b6'],
  mountain: ['#6fcf97', '#a7d97a', '#ffffff'],
  'palm-tree': ['#6fcf97', '#a7d97a', '#c98a5a'],
  tent: ['#6fcf97', '#f2994a', '#a7d97a'],
  ticket: ['#f8d648', '#fbbf24', '#e74c3c'],
  // ---- 工作学习 ----
  briefcase: ['#c98a5a', '#e8b88a', '#f2c94c'],
  briefcaseBusiness: ['#c98a5a', '#e8b88a', '#f2c94c'],
  book: ['#5b8def', '#e46a6a', '#9bc1ff'],
  books: ['#e46a6a', '#5b8def', '#6fcf97'],
  'graduation-cap': ['#2d3a5c', '#f8d648', '#e46a6a'],
  school: ['#f2a93b', '#f7c59f', '#60a5fa'],
  'exam-paper': ['#ffffff', '#5b8def', '#e46a6a'],
  'clipboard-check': ['#c98a5a', '#ffffff', '#6fcf97'],
  certificate: ['#fff1d6', '#f8d648', '#e46a6a'],
  bulb: ['#f8d648', '#fbbf24', '#f2a93b'],
  'lightbulb-on': ['#f8d648', '#fbbf24', '#f2a93b'],
  flask: ['#60a5fa', '#bb6bd9', '#6fcf97'],
  palette: ['#f472b6', '#f8d648', '#60a5fa'],
  handshake: ['#e8b88a', '#c98a5a', '#5b8def'],
  'shield-check': ['#5b8def', '#9bc1ff', '#6fcf97'],
  edit: ['#f2994a', '#f8d648', '#5b8def'],
  'pencil-ruler': ['#f2994a', '#f8d648', '#5b8def'],
  clock: ['#60a5fa', '#c7e5f7', '#e46a6a'],
  'alarm-clock': ['#e46a6a', '#fbbf24', '#60a5fa'],
  hourglass: ['#60a5fa', '#fbbf24', '#c7e5f7'],
  target: ['#e74c3c', '#ffffff', '#f8d648'],
  laptop: ['#4a5b7a', '#6fb3e0', '#6fcf97'],
  code: ['#4a5b7a', '#6fcf97', '#fbbf24'],
  presentation: ['#4a5b7a', '#6fb3e0', '#f472b6'],
  calculator: ['#4a5b7a', '#c7e5f7', '#6fcf97'],
  building: ['#f2a93b', '#f7c59f', '#60a5fa'],
  factory: ['#a0785a', '#c9d3e0', '#f2a93b'],
  'office-chair': ['#5b8def', '#c7e5f7', '#2d3a5c'],
  language: ['#5b8def', '#9bc1ff', '#e46a6a'],
  puzzle: ['#ffffff', '#f2994a', '#e46a6a'],
  // ---- 财富 ----
  coins: ['#f8d648', '#f2a93b', '#e67e22'],
  'piggy-bank': ['#f6b1cf', '#fbbf24', '#e46a6a'],
  wallet: ['#c98a5a', '#f8d648', '#e46a6a'],
  'credit-card': ['#5b8def', '#c7e5f7', '#fbbf24'],
  banknote: ['#6fcf97', '#a7d97a', '#f8d648'],
  'chart-up': ['#6fcf97', '#a7d97a', '#5b8def'],
  gem: ['#60a5fa', '#c7e5f7', '#bb6bd9'],
  'shopping-cart': ['#60a5fa', '#c7e5f7', '#f2c94c'],
  // ---- 健康 ----
  'heart-pulse': ['#e46a6a', '#f590a4', '#ffffff'],
  stethoscope: ['#5b8def', '#9bc1ff', '#2d3a5c'],
  pill: ['#e46a6a', '#ffffff', '#60a5fa'],
  syringe: ['#60a5fa', '#c7e5f7', '#e46a6a'],
  bandage: ['#f5deb3', '#e8b88a', '#6fcf97'],
  'first-aid': ['#e46a6a', '#ffffff', '#f8d648'],
  brain: ['#f6b1cf', '#bb6bd9', '#60a5fa'],
  dna: ['#60a5fa', '#6fcf97', '#bb6bd9'],
  thermometer: ['#e46a6a', '#ffffff', '#fbbf24'],
  tooth: ['#ffffff', '#c7e5f7', '#60a5fa'],
  baby: ['#f6b1cf', '#fde68a', '#60a5fa'],
  'baby-bottle': ['#ffffff', '#fde68a', '#f6b1cf'],
  'baby-carriage': ['#f6b1cf', '#fde68a', '#60a5fa'],
  dog: ['#e8b88a', '#c98a5a', '#f6b1cf'],
  cat: ['#e8b88a', '#c98a5a', '#f6b1cf'],
  'paw-print': ['#c98a5a', '#e8b88a', '#f5deb3'],
  'smile-plus': ['#f8d648', '#fbbf24', '#e46a6a'],
  // ---- 运动 ----
  football: ['#ffffff', '#2d3a5c', '#e46a6a'],
  basketball: ['#f2994a', '#e67e22', '#ffffff'],
  volleyball: ['#60a5fa', '#f8d648', '#ffffff'],
  pingpong: ['#e46a6a', '#ffffff', '#60a5fa'],
  badminton: ['#ffffff', '#60a5fa', '#e46a6a'],
  dumbbell: ['#4a5b7a', '#5b8def', '#fbbf24'],
  'dumbbell-alt': ['#4a5b7a', '#5b8def', '#fbbf24'],
  run: ['#60a5fa', '#f2994a', '#6fcf97'],
  swim: ['#60a5fa', '#f2994a', '#6fcf97'],
  yoga: ['#60a5fa', '#f2994a', '#6fcf97'],
  // ---- 娱乐 ----
  music: ['#bb6bd9', '#f6b1cf', '#f8d648'],
  'music-note': ['#bb6bd9', '#f6b1cf', '#f8d648'],
  guitar: ['#c98a5a', '#f5deb3', '#f8d648'],
  headphones: ['#2d3a5c', '#bb6bd9', '#60a5fa'],
  mic: ['#2d3a5c', '#bb6bd9', '#60a5fa'],
  film: ['#2d3a5c', '#ffffff', '#e46a6a'],
  'movie-clapper': ['#2d3a5c', '#ffffff', '#e46a6a'],
  tv: ['#4a5b7a', '#6fb3e0', '#6fcf97'],
  gamepad: ['#5b8def', '#60a5fa', '#e46a6a'],
  dice: ['#ffffff', '#f2994a', '#e46a6a'],
  chess: ['#ffffff', '#f2994a', '#e46a6a'],
  popcorn: ['#f8d648', '#ffffff', '#e46a6a'],
  // ---- 自然 ----
  sun: ['#f8d648', '#fbbf24', '#f2a93b'],
  sunrise: ['#f8d648', '#fbbf24', '#f2a93b'],
  'moon-star': ['#f8d648', '#fde68a', '#bb6bd9'],
  snowflake: ['#60a5fa', '#c7e5f7', '#ffffff'],
  leaf: ['#6fcf97', '#a7d97a', '#f2c94c'],
  sprout: ['#6fcf97', '#a7d97a', '#f2c94c'],
  zodiac: ['#bb6bd9', '#f8d648', '#60a5fa'],
  'volume-1': ['#5b8def', '#9bc1ff', '#f8d648'],
  calendar: ['#ffffff', '#e46a6a', '#5b8def'],
  tag: ['#f2994a', '#f7c59f', '#5b8def'],
  scissors: ['#c9d3e0', '#e46a6a', '#5b8def']
}

/** 取某个图标第 fillIdx 个填充部件的颜色：优先覆盖表，否则用 palette 的 a/b/c 循环 */
export function partColor(key, fillIdx, palette) {
  const ov = COLOR_PART_OVERRIDES[key]
  if (Array.isArray(ov) && fillIdx < ov.length) return ov[fillIdx]
  const seq = [palette.a, palette.b, palette.c]
  return seq[fillIdx % seq.length]
}

/** 图标 key → 彩色配色（a 主色 / b 辅色 / c 点缀 / s 描边）。未登记的按 key 哈希取一组默认配色 */
const COLOR_PRESETS = {
  default: [
    ['#f2994a', '#f8c471', '#e74c3c', '#5d4037'],
    ['#56ccf2', '#9b51e0', '#f2c94c', '#2d3a5c'],
    ['#6fcf97', '#219653', '#f2c94c', '#1b4332'],
    ['#eb5757', '#f2994a', '#f2c94c', '#6a1b1b'],
    ['#bb6bd9', '#e8a0e8', '#f2c94c', '#4a2a6a'],
    ['#5b8def', '#9bc1ff', '#f2c94c', '#1e3a8a'],
    ['#e879a6', '#f4a7c3', '#f2c94c', '#6b2a4a'],
    ['#f2c94c', '#f8e71c', '#e67e22', '#6b4e00'],
    ['#27ae60', '#6fcf97', '#a9e34b', '#14532d'],
    ['#00b8a9', '#55efc4', '#f2c94c', '#004d40']
  ]
}

/** 按图标 key 选配色：有专门配置用配置，否则按名称哈希均匀分配 */
export function colorPalette(key) {
  const K = COLOR_PRESETS
  switch (key) {
    case 'cake': case 'cake-birthday': return ['#f4a7c3', '#fff3b0', '#e8963c', '#7a3e3e']
    case 'gift': case 'gift-card': return ['#e74c3c', '#f8e71c', '#f2994a', '#6a1b1b']
    case 'balloon': return ['#e879a6', '#56ccf2', '#f2c94c', '#6b2a4a']
    case 'party-popper': case 'confetti': case 'firework': return ['#f2994a', '#bb6bd9', '#56ccf2', '#4a2a6a']
    case 'champagne': case 'wine': return ['#f2c94c', '#f8e71c', '#6fcf97', '#6b4e00']
    case 'beer': return ['#f8e71c', '#f2c94c', '#fff8e1', '#6b4e00']
    case 'heart': case 'heart-pulse': case 'hand-heart': return ['#eb5757', '#f2994a', '#ff9aa2', '#6a1b1b']
    case 'star': case 'sparkles': return ['#f2c94c', '#f8e71c', '#fff3b0', '#6b4e00']
    case 'sun': case 'sunrise': case 'lightbulb-on': case 'bulb': return ['#f2c94c', '#f8e71c', '#f2994a', '#6b4e00']
    case 'moon-star': return ['#f2c94c', '#fde68a', '#9b51e0', '#4a2a6a']
    case 'snowflake': return ['#56ccf2', '#9bc1ff', '#ffffff', '#1e3a8a']
    case 'leaf': case 'sprout': return ['#6fcf97', '#219653', '#f2c94c', '#14532d']
    case 'trophy': case 'trophy-star': case 'medal': case 'crown': return ['#f2c94c', '#f8e71c', '#e67e22', '#6b4e00']
    case 'ring': case 'rings-wedding': case 'gem': return ['#f2c94c', '#9b51e0', '#ffffff', '#6b4e00']
    case 'wedding-arch': case 'bouquet': case 'ribbon': return ['#e879a6', '#f4a7c3', '#6fcf97', '#6b2a4a']
    case 'plane': case 'rocket': return ['#56ccf2', '#9bc1ff', '#eb5757', '#1e3a8a']
    case 'train': case 'bus': return ['#f2994a', '#f8c471', '#56ccf2', '#6b3a1e']
    case 'car': case 'bike': return ['#5b8def', '#9bc1ff', '#2d3a5c', '#1e3a8a']
    case 'ship': case 'anchor': return ['#3d7ea6', '#9bc1ff', '#eb5757', '#1e3a5a']
    case 'hotel-bed': case 'armchair': case 'office-chair': return ['#a0785a', '#d4a373', '#f4a7c3', '#4a2a1a']
    case 'mountain': case 'tent': case 'palm-tree': return ['#6fcf97', '#219653', '#56ccf2', '#14532d']
    case 'home': case 'building': case 'factory': case 'school': return ['#e8963c', '#f8c471', '#56ccf2', '#6b3a1e']
    case 'briefcase': case 'briefcaseBusiness': return ['#a0785a', '#d4a373', '#f2c94c', '#4a2a1a']
    case 'book': case 'books': case 'exam-paper': case 'clipboard-check': case 'certificate': return ['#5b8def', '#9bc1ff', '#eb5757', '#1e3a8a']
    case 'graduation-cap': return ['#2d3a5c', '#f2c94c', '#5b8def', '#111827']
    case 'flask': case 'dna': case 'brain': return ['#56ccf2', '#bb6bd9', '#6fcf97', '#1e3a8a']
    case 'palette': return ['#f4a7c3', '#f2c94c', '#56ccf2', '#4a2a6a']
    case 'shield-check': return ['#5b8def', '#9bc1ff', '#6fcf97', '#1e3a8a']
    case 'edit': case 'pencil-ruler': return ['#f2994a', '#f2c94c', '#5b8def', '#6b3a1e']
    case 'clock': case 'alarm-clock': case 'watch': case 'hourglass': return ['#56ccf2', '#9bc1ff', '#eb5757', '#1e3a8a']
    case 'target': return ['#eb5757', '#ffffff', '#f2c94c', '#6a1b1b']
    case 'laptop': case 'tv': case 'code': case 'presentation': case 'calculator': return ['#2d3a5c', '#56ccf2', '#6fcf97', '#111827']
    case 'coins': case 'piggy-bank': case 'wallet': case 'banknote': case 'credit-card': case 'chart-up': return ['#f2c94c', '#6fcf97', '#5b8def', '#6b4e00']
    case 'pill': case 'syringe': case 'bandage': case 'first-aid': case 'thermometer': return ['#eb5757', '#ffffff', '#56ccf2', '#6a1b1b']
    case 'stethoscope': return ['#5b8def', '#9bc1ff', '#2d3a5c', '#1e3a8a']
    case 'tooth': return ['#ffffff', '#56ccf2', '#f2c94c', '#3a5a7a']
    case 'baby': case 'baby-bottle': case 'baby-carriage': return ['#f4a7c3', '#fde68a', '#56ccf2', '#6b2a4a']
    case 'dog': case 'cat': case 'paw-print': return ['#d4a373', '#a0785a', '#f4a7c3', '#4a2a1a']
    case 'smile-plus': return ['#f2c94c', '#f8e71c', '#eb5757', '#6b4e00']
    case 'football': return ['#ffffff', '#2d3a5c', '#eb5757', '#111827']
    case 'basketball': return ['#f2994a', '#e67e22', '#ffffff', '#6b3a1e']
    case 'volleyball': case 'pingpong': case 'badminton': return ['#56ccf2', '#f2c94c', '#ffffff', '#1e3a8a']
    case 'dumbbell': case 'dumbbell-alt': return ['#2d3a5c', '#5b8def', '#f2c94c', '#111827']
    case 'run': case 'swim': case 'yoga': return ['#56ccf2', '#f2994a', '#6fcf97', '#1e3a8a']
    case 'music': case 'music-note': return ['#bb6bd9', '#f4a7c3', '#f2c94c', '#4a2a6a']
    case 'guitar': return ['#a0785a', '#d4a373', '#f2c94c', '#4a2a1a']
    case 'headphones': case 'mic': return ['#2d3a5c', '#bb6bd9', '#56ccf2', '#111827']
    case 'film': case 'movie-clapper': return ['#2d3a5c', '#ffffff', '#eb5757', '#111827']
    case 'gamepad': return ['#5b8def', '#56ccf2', '#eb5757', '#1e3a8a']
    case 'dice': case 'chess': case 'puzzle': return ['#ffffff', '#f2994a', '#eb5757', '#3a5a7a']
    case 'popcorn': return ['#f2c94c', '#ffffff', '#eb5757', '#6b4e00']
    case 'camera': case 'image': return ['#2d3a5c', '#56ccf2', '#f2c94c', '#111827']
    case 'coffee': case 'dish': case 'utensils': return ['#a0785a', '#ffffff', '#f2994a', '#4a2a1a']
    case 'key': return ['#f2c94c', '#f8e71c', '#e67e22', '#6b4e00']
    case 'bell-ring': return ['#f2c94c', '#f8e71c', '#eb5757', '#6b4e00']
    case 'shopping-bag': case 'shopping-cart': return ['#f2994a', '#f8c471', '#e879a6', '#6b3a1e']
    case 'shirt': return ['#56ccf2', '#9bc1ff', '#ffffff', '#1e3a8a']
    case 'chinese-lantern': case 'red-envelope': case 'chinese-knot': return ['#eb5757', '#f2c94c', '#f8e71c', '#6a1b1b']
    case 'moon-cake': case 'zongzi': return ['#d4a373', '#a0785a', '#f2c94c', '#4a2a1a']
    case 'flag': return ['#eb5757', '#f2c94c', '#ffffff', '#6a1b1b']
    case 'globe': case 'earth-asia': return ['#56ccf2', '#6fcf97', '#f2c94c', '#1e3a8a']
    case 'umbrella': return ['#e879a6', '#f4a7c3', '#56ccf2', '#6b2a4a']
    case 'suitcase': return ['#a0785a', '#d4a373', '#f2c94c', '#4a2a1a']
    case 'ticket': return ['#f2c94c', '#f8e71c', '#eb5757', '#6b4e00']
    case 'language': return ['#5b8def', '#9bc1ff', '#eb5757', '#1e3a8a']
    case 'calendar': return ['#ffffff', '#eb5757', '#2d3a5c', '#3a5a7a']
    case 'tag': case 'scissors': return ['#f2994a', '#f8c471', '#5b8def', '#6b3a1e']
    case 'zodiac': return ['#bb6bd9', '#f2c94c', '#56ccf2', '#4a2a6a']
    case 'volume-1': return ['#5b8def', '#9bc1ff', '#f2c94c', '#1e3a8a']
    case 'sun-moon': return ['#f2c94c', '#9b51e0', '#ffffff', '#4a2a6a']
    case 'info': return ['#56ccf2', '#9bc1ff', '#ffffff', '#1e3a8a']
    default: {
      let h = 0
      for (const ch of String(key || '')) h = (h * 31 + ch.charCodeAt(0)) >>> 0
      return K.default[h % K.default.length]
    }
  }
}
