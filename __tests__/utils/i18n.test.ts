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

  it('translates the habit, task, backup and wall microcopy', () => {
    expect(translate('hi', 'habit.longestStreak')).toBe('सबसे लंबी स्ट्रीक');
    expect(translate('hi', 'tasks.everyNDays', { count: 3 })).toBe('हर 3 दिन');
    expect(translate('hi', 'tasks.nextReminder', { date: '5 दिसंबर' })).toBe(
      'अगला रिमाइंडर: 5 दिसंबर'
    );
    expect(translate('hi', 'historyChart.bestTime', { count: 2 })).toBe(
      'सबसे अच्छा समय (2 कार्य)'
    );
    expect(
      translate('hi', 'backup.restoredCounts', {
        tasks: 2,
        memories: 3,
        habits: 4,
        reflections: 5,
      })
    ).toBe('2 कार्य, 3 नोट्स, 4 आदतें और 5 विचार रिस्टोर हुए।');
    expect(translate('hi', 'wall.mood.bright.label')).toBe('चमकीले क्षण');
    expect(translate('en', 'wall.mood.bright.label')).toBe('Bright Sparks');
  });

  it('falls back to the key when missing', () => {
    expect(translate('en', 'missing.key' as any)).toBe('missing.key');
  });
});
