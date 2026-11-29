import { useLanguageStore, type Language } from '@/app/store/languageStore';

type Params = Record<string, string | number>;

const en = {
  'common.save': 'Save',
  'common.cancel': 'Cancel',
  'common.back': 'Back',
  'home.greeting': 'Hello {{name}}',
  'home.subtitle': "Here's your day at a glance",
  'home.tasks': 'Tasks',
  'home.notes': 'Notes',
  'home.streaks': 'Streaks',
  'home.reflections': 'Reflections',
  'home.tasksSubtitle': 'Todos and reminders',
  'home.notesSubtitle': 'Capture ideas',
  'home.streaksSubtitle': 'Build routines',
  'home.reflectionsSubtitle': 'Daily check-in',
  'home.screenTime': 'Screen time',
  'home.weeklyReview': 'View weekly review',
  'home.quickCapture': 'Quick capture',
  'home.search': 'Search',
  'home.settings': 'Settings',
  'onboarding.welcome': 'Welcome to Lumi',
  'onboarding.subtitle': 'Your personal productivity companion',
  'onboarding.enterName': 'Enter your name',
  'onboarding.continue': 'Continue',
  'onboarding.skip': 'Skip',
  'onboarding.next': 'Next',
  'onboarding.getStarted': 'Get started',
  'onboarding.footer': "Let's build better streaks together ✨",
  'onboarding.tasks.title': 'Smart Task Input',
  'onboarding.tasks.description':
    'Type naturally — Lumi figures out what you need to do and when.',
  'onboarding.notes.title': 'Effortless Notes',
  'onboarding.notes.description':
    'Capture ideas with tags, then find them again in seconds.',
  'onboarding.streaks.title': 'Visual Streaks',
  'onboarding.streaks.description':
    'Build habits and watch your progress fill in week after week.',
  'onboarding.reflections.title': 'Daily Reflection',
  'onboarding.reflections.description':
    'Guided prompts help you reflect and grow every single day.',
  'settings.profile': 'Profile',
  'settings.title': 'Settings',
  'settings.appearance': 'Appearance',
  'settings.theme': 'Theme',
  'settings.light': 'Light',
  'settings.dark': 'Dark',
  'settings.system': 'System',
  'settings.accent': 'Accent',
  'settings.reminders': 'Reminders',
  'settings.dailyReflection': 'Daily reflection reminders',
  'settings.reminderHint': 'A gentle nudge at 9 PM',
  'settings.data': 'Data',
  'settings.backupRestore': 'Backup & restore',
  'settings.backupHint': 'Export or import all your data',
  'settings.support': 'Support',
  'settings.language': 'Language',
  'settings.open': 'Open',
  'settings.editUsername': 'Edit username',
  'settings.addName': 'Add your name',
  'settings.save': 'Save',
  'settings.cancel': 'Cancel',
};

type TranslationKey = keyof typeof en;

const hi: Record<TranslationKey, string> = {
  'common.save': 'सहेजें',
  'common.cancel': 'रद्द करें',
  'common.back': 'वापस',
  'home.greeting': 'नमस्ते {{name}}',
  'home.subtitle': 'आपके दिन की एक झलक',
  'home.tasks': 'कार्य',
  'home.notes': 'नोट्स',
  'home.streaks': 'स्ट्रीक्स',
  'home.reflections': 'विचार',
  'home.tasksSubtitle': 'काम और रिमाइंडर',
  'home.notesSubtitle': 'विचार सहेजें',
  'home.streaksSubtitle': 'आदतें बनाएँ',
  'home.reflectionsSubtitle': 'रोज़ का चेक-इन',
  'home.screenTime': 'स्क्रीन टाइम',
  'home.weeklyReview': 'साप्ताहिक समीक्षा देखें',
  'home.quickCapture': 'त्वरित कैप्चर',
  'home.search': 'खोज',
  'home.settings': 'सेटिंग्स',
  'onboarding.welcome': 'ल्यूमी में आपका स्वागत है',
  'onboarding.subtitle': 'आपका व्यक्तिगत उत्पादकता साथी',
  'onboarding.enterName': 'अपना नाम दर्ज करें',
  'onboarding.continue': 'जारी रखें',
  'onboarding.skip': 'छोड़ें',
  'onboarding.next': 'आगे',
  'onboarding.getStarted': 'शुरू करें',
  'onboarding.footer': 'आइए मिलकर बेहतर स्ट्रीक्स बनाएँ ✨',
  'onboarding.tasks.title': 'स्मार्ट टास्क इनपुट',
  'onboarding.tasks.description': 'स्वाभाविक रूप से लिखें — ल्यूमी समझ जाएगा कि क्या करना है और कब।',
  'onboarding.notes.title': 'आसान नोट्स',
  'onboarding.notes.description': 'टैग के साथ विचार सहेजें और सेकंडों में ढूँढें।',
  'onboarding.streaks.title': 'दृश्य स्ट्रीक्स',
  'onboarding.streaks.description': 'आदतें बनाएँ और हर हफ्ते अपनी प्रगति देखें।',
  'onboarding.reflections.title': 'दैनिक विचार',
  'onboarding.reflections.description': 'निर्देशित सवाल आपको हर दिन सोचने और बढ़ने में मदद करते हैं।',
  'settings.profile': 'प्रोफ़ाइल',
  'settings.title': 'सेटिंग्स',
  'settings.appearance': 'रूप',
  'settings.theme': 'थीम',
  'settings.light': 'लाइट',
  'settings.dark': 'डार्क',
  'settings.system': 'सिस्टम',
  'settings.accent': 'रंग',
  'settings.reminders': 'रिमाइंडर',
  'settings.dailyReflection': 'दैनिक विचार रिमाइंडर',
  'settings.reminderHint': 'रात 9 बजे एक हल्का सा इशारा',
  'settings.data': 'डेटा',
  'settings.backupRestore': 'बैकअप और रिस्टोर',
  'settings.backupHint': 'अपना सारा डेटा एक्सपोर्ट या इम्पोर्ट करें',
  'settings.support': 'सहायता',
  'settings.language': 'भाषा',
  'settings.open': 'खोलें',
  'settings.editUsername': 'नाम बदलें',
  'settings.addName': 'अपना नाम जोड़ें',
  'settings.save': 'सहेजें',
  'settings.cancel': 'रद्द करें',
};

const dictionaries = { en, hi };

const interpolate = (value: string, params?: Params) => {
  if (!params) return value;
  return value.replace(/\{\{(\w+)\}\}/g, (_, key: string) => String(params[key] ?? ''));
};

export const translate = (
  language: Language,
  key: TranslationKey,
  params?: Params
): string => {
  const table = dictionaries[language] ?? en;
  return interpolate(table[key] ?? en[key] ?? key, params);
};

export const useTranslation = () => {
  const language = useLanguageStore(state => state.language);
  return {
    language,
    t: (key: TranslationKey, params?: Params) => translate(language, key, params),
  };
};

export type { TranslationKey };
