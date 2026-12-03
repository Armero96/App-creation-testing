// Drawing pixel art with react-native-svg: every pixel is a tiny square.
// "crispEdges" keeps the squares sharp instead of blurring their edges.
import { memo } from 'react';
import Svg, { Rect } from 'react-native-svg';
import { adventurerPixels, ART_HEIGHT, ART_WIDTH } from '../pixel/art';
import { colors } from '../theme';

// A small icon from a text picture (see pixel/icons.js).
// size = height on screen; the width follows the picture's shape.
// palette: which colour each letter gets (by default "X" = color).
export function PixelIcon({ rows, size = 16, color = colors.text, palette }) {
  const width = rows[0].length;
  const height = rows.length;
  const colourOf = palette || { X: color };
  const rects = [];
  rows.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      if (colourOf[ch]) {
        rects.push(<Rect key={`${x},${y}`} x={x} y={y} width={1} height={1} fill={colourOf[ch]} />);
      }
    });
  });
  return (
    <Svg width={(size * width) / height} height={size} viewBox={`0 0 ${width} ${height}`} shapeRendering="crispEdges">
      {rects}
    </Svg>
  );
}

// The adventurer wearing its gear. scale = screen size of one art pixel.
// memo: only redrawn when the gear or size changes.
export const AdventurerArt = memo(function AdventurerArt({ gear, scale = 4 }) {
  const runs = adventurerPixels(gear);
  return (
    <Svg
      width={ART_WIDTH * scale}
      height={ART_HEIGHT * scale}
      viewBox={`0 0 ${ART_WIDTH} ${ART_HEIGHT}`}
      shapeRendering="crispEdges"
    >
      {runs.map((r) => (
        <Rect key={`${r.x},${r.y}`} x={r.x} y={r.y} width={r.w} height={1} fill={r.colour} />
      ))}
    </Svg>
  );
});
