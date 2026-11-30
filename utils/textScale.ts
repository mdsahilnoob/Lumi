const FONT_SIZES: Record<string, number> = {
  xs: 12,
  sm: 14,
  base: 16,
  lg: 18,
  xl: 20,
  '2xl': 24,
  '3xl': 30,
  '4xl': 36,
  '5xl': 48,
  '6xl': 60,
  '7xl': 72,
  '8xl': 96,
  '9xl': 128,
};

/**
 * Returns a scaled fontSize when the appearance setting is not 100%.
 * The last text-size class in the className wins, matching NativeWind.
 */
export const scaleFontSize = (
  className: string | undefined,
  scale: number
): number | undefined => {
  if (!className || scale === 1) return undefined;

  const custom = [...className.matchAll(/text-\[(\d+(?:\.\d+)?)px\]/g)];
  const named = [...className.matchAll(/(?:^|\s)text-(xs|sm|base|lg|xl|[2-9]xl)(?=\s|$)/g)];
  const last = custom.length > 0 ? custom[custom.length - 1] : named[named.length - 1];
  if (!last) return 16 * scale;

  const size = last[0].includes('px')
    ? Number.parseFloat(last[1])
    : FONT_SIZES[last[1]];
  if (!Number.isFinite(size)) return undefined;
  return Math.round(size * scale * 10) / 10;
};
