import { scaleFontSize } from '@/utils/textScale';

describe('scaleFontSize', () => {
  it('does nothing at 100%', () => {
    expect(scaleFontSize('text-base', 1)).toBeUndefined();
  });

  it('scales the last named text size', () => {
    expect(scaleFontSize('text-sm text-foreground text-2xl', 1.15)).toBe(27.6);
    expect(scaleFontSize('text-base text-muted-foreground', 1.3)).toBe(20.8);
  });

  it('scales custom pixel sizes', () => {
    expect(scaleFontSize('text-[10px] text-muted-foreground', 1.15)).toBe(11.5);
  });

  it('defaults to 16px when no size class exists', () => {
    expect(scaleFontSize('font-semibold text-foreground', 1.3)).toBe(20.8);
  });
});
