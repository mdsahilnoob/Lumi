import { useAppearanceStore } from '@/app/store/appearanceStore';

describe('appearanceStore', () => {
  beforeEach(() => {
    useAppearanceStore.setState({ compactMode: false, textScale: 1 });
  });

  it('stores compact mode and text scale', () => {
    useAppearanceStore.getState().setCompactMode(true);
    useAppearanceStore.getState().setTextScale(1.3);

    expect(useAppearanceStore.getState()).toMatchObject({
      compactMode: true,
      textScale: 1.3,
    });
  });
});
