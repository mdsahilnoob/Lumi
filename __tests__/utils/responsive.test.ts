const mockDimensions = { width: 375, height: 667 };
const mockGet = jest.fn(() => mockDimensions);

jest.mock('react-native', () => ({
  Dimensions: { get: mockGet },
}));

type ResponsiveModule = typeof import('@/utils/responsive');

const load = (width: number, height: number): ResponsiveModule => {
  mockDimensions.width = width;
  mockDimensions.height = height;
  jest.resetModules();
  return require('@/utils/responsive');
};

describe('getResponsiveSize', () => {
  it('keeps sizes unchanged at the 375pt base width', () => {
    const { getResponsiveSize } = load(375, 667);

    expect(getResponsiveSize(20)).toBe(20);
  });

  it('scales and shrinks for a very small screen', () => {
    const { getResponsiveSize } = load(320, 640);

    expect(getResponsiveSize(20)).toBeCloseTo(20 * (320 / 375) * 0.8, 5);
  });

  it('applies the small-screen adjustment between 350 and 370', () => {
    const { getResponsiveSize } = load(360, 640);

    expect(getResponsiveSize(20)).toBeCloseTo(20 * (360 / 375) * 0.9, 5);
  });

  it('scales up on a wide screen', () => {
    const { getResponsiveSize } = load(414, 896);

    expect(getResponsiveSize(20)).toBeCloseTo(20 * (414 / 375), 5);
  });
});

describe('getResponsiveHeight', () => {
  it('keeps sizes unchanged at the 667pt base height', () => {
    const { getResponsiveHeight } = load(375, 667);

    expect(getResponsiveHeight(20)).toBe(20);
  });

  it('shrinks for short screens', () => {
    const { getResponsiveHeight } = load(375, 600);

    expect(getResponsiveHeight(20)).toBeCloseTo(20 * (600 / 667) * 0.85, 5);
  });

  it('shrinks more aggressively below 600', () => {
    const { getResponsiveHeight } = load(375, 500);

    expect(getResponsiveHeight(20)).toBeCloseTo(20 * (500 / 667) * 0.75, 5);
  });
});
