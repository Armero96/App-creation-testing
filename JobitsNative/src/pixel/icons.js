// All the small pixel icons, as little text pictures: every "X" is one pixel.
// (Same pictures as the web version.) PixelIcon in components/Pixel.js turns
// them into drawings. A few icons use other letters for a second colour.

// Category icons
export const CATEGORY_ICONS = {
  strength: [   // a flexed arm: fist up top, bicep bulge on the right
    '..XX....',
    '.XXX....',
    '.XX.....',
    '.XX..XX.',
    '.XXXXXXX',
    '.XXXXXXX',
    '..XXXXX.',
    '........',
  ],
  mind: [       // a brain seen from the side (10 wide)
    '..XXXXXX..',
    '.X.XX.X.X.',
    'XX..X.XX.X',
    'X.XX.X..XX',
    'XXX..XXX.X',
    '.XXXX.XXXX',
    '....XX.XX.',
    '.....X....',
  ],
  constitution: [ // a heart
    '.XX..XX.',
    'XXXXXXXX',
    'XXXXXXXX',
    'XXXXXXXX',
    '.XXXXXX.',
    '..XXXX..',
    '...XX...',
    '........',
  ],
};

// The icons a note can have
export const NOTE_ICONS = {
  cart: [
    'XX......',
    '.X......',
    '.XXXXXXX',
    '.X.X.X.X',
    '.XXXXXXX',
    '.X......',
    '.XXXXXX.',
    '..X...X.',
  ],
  book: [
    'XXXXXX..',
    'X....XX.',
    'X.XX.XX.',
    'X....XX.',
    'X.XX.XX.',
    'X....XX.',
    'XXXXXXX.',
    '.XXXXXX.',
  ],
  star: [
    '...XX...',
    '...XX...',
    'XXXXXXXX',
    '.XXXXXX.',
    '..XXXX..',
    '.XXXXXX.',
    '.XX..XX.',
    'X......X',
  ],
  bulb: [
    '..XXXX..',
    '.XXXXXX.',
    'XXXXXXXX',
    'XXXXXXXX',
    '.XXXXXX.',
    '..X..X..',
    '..XXXX..',
    '...XX...',
  ],
  house: [
    '...XX...',
    '..XXXX..',
    '.XXXXXX.',
    'XXXXXXXX',
    '.XXXXXX.',
    '.XX..XX.',
    '.XX..XX.',
    '.XX..XX.',
  ],
  gift: [
    '..X..X..',
    '...XX...',
    'XXXXXXXX',
    'XXX..XXX',
    '.XX..XX.',
    '.XX..XX.',
    '.XX..XX.',
    '.XXXXXX.',
  ],
  music: [
    '..XXXXXX',
    '..X....X',
    '..X....X',
    '..X....X',
    '.XX...XX',
    'XXX..XXX',
    'XXX..XXX',
    '.X....X.',
  ],
  pin: [
    '..XXXX..',
    '..XXXX..',
    '..XXXX..',
    '.XXXXXX.',
    'XXXXXXXX',
    '...XX...',
    '...XX...',
    '...X....',
  ],
};

// Bottom bar icons
export const TAB_ICONS = {
  notes: [      // a page with lines of text
    'XXXXXX..',
    'X....XX.',
    'X.XX..X.',
    'X.....X.',
    'X.XXX.X.',
    'X.....X.',
    'X.XX..X.',
    'XXXXXXX.',
  ],
  today: [      // a sword
    '.......X',
    '......X.',
    '.....X..',
    '..X.X...',
    '...X....',
    '..X.X...',
    '.X......',
    'X.......',
  ],
  quests: [     // a list
    '........',
    'X.XXXXXX',
    '........',
    '........',
    'X.XXXXXX',
    '........',
    '........',
    'X.XXXXXX',
  ],
  rewards: [    // a treasure chest
    '........',
    '.XXXXXX.',
    'X......X',
    'XXXXXXXX',
    'X..XX..X',
    'X......X',
    'XXXXXXXX',
    '........',
  ],
};

// The small calendar icon next to today's date
export const CALENDAR_ICON = [
  '.X....X.',
  'XXXXXXXX',
  'XXXXXXXX',
  'X......X',
  'X.X.X.XX',
  'X......X',
  'X.X.X..X',
  'XXXXXXXX',
];

// A check mark for ticked checklist items and checkboxes
export const CHECK_ICON = [
  '........',
  '.......X',
  '......XX',
  'X....XX.',
  'XX..XX..',
  '.XXXX...',
  '..XX....',
  '........',
];

// Crossed swords, shown in the box of a ticked quest.
// B = blade (off-white), H = hilt (yellow)
export const CROSSED_SWORDS = [
  'B......B',
  '.B....B.',
  '..B..B..',
  '..HBBH..',
  '...HH...',
  '..HHHH..',
  '.H....H.',
  'H......H',
];

// The ⋮ menu button: three dots, one above the other
export const MENU_DOTS = ['XX', 'XX', '..', 'XX', 'XX', '..', 'XX', 'XX'];
