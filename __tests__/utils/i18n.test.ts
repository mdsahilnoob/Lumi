import { translate } from '@/utils/i18n';

describe('i18n', () => {
  it('returns English strings by default', () => {
    expect(translate('en', 'home.tasks')).toBe('Tasks');
    expect(translate('en', 'onboarding.welcome')).toBe('Welcome to Lumi');
  });

  it('returns Hindi strings', () => {
    expect(translate('hi', 'home.tasks')).toBe('कार्य');
    expect(translate('hi', 'onboarding.continue')).toBe('जारी रखें');
  });

  it('interpolates named params', () => {
    expect(translate('en', 'home.greeting', { name: 'Ada' })).toBe('Hello Ada');
    expect(translate('hi', 'home.greeting', { name: 'अदा' })).toBe('नमस्ते अदा');
  });

  it('falls back to the key when missing', () => {
    expect(translate('en', 'missing.key' as any)).toBe('missing.key');
  });
});
