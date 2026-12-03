// ===== Adventurer artwork =====
// The same pixel maps as the web version. There, they were painted on a
// <canvas>; here, adventurerPixels() works out the final colour of every
// pixel, and components/Pixel.js draws them as little squares.
// Each piece of gear comes in the 7 sword materials:
//   sword = this week's level; shield = STR, helmet = MIND, armour = CON (this month).

// Light, mid and dark shade of each material (same names as SWORDS)
const MATERIALS = {
  Wooden:   ['#e3a868', '#ab6c3b', '#6b3d1f'],
  Stone:    ['#c2c3c7', '#8b8d94', '#5a5c63'],
  Copper:   ['#f6ad7b', '#d0703a', '#8a4220'],
  Iron:     ['#e4e8ef', '#a7aeba', '#6c7380'],
  Silver:   ['#ffffff', '#d6dde8', '#9aa6b8'],
  Golden:   ['#fff27a', '#ffcc1a', '#c08a00'],
  Obsidian: ['#8a63e8', '#3b2a6b', '#1a1230'],
};

// Colours that don't depend on the gear: skin, hair, clothes, plume, ground shadow
const ART_COLOURS = {
  s: '#f4c08f', S: '#d99b6a', e: '#1a1c2c', h: '#7a3b1d', m: '#b0574a',
  c: '#008751', C: '#005c35', p: '#5f574f', b: '#3b2a20', x: '#ff004d',
  G: '#5c3a1e', z: '#141c3a',
};
const ART_OUTLINE = '#1a1c2c';

// Pixel maps. "." or space = see-through. 1/2/3 = the gear's light/mid/dark
// shade; other letters are ART_COLOURS. Outlines are added automatically.
const ART_BODY = [
  '',
  '',
  '',
  '',
  '           hhhhhh',
  '          hhhhhhhh',
  '          hhhhhhhhh',
  '          hhssssss',
  '          hsssesse',
  '          hSssssss',
  '           SSssmss',
  '            SSSSS',
  '          cccccsscccc',
  '       ssccccccccccc',
  '      sssccccccccccc',
  '      ss ccccccccccc',
  '          cccccccccc',
  '          cccccccccc',
  '          cccccccccc',
  '          CCCCCCCCCC',
  '          pppppppppp',
  '         ppppp  ppppp',
  '        ppppp    ppppp',
  '       ppppp      ppppp',
  '       pppp        pppp',
  '      bbbbb        bbbbb',
  '     bbbbbb        bbbbbb',
  '',
  '    zzzzzzzzzzzzzzzzzzzzzzz',
];
const ART_ARMOUR = [
  '', '', '', '', '', '', '', '', '', '', '', '',
  '        1122222222211',
  '       112222222222211',
  '         12222222223',
  '         12222222223',
  '          1222222223',
  '          1222222223',
  '          2222222223',
  '          3333333333',
  '          2223  3222',
];
const ART_HELMET = [
  '              xxx',
  '             xx',
  '            1112',
  '          11122222',
  '         1122222222',
  '         2222222223',
  '         33333333333',
  '         33',
  '         33',
  '         33',
  '          3',
];
const ART_SHIELD = [
  '', '', '', '', '', '', '', '', '', '', '', '', '',
  '    1112',
  '   112222',
  '  11222222',
  '  122xx223',
  '  12xxxx23',
  '  12xxxx23',
  '  122xx223',
  '  12222223',
  '   222223',
  '    2333',
];

// Turn a pixel map into a list of [column, row, character]
function artCells(map) {
  const cells = [];
  map.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch !== '.' && ch !== ' ') cells.push([x, y, ch]);
  }));
  return cells;
}

// The raised arm and the sword are diagonal, so their cells are built in a
// loop instead. Rows can be negative (above the head): there's room up there.
const ART_ARM = [];
for (let i = 0; i <= 6; i++) {
  const colour = i < 2 ? 'c' : 's'; // sleeve first, then bare arm
  ART_ARM.push([19 + i, 13 - i, colour], [20 + i, 13 - i, colour], [20 + i, 12 - i, colour]);
}
const ART_FIST = [[26, 5, 's'], [27, 5, 's'], [26, 6, 'S'], [27, 6, 'S']];
const ART_SWORD = [[28, 4, 'G']];                                          // grip
ART_SWORD.push([27, 1, '3'], [28, 2, '2'], [29, 3, '2'], [30, 4, '2'], [31, 5, '3']); // cross-guard
for (let i = 0; i <= 6; i++) {                                             // blade
  ART_SWORD.push([30 + i, 2 - i, '1'], [31 + i, 2 - i, i === 6 ? '3' : '2']);
}
ART_SWORD.push([37, -5, '1']);                                             // tip

// Drawing size in art pixels, and where the maps' column 0 / row 0 sit on it
export const ART_WIDTH = 40;
export const ART_HEIGHT = 37;
const ART_OFFSET_X = 1;
const ART_OFFSET_Y = 7;

// Paint one piece into the pixel map: first a dark outline around it, then
// its colours. Later pieces paint over earlier ones, like on a canvas.
function paintArt(pixels, cells, shades) {
  const filled = new Set(cells.map(([x, y]) => `${x},${y}`));
  const dot = (x, y, colour) => pixels.set(`${x + ART_OFFSET_X},${y + ART_OFFSET_Y}`, colour);
  // Outline: every empty neighbour of a coloured cell (the ground shadow has none)
  for (const [x, y, ch] of cells) {
    if (ch === 'z') continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (!filled.has(`${x + dx},${y + dy}`)) dot(x + dx, y + dy, ART_OUTLINE);
    }
  }
  for (const [x, y, ch] of cells) {
    dot(x, y, '123'.includes(ch) ? shades[Number(ch) - 1] : ART_COLOURS[ch]);
  }
}

const BODY_CELLS = artCells(ART_BODY);
const ARMOUR_CELLS = artCells(ART_ARMOUR);
const HELMET_CELLS = artCells(ART_HELMET);
const SHIELD_CELLS = artCells(ART_SHIELD);

// The adventurer wearing the given gear, as a list of coloured runs:
// [{ x, y, w, colour }], where w is how many pixels in a row share the colour.
// (Joining neighbours into runs means far fewer squares to draw.)
const cache = new Map();

export function adventurerPixels(gear) {
  const key = `${gear.sword}|${gear.shield}|${gear.helmet}|${gear.armour}`;
  if (cache.has(key)) return cache.get(key);

  const pixels = new Map(); // "x,y" -> colour; later pieces overwrite earlier ones
  paintArt(pixels, BODY_CELLS);
  paintArt(pixels, ART_ARM);                         // behind the armour's shoulder
  paintArt(pixels, ARMOUR_CELLS, MATERIALS[gear.armour]);
  paintArt(pixels, HELMET_CELLS, MATERIALS[gear.helmet]);
  paintArt(pixels, SHIELD_CELLS, MATERIALS[gear.shield]);
  paintArt(pixels, ART_SWORD, MATERIALS[gear.sword]);
  paintArt(pixels, ART_FIST);                        // the fist wraps around the grip

  const runs = [];
  for (let y = 0; y < ART_HEIGHT; y++) {
    let x = 0;
    while (x < ART_WIDTH) {
      const colour = pixels.get(`${x},${y}`);
      if (!colour) { x++; continue; }
      let w = 1;
      while (x + w < ART_WIDTH && pixels.get(`${x + w},${y}`) === colour) w++;
      runs.push({ x, y, w, colour });
      x += w;
    }
  }
  cache.set(key, runs);
  return runs;
}
