import Svg, { Path } from 'react-native-svg';
import { colors } from '../theme';

/**
 * Every icon in the app. Each one is a line drawing: an SVG path on a 24 × 24 grid.
 * (In a path, "M" moves the pen, "l" / "h" / "v" draw lines, "a" / "c" draw curves, "z" closes the shape.)
 * The PDF report draws the same paths (pdf/PdfParts.tsx), so the list is exported.
 */
export const PATHS = {
  arrowRight: 'M5 12h14M13 6l6 6-6 6',
  arrowLeft: 'M19 12H5M11 6l-6 6 6 6',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  close: 'M6.5 6.5l11 11M17.5 6.5l-11 11',
  alert: 'M12 5.5v8M12 18v.5',
  plus: 'M12 5v14M5 12h14',
  minus: 'M6 12h12',
  chevronDown: 'M6 9.5l6 6 6-6',
  chevronUp: 'M6 14.5l6-6 6 6',
  heart: 'M12 20.5s-7.5-4.6-7.5-10.3A4.2 4.2 0 0 1 12 7.5a4.2 4.2 0 0 1 7.5 2.7c0 5.7-7.5 10.3-7.5 10.3z',
  photo: 'M4 5h16v14H4zM4 16l4.5-4.5 4 4 3-3L20 17M9 9v.01',
  photos: 'M8.5 4h11v13h-11zM5 8v12h10.5',
  camera: 'M4 8h3.5L9 5.5h6L16.5 8H20v11H4zM12 16.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  shield: 'M12 3l7.5 3v5.5c0 4.6-3.1 8-7.5 9.5-4.4-1.5-7.5-4.9-7.5-9.5V6zM9 12l2.2 2.2 4-4.2',
  sparkle: 'M11 4l1.8 5.2L18 11l-5.2 1.8L11 18l-1.8-5.2L4 11l5.2-1.8zM18.5 15.5v4M16.5 17.5h4',
  trendUp: 'M4 16.5l5-5 3.5 3.5L20 7.5M14.5 7.5H20V13',
  lock: 'M7.5 11V8.5a4.5 4.5 0 0 1 9 0V11M5.5 11h13v9h-13z',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7.5V12l3 2',
  download: 'M12 4.5v10.5M7.5 11l4.5 4.5 4.5-4.5M5 19.5h14',
  bulb: 'M9.5 18h5M10.5 21h3M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3z',
} as const;

export type IconName = keyof typeof PATHS;

type Props = {
  name: IconName;
  size?: number;
  color?: string;
  filled?: boolean; // fill the shape instead of only drawing its outline (used for the heart)
};

/** One icon. It is only decoration: the text next to it always says the same thing in words. */
export function Icon({ name, size = 20, color = colors.ink, filled = false }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d={PATHS[name]}
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill={filled ? color : 'none'}
      />
    </Svg>
  );
}
