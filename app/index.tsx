import { BookOpen, Flame, ListTodo, NotebookPen, Settings2 } from '@/lib/icons';
import React from 'react';
import { ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTaskStore } from './store/taskStore';
import { useMemoryStore } from './store/memoryStore';
import { useUsageStore } from './store/usageStore';
import { useUserStore } from './store/userStore';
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

  const checkUsagePermissionStatus = async () => {
    const hasPermission = await checkPermissionStatus();
    if (hasPermission) {
      await refreshUsageData();
    }
  };

  React.useEffect(() => {
    checkUsagePermissionStatus();
    Promise.all([refreshTasks(), refreshMemories()]).catch(error =>
      console.error('Error loading home data:', error)
    );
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
