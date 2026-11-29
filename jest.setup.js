/**
 * Global Jest setup for Lumi.
 *
 * The app talks to several native modules. They are replaced here with small,
 * deterministic fakes so the business-logic layer (parsers, stores, database
 * access, notification scheduling) can be exercised in plain Node.
 *
 * Individual test files can still override any of these with jest.mock().
 */

// The app hard-codes Asia/Kolkata in its date logic. Pinning TZ keeps the
// suite deterministic on CI machines in other regions.
process.env.TZ = 'Asia/Kolkata';

/* ------------------------------------------------------------------ */
/* SQLite                                                              */
/* ------------------------------------------------------------------ */

const mockExecuteSql = jest.fn(async () => [
  { insertId: 1, rows: { length: 0, item: () => ({}) } },
]);

const mockDatabase = { executeSql: mockExecuteSql };

jest.mock('react-native-sqlite-storage', () => ({
  __esModule: true,
  default: {
    DEBUG: jest.fn(),
    enablePromise: jest.fn(),
    openDatabase: jest.fn(async () => mockDatabase),
    deleteDatabase: jest.fn(async () => undefined),
  },
}));

/* ------------------------------------------------------------------ */
/* Notifee                                                             */
/* ------------------------------------------------------------------ */

const mockNotifee = {
  createChannel: jest.fn(async () => 'reminder'),
  requestPermission: jest.fn(async () => ({ authorizationStatus: 1 })),
  getNotificationSettings: jest.fn(async () => ({ authorizationStatus: 1 })),
  createTriggerNotification: jest.fn(async () => 'notification-id'),
  displayNotification: jest.fn(async () => undefined),
  getTriggerNotificationIds: jest.fn(async () => []),
  getTriggerNotifications: jest.fn(async () => []),
  cancelTriggerNotification: jest.fn(async () => undefined),
  cancelAllNotifications: jest.fn(async () => undefined),
};

jest.mock('@notifee/react-native', () => ({
  __esModule: true,
  default: mockNotifee,
  AuthorizationStatus: {
    NOT_DETERMINED: -1,
    DENIED: 0,
    AUTHORIZED: 1,
    PROVISIONAL: 2,
  },
  AndroidImportance: { HIGH: 4, DEFAULT: 3 },
  AndroidColor: { YELLOW: '#FFFF00' },
  TriggerType: { TIMESTAMP: 1 },
  TimestampTrigger: class TimestampTrigger {},
}));

/* ------------------------------------------------------------------ */
/* Storage                                                             */
/* ------------------------------------------------------------------ */

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

/* ------------------------------------------------------------------ */
/* Native device capabilities                                          */
/* ------------------------------------------------------------------ */

jest.mock('@brighthustle/react-native-usage-stats-manager', () => ({
  EventFrequency: { INTERVAL_DAILY: 0, INTERVAL_WEEKLY: 1 },
  checkForPermission: jest.fn(async () => true),
  queryUsageStats: jest.fn(async () => []),
  showUsageAccessSettings: jest.fn(),
}));

jest.mock('expo-speech-recognition', () => ({
  ExpoSpeechRecognitionModule: {
    requestPermissionsAsync: jest.fn(async () => ({ granted: true })),
    isRecognitionAvailable: jest.fn(() => true),
    start: jest.fn(),
    stop: jest.fn(async () => undefined),
    abort: jest.fn(async () => undefined),
  },
  useSpeechRecognitionEvent: jest.fn(),
}));

jest.mock('react-native-background-fetch', () => ({
  __esModule: true,
  default: {
    configure: jest.fn(),
    start: jest.fn(),
    stop: jest.fn(),
    finish: jest.fn(),
    NETWORK_TYPE_NONE: 0,
  },
}));

jest.mock('react-native-device-info', () => ({
  __esModule: true,
  default: {
    getVersion: jest.fn(() => '1.10.1'),
    getBundleId: jest.fn(() => 'com.lumi.mobile'),
  },
}));

jest.mock('react-native-version-check', () => ({
  __esModule: true,
  default: {
    getLatestVersion: jest.fn(async () => '1.10.1'),
    getStoreUrl: jest.fn(
      async () => 'https://play.google.com/store/apps/details?id=com.lumi.mobile'
    ),
    needUpdate: jest.fn(async () => ({ isNeeded: false })),
  },
}));

/* ------------------------------------------------------------------ */
/* Reanimated + media                                                  */
/* ------------------------------------------------------------------ */

jest.mock('react-native-reanimated', () => {
  const React = require('react');
  const { View, Text, ScrollView } = require('react-native');

  const identity = value => value;
  const chainable = () => {
    const builder = {};
    builder.duration = () => builder;
    builder.delay = () => builder;
    builder.springify = () => builder;
    builder.damping = () => builder;
    builder.build = () => ({});
    return builder;
  };

  const Animated = {
    View,
    Text,
    ScrollView,
    createAnimatedComponent: Component => Component,
  };

  return {
    __esModule: true,
    default: Animated,
    useSharedValue: initial => ({ value: initial }),
    useDerivedValue: updater => ({ value: updater() }),
    useAnimatedStyle: updater => updater(),
    useAnimatedScrollHandler: handler => handler,
    withTiming: identity,
    withSpring: identity,
    withRepeat: value => value,
    withDelay: (_delay, value) => value,
    withSequence: (...values) => values[values.length - 1],
    interpolate: (value, inputRange, outputRange) => {
      const [inMin, inMax] = inputRange;
      const [outMin, outMax] = outputRange;
      const ratio = inMax === inMin ? 0 : (value - inMin) / (inMax - inMin);
      return outMin + ratio * (outMax - outMin);
    },
    Extrapolation: { CLAMP: 'clamp', EXTEND: 'extend', IDENTITY: 'identity' },
    runOnJS: fn => fn,
    Easing: {
      linear: identity,
      ease: identity,
      in: identity,
      out: identity,
      inOut: identity,
      bezier: () => identity,
    },
    FadeInDown: chainable(),
    FadeIn: chainable(),
    FadeOut: chainable(),
    ZoomIn: chainable(),
    ZoomOut: chainable(),
    SlideInDown: chainable(),
    Layout: chainable(),
  };
});

jest.mock('react-native-view-shot', () => {
  const React = require('react');
  const { View } = require('react-native');

  return {
    __esModule: true,
    default: React.forwardRef((props, ref) => {
      React.useImperativeHandle(ref, () => ({
        capture: jest.fn(async () => 'file:///tmp/heatmap.png'),
      }));
      return React.createElement(View, props);
    }),
  };
});

jest.mock('react-native-share', () => ({
  __esModule: true,
  default: { open: jest.fn(async () => ({ success: true })) },
}));

/* ------------------------------------------------------------------ */
/* Shared handles for tests                                            */
/* ------------------------------------------------------------------ */

globalThis.__lumiMocks = {
  executeSql: mockExecuteSql,
  database: mockDatabase,
  notifee: mockNotifee,
};
