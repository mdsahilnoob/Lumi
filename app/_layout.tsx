import { checkNotificationPermission } from '@/utils/tools';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import { AppState, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useColorScheme, vars } from 'nativewind';
import { PortalHost } from '@rn-primitives/portal';
import { ThemeProvider } from 'expo-router/react-navigation';
import '../global.css';
import { db } from '../utils/database';
import { Slot } from 'expo-router';
import { useUserStore } from './store/userStore';
import { useThemeStore } from './store/themeStore';
import { useAccentStore, ACCENTS } from './store/accentStore';
import { useTaskStore } from './store/taskStore';
import { useHabitStore } from './store/habitStore';
import { NAV_THEME } from '../lib/theme';
import { configureBackgroundFetch } from '../utils/backgroundTasks';
import { updateTodayWidget } from '../utils/widgetData';
import { handleNotificationAction } from '../utils/notificationActions';
import notifee, { EventType } from '@notifee/react-native';
import { UpdateModal } from './components/ReleaseNotesModal';
import { checkForAppUpdate, UpdateInfo } from '../utils/versionChecker';
import { ReflectionReminderService } from '../utils/reflectionReminder';

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

function NavigatorContent() {
  const [updateInfo, setUpdateInfo] = useState<UpdateInfo | null>(null);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const { colorScheme } = useColorScheme();
  
  // Check for app updates
  useEffect(() => {
    const checkForUpdates = async () => {
      try {
        const updateResult = await checkForAppUpdate();
        console.log('updateResult', updateResult);
        if (updateResult && updateResult.updateAvailable) {
          // Small delay to ensure app is fully loaded
          setTimeout(() => {
            setUpdateInfo(updateResult);
            setShowUpdateModal(true);
          }, 2000); // 2 seconds delay for better UX
        }
      } catch (error) {
        console.error('Error checking for app updates:', error);
      }
    };

    // Check for updates after a short delay
    const timeout = setTimeout(checkForUpdates, 3000);
    return () => clearTimeout(timeout);
  }, []);
  
  return (
    <View className="flex-1 bg-background">
      <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
      <Slot />
      <UpdateModal 
        visible={showUpdateModal} 
        updateInfo={updateInfo}
        onClose={() => setShowUpdateModal(false)}
        onDismiss={() => setShowUpdateModal(false)}
      />
    </View>
  );
}

// Setup notification channels only if permission already exists
const setupNotificationChannelsIfPermitted = async () => {
  try {
    const hasPermission = await checkNotificationPermission();
    if (hasPermission) {
      await notifee.createChannel({
        id: 'reminder',
        name: 'Reminder Channel',
      });
      
      await notifee.createChannel({
        id: 'default',
        name: 'Default Channel',
      });
      
      console.log('✅ Notification channels setup (permission already granted)');
    } else {
      console.log('⏳ Notification permission not granted - channels will be setup when needed');
    }
  } catch (error) {
    console.error('Error setting up notification channels:', error);
  }
};

export default function RootLayout() {
  const { initializeUser, isLoading } = useUserStore();
  const { initializeTheme, mode } = useThemeStore();
  const { accent } = useAccentStore();
  const { colorScheme, setColorScheme } = useColorScheme();
  const accentStyle = React.useMemo(() => {
    const preset = ACCENTS[accent];
    if (!preset) return undefined;
    const palette = colorScheme === 'dark' ? preset.dark : preset.light;
    return vars({
      '--primary': palette.primary,
      '--ring': palette.ring,
    });
  }, [accent, colorScheme]);
  const [loaded] = useFonts({
    'MonaSans-Regular': require('../assets/fonts/MonaSans-Regular.ttf'),
    'MonaSans-Medium': require('../assets/fonts/MonaSans-Medium.ttf'),
    'MonaSans-SemiBold': require('../assets/fonts/MonaSans-SemiBold.ttf'),
    'MonaSans-Bold': require('../assets/fonts/MonaSans-Bold.ttf'),
  });

  useEffect(() => {
    setColorScheme(mode);
  }, [mode, setColorScheme]);

  useEffect(() => {
    return notifee.onForegroundEvent(({ type, detail }) => {
      if (type !== EventType.ACTION_PRESS) return;

      handleNotificationAction(detail.pressAction?.id, detail.notification?.id)
        .then(handled => {
          if (handled) {
            useTaskStore.getState().refreshTasks();
          }
        })
        .catch(error => console.error('Notification action failed:', error));
    });
  }, []);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;

    const scheduleWidgetUpdate = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        updateTodayWidget();
      }, 400);
    };

    const tasksSubscription = useTaskStore.subscribe(scheduleWidgetUpdate);
    const habitsSubscription = useHabitStore.subscribe(scheduleWidgetUpdate);
    const appStateSubscription = AppState.addEventListener('change', state => {
      if (state === 'active') scheduleWidgetUpdate();
    });

    return () => {
      if (timer) clearTimeout(timer);
      tasksSubscription();
      habitsSubscription();
      appStateSubscription.remove();
    };
  }, []);

  useEffect(() => {
    initializeUser();
    const themeSubscription = initializeTheme();

    return () => {
      themeSubscription?.remove();
    };
  }, []);

  useEffect(() => {
    if (!loaded || isLoading) return;

    SplashScreen.hideAsync();

    const initializeApp = async () => {
      try {
        await setupNotificationChannelsIfPermitted();
        await db.init();
        await updateTodayWidget();
        await configureBackgroundFetch();
        ReflectionReminderService.init();
        console.log('✅ Database initialized & notifications setup');
      } catch (error) {
        console.error('❌ Error initializing:', error);
      }
    };

    initializeApp();
  }, [loaded, isLoading]);

  if (!loaded || isLoading) {
    return null;
  }

  return (
    <ThemeProvider value={NAV_THEME[colorScheme ?? 'light']}>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <View className="flex-1 bg-background" style={accentStyle}>
          <NavigatorContent />
          <PortalHost />
        </View>
      </GestureHandlerRootView>
    </ThemeProvider>
  );
}
