import BackgroundFetch from 'react-native-background-fetch';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppRegistry } from 'react-native';
import { DateTime } from 'luxon';
import { clientTools, sendInstantNotification } from './tools';

/**
 * Daily reflection nudge. Runs from the foreground scheduler and from the
 * Android headless task when the app is terminated.
 */
export const runReflectionReminderTask = async (): Promise<void> => {
  const remindersEnabled = await AsyncStorage.getItem('reflectionRemindersEnabled');
  const isEnabled = remindersEnabled === null ? true : remindersEnabled === 'true';
  if (!isEnabled) return;

  const now = DateTime.now();
  if (now.hour < 19) return;

  const result = await clientTools.getAllReflections();
  const today = now.toISODate();
  const hasReflectionToday =
    result.success &&
    result.reflections?.some(
      reflection => DateTime.fromISO(reflection.date).toISODate() === today
    );

  if (!hasReflectionToday) {
    await sendInstantNotification(
      'Time to reflect 🌙',
      'How was your day? Add a quick reflection before bed.'
    );
  }
};

export const configureBackgroundFetch = async (): Promise<void> => {
  await BackgroundFetch.configure(
    {
      minimumFetchInterval: 60 * 4,
      stopOnTerminate: false,
      enableHeadless: true,
      startOnBoot: true,
      requiredNetworkType: BackgroundFetch.NETWORK_TYPE_NONE,
      requiresCharging: false,
      requiresDeviceIdle: false,
      requiresBatteryNotLow: false,
    },
    async taskId => {
      try {
        await runReflectionReminderTask();
      } catch (error) {
        console.error('Background fetch task failed:', error);
      } finally {
        BackgroundFetch.finish(taskId);
      }
    },
    error => {
      console.error('[BackgroundFetch] Failed to configure:', error);
    }
  );

  await BackgroundFetch.start();
};

/**
 * Register the headless task from index.js so Android can run it after the app
 * process is terminated.
 */
export const registerBackgroundFetchHeadlessTask = (): void => {
  AppRegistry.registerHeadlessTask('BackgroundFetch', () => async event => {
    try {
      await runReflectionReminderTask();
    } catch (error) {
      console.error('Headless reflection reminder failed:', error);
    } finally {
      BackgroundFetch.finish(event.taskId);
    }
  });
};
