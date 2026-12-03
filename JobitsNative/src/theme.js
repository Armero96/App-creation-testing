// Colours, font and sizes, defined once and reused everywhere.
// Same bright 8-bit palette as the web version of Jobits (style.css).

export const colors = {
  bg: '#1d2b53',      // dark navy background
  panel: '#29366f',   // slightly lighter boxes
  text: '#fff1e8',    // off-white text
  accent: '#ffec27',  // yellow
  green: '#00e436',   // progress bar, ticked quests
  pink: '#ff77a8',    // + buttons, warnings
  muted: '#8b9bb4',   // inactive / placeholder text
  red: '#ff004d',     // Strength category
  blue: '#29adff',    // Mind category
  overlay: 'rgba(0, 0, 0, 0.7)', // dark see-through layer behind popups
};

// The colour of each category (used by chips, filters, stats)
export const categoryColors = {
  strength: colors.red,
  mind: colors.blue,
  constitution: colors.green,
};

// The pixel font, loaded in App.js from assets/fonts
export const FONT = 'PressStart2P';

// Thick square borders are a big part of the pixel look
export const BORDER = 4;
