import { BookOpen, Flame, ListTodo, NotebookPen, Settings2 } from '@/lib/icons';
import React from 'react';
import { ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import BackgroundFetch from 'react-native-background-fetch';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DateTime } from 'luxon';
import { useTheme } from '@/hooks/useTheme';
import { useTaskStore } from './store/taskStore';
import { useMemoryStore } from './store/memoryStore';
import { useUsageStore } from './store/usageStore';
import { useUserStore } from './store/userStore';
import { clientTools, sendInstantNotification } from '@/utils/tools';
import { Screen, ScreenHeader, SectionTitle } from '@/components/app/screen';
import { IconButton } from '@/components/app/icon-button';
import HomeCard from './components/HomeCard';
import { OnboardingScreens } from './components/OnboardingScreens';
import { UsageChart } from './components/UsageChart';

export default function Page() {
  const router = useRouter();
  const { refreshTasks } = useTaskStore();
  const { refreshMemories } = useMemoryStore();
  const {
    usageData,
    refreshUsageData,
    hasUsagePermission,
    checkPermissionStatus,
    requestUsagePermission,
  } = useUsageStore();
  const { username, hasCompletedOnboarding } = useUserStore();
  const { setTheme } = useTheme();

  const checkReflectionToday = async () => {
    try {
      const result = await clientTools.getAllReflections();
      if (result.success && result.reflections) {
        const today = DateTime.now().setZone('Asia/Kolkata').toISODate();
        return result.reflections.some(
          reflection => DateTime.fromISO(reflection.date).setZone('Asia/Kolkata').toISODate() === today
        );
      }
      return false;
    } catch (error) {
      console.error("Error checking today's reflection:", error);
      return false;
    }
  };

  const checkUsagePermissionStatus = async () => {
    const hasPermission = await checkPermissionStatus();
    if (hasPermission) {
      await refreshUsageData();
    }
  };

  React.useEffect(() => {
    checkUsagePermissionStatus();
  }, []);

  React.useEffect(() => {
    let cancelled = false;

    const initializeApp = async () => {
      try {
        if (cancelled) return;

        BackgroundFetch.configure(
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
              const remindersEnabled = await AsyncStorage.getItem('reflectionRemindersEnabled');
              const isEnabled = remindersEnabled === null ? true : remindersEnabled === 'true';
              if (!isEnabled) return;

              const now = DateTime.now().setZone('Asia/Kolkata');
              if (now.hour >= 19 && !(await checkReflectionToday())) {
                await sendInstantNotification(
                  'Time to reflect 🌙',
                  'How was your day? Add a quick reflection before bed.'
                );
              }
            } catch (error) {
              console.error('Background fetch task failed:', error);
            } finally {
              BackgroundFetch.finish(taskId);
            }
          },
          error => console.error('[BackgroundFetch] Failed to configure:', error)
        );

        BackgroundFetch.start();
        await Promise.all([refreshTasks(), refreshMemories()]);
      } catch (error) {
        console.error('Error initializing app:', error);
      }
    };

    const initTimeout = setTimeout(initializeApp, 1000);
    return () => {
      cancelled = true;
      clearTimeout(initTimeout);
    };
  }, []);

  if (!hasCompletedOnboarding) {
    return <OnboardingScreens onComplete={() => {}} />;
  }

  return (
    <Screen>
      <ScreenHeader
        title={`Hello ${username}`}
        subtitle="Here's your day at a glance"
        right={
          <IconButton
            icon={Settings2}
            label="Settings"
            onPress={() => router.push('/settings')}
          />
        }
      />

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }}>
        <View className="flex-row gap-3">
          <HomeCard title="Tasks" icon={ListTodo} onPress={() => router.push('/tasks')} />
          <HomeCard title="Notes" icon={NotebookPen} onPress={() => router.push('/notes')} />
        </View>
        <View className="mt-3 flex-row gap-3">
          <HomeCard title="Streaks" icon={Flame} onPress={() => router.push('/habits')} />
          <HomeCard
            title="Reflections"
            icon={BookOpen}
            onPress={() => router.push('/reflections')}
          />
        </View>

        <SectionTitle>Screen time</SectionTitle>
        <UsageChart
          usageData={usageData}
          hasPermission={hasUsagePermission === null ? undefined : hasUsagePermission}
          onRequestPermission={async () => {
            await requestUsagePermission();
          }}
        />
      </ScrollView>
    </Screen>
  );
}
