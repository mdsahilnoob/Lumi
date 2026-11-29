import 'expo-router/entry';

import notifee, { EventType } from '@notifee/react-native';
import { registerBackgroundFetchHeadlessTask } from './utils/backgroundTasks';
import { handleNotificationAction } from './utils/notificationActions';

registerBackgroundFetchHeadlessTask();

// Must be registered outside of the React tree so Android can deliver an
// action while the app is in the background or terminated.
notifee.onBackgroundEvent(async ({ type, detail }) => {
  if (type === EventType.ACTION_PRESS) {
    try {
      await handleNotificationAction(detail.pressAction?.id, detail.notification?.id);
    } catch (error) {
      console.error('Background notification action failed:', error);
    }
  }
});
