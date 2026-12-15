// scenes.js — the three Twin Harbor levels: palette, clock, and the ten
// planted differences each. Coordinates live in panel space (596 x 552);
// paint-harbor.js draws the same scene with a set of difference ids switched
// on for the right-hand panel, so a difference is data, never a second copy
// of the artwork.

export const PANEL_W = 596;
export const PANEL_H = 552;

// Every difference the painter knows how to plant. `label` is the toast the
// player earns on a find, so a find always explains itself.
export const DIFFERENCES = {
  sun:            { x: 502, y: 74,  r: 40, label: 'the sun swapped its golden glow for rose' },
  cloud:          { x: 178, y: 62,  r: 38, label: 'a cloud grew an extra puff' },
  gull:           { x: 302, y: 92,  r: 30, label: 'one gull flew away' },
  bunting:        { x: 368, y: 150, r: 34, label: 'a bunting flag changed colour' },
  flagTop:        { x: 64,  y: 44,  r: 26, label: 'the lighthouse pennant turned teal' },
  lampRoom:       { x: 64,  y: 96,  r: 28, label: 'the beacon lamp went dark' },
  lighthouseBand: { x: 64,  y: 196, r: 34, label: 'a lighthouse band changed colour' },
  chimneySmoke:   { x: 484, y: 196, r: 32, label: 'the chimney stopped smoking' },
  clock:          { x: 338, y: 240, r: 28, label: 'the clock tower tells a different time' },
  windowLit:      { x: 206, y: 288, r: 26, label: 'a lit window went dark' },
  windowRound:    { x: 522, y: 272, r: 26, label: 'the round window lost its cross frame' },
  sign:           { x: 436, y: 302, r: 36, label: 'the FISH sign now reads FINS' },
  awning:         { x: 268, y: 326, r: 34, label: 'the awning stripes changed colour' },
  door:           { x: 150, y: 320, r: 28, label: 'the blue door turned green' },
  sailStripe:     { x: 252, y: 384, r: 40, label: 'the big sail lost its red stripe' },
  boatFlag:       { x: 420, y: 338, r: 28, label: 'the little boat lost its pennant' },
  buoy:           { x: 522, y: 448, r: 30, label: 'the buoy turned from red to teal' },
  gullPost:       { x: 96,  y: 452, r: 28, label: 'the gull left its mooring post' },
  anchor:         { x: 182, y: 470, r: 30, label: 'the anchor on the dock vanished' },
  crate:          { x: 122, y: 508, r: 36, label: 'a fish crate went missing' },
  barrel:         { x: 306, y: 514, r: 32, label: 'a barrel changed colour' },
  ropeCoil:       { x: 392, y: 528, r: 30, label: 'the rope coil unraveled away' },
  cat:            { x: 458, y: 522, r: 30, label: 'the dock cat slipped away' },
  lantern:        { x: 548, y: 476, r: 30, label: 'the dock lantern went out' },
};

export const LEVELS = [
  {
    name: 'Level 1 · Dawn Harbor',
    tagline: 'Ten quiet changes in the morning light.',
    seconds: 180,
    hints: 3,
    palette: {
      skyTop: '#7ec8e3', skyMid: '#f7d9a0', skyLow: '#ffb37a',
      sun: '#ffd94d', sunAlt: '#ff8fa3', hill: '#5d8a7a', hillFar: '#8fb8a4',
      waterTop: '#3d9db8', waterLow: '#1f6f8b', dock: '#8a5a36', dockDark: '#6e4527',
      night: false,
    },
    diffs: ['sun', 'gull', 'lighthouseBand', 'clock', 'windowLit',
            'sailStripe', 'buoy', 'crate', 'lantern', 'cat'],
  },
  {
    name: 'Level 2 · Regatta Noon',
    tagline: 'Flags everywhere — and ten of them lying.',
    seconds: 150,
    hints: 3,
    palette: {
      skyTop: '#4db2e8', skyMid: '#a8dcf5', skyLow: '#e8f6fd',
      sun: '#fff3b0', sunAlt: '#ffb703', hill: '#4e9a6f', hillFar: '#7fc08f',
      waterTop: '#2fa8c9', waterLow: '#14708f', dock: '#96683e', dockDark: '#78522f',
      night: false,
    },
    diffs: ['cloud', 'flagTop', 'bunting', 'chimneySmoke', 'sign',
            'awning', 'door', 'boatFlag', 'gullPost', 'barrel'],
  },
  {
    name: 'Level 3 · Lantern Night',
    tagline: 'The harbor glows. Something in the glow is wrong.',
    seconds: 120,
    hints: 2,
    palette: {
      skyTop: '#101d42', skyMid: '#23386b', skyLow: '#4a4a7a',
      sun: '#f4f1de', sunAlt: '#ffd166', hill: '#1d3350', hillFar: '#2c4a6b',
      waterTop: '#1c4a6b', waterLow: '#0f2f4a', dock: '#5d3d24', dockDark: '#46301c',
      night: true,
    },
    diffs: ['sun', 'gull', 'lampRoom', 'clock', 'windowRound',
            'sign', 'sailStripe', 'anchor', 'ropeCoil', 'lantern'],
  },
];
