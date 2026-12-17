import type { SVGProps } from 'react';

/** One stroke weight and one grid for the whole product: 16px viewBox, drawn with currentColor. */
export type IconName =
  | 'copy'
  | 'check'
  | 'more'
  | 'chevron-down'
  | 'close'
  | 'terminal'
  | 'download'
  | 'edit'
  | 'trash'
  | 'refresh'
  | 'plus'
  | 'external-link'
  | 'eye'
  | 'log-out';

const PATHS: Record<IconName, { d: string[]; rects?: { x: number; y: number; w: number; h: number; rx: number }[] }> = {
  copy: {
    rects: [{ x: 5.5, y: 5.5, w: 8, h: 8, rx: 1.5 }],
    d: ['M3.5 10.5V3.5a1 1 0 0 1 1-1h7'],
  },
  check: { d: ['M3 8.5 6.5 12 13 4.5'] },
  // Three dots drawn as zero-length round-capped strokes.
  more: { d: ['M3 8h.01', 'M8 8h.01', 'M13 8h.01'] },
  'chevron-down': { d: ['M4 6.5 8 10l4-3.5'] },
  close: { d: ['M4 4l8 8', 'M12 4l-8 8'] },
  terminal: {
    rects: [{ x: 2, y: 3, w: 12, h: 10, rx: 1.5 }],
    d: ['M4.5 6.5 6.5 8 4.5 9.5', 'M8 10h3.5'],
  },
  download: { d: ['M8 2.5v8', 'M4.5 7.5 8 11l3.5-3.5', 'M2.5 13.5h11'] },
  edit: { d: ['M10.5 2.5l3 3L6 13H3v-3l7.5-7.5z'] },
  trash: { d: ['M2.5 4.5h11', 'M6 4.5V2.8h4v1.7', 'M4 4.5l.7 8.2a1 1 0 0 0 1 .8h4.6a1 1 0 0 0 1-.8L12 4.5'] },
  refresh: { d: ['M13 8a5 5 0 1 1-1.5-3.5', 'M13 2.5v3h-3'] },
  plus: { d: ['M8 3v10', 'M3 8h10'] },
  'external-link': { d: ['M9 3h4v4', 'M13 3 7.5 8.5', 'M11.5 9.5V13H3V4.5h3.5'] },
  'log-out': {
    d: ['M6.5 2.5h-3a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h3', 'M10 5.5 12.5 8 10 10.5', 'M12.5 8H6.5'],
  },
  eye: {
    d: ['M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8z'],
    rects: [],
  },
};

export interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'name'> {
  name: IconName;
  /** Rendered size in pixels. The drawing grid is always 16. */
  size?: number;
}

/**
 * Inline SVG icon. Decorative by default (aria-hidden): give the surrounding
 * control an aria-label instead of labelling the glyph.
 */
export function Icon({ name, size = 16, ...rest }: IconProps) {
  const shape = PATHS[name];
  return (
    <svg
      viewBox="0 0 16 16"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      data-icon={name}
      {...rest}
    >
      {shape.rects?.map((r, i) => (
        <rect key={`r${i}`} x={r.x} y={r.y} width={r.w} height={r.h} rx={r.rx} />
      ))}
      {shape.d.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
