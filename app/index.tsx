import { BookOpen, Flame, ListTodo, NotebookPen, Plus, Search, Settings2, TrendingUp } from '@/lib/icons';
import React from 'react';
import { ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTaskStore } from './store/taskStore';
import { useMemoryStore } from './store/memoryStore';
import { useUsageStore } from './store/usageStore';
import { useUserStore } from './store/userStore';
import { useTranslation } from '@/utils/i18n';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { Icon } from '@/components/ui/icon';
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
  const { t } = useTranslation();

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
        title={t('home.greeting', { name: username })}
        subtitle={t('home.subtitle')}
        right={
          <View className="flex-row">
            <IconButton
              icon={Plus}
              label={t('home.quickCapture')}
              onPress={() => router.push('/quick-capture')}
            />
            <IconButton
              icon={Search}
              label={t('home.search')}
              onPress={() => router.push('/search')}
            />
            <IconButton
              icon={Settings2}
              label={t('home.settings')}
              onPress={() => router.push('/settings')}
            />
          </View>
        }
      />

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }}>
        <View className="flex-row gap-3">
          <HomeCard
            title={t('home.tasks')}
            subtitle={t('home.tasksSubtitle')}
            icon={ListTodo}
            onPress={() => router.push('/tasks')}
          />
          <HomeCard
            title={t('home.notes')}
            subtitle={t('home.notesSubtitle')}
            icon={NotebookPen}
            onPress={() => router.push('/notes')}
          />
        </View>
        <View className="mt-3 flex-row gap-3">
          <HomeCard
            title={t('home.streaks')}
            subtitle={t('home.streaksSubtitle')}
            icon={Flame}
            onPress={() => router.push('/habits')}
          />
          <HomeCard
            title={t('home.reflections')}
            subtitle={t('home.reflectionsSubtitle')}
            icon={BookOpen}
            onPress={() => router.push('/reflections')}
          />
        </View>

        <SectionTitle>{t('home.screenTime')}</SectionTitle>
        <UsageChart
          usageData={usageData}
          hasPermission={hasUsagePermission === null ? undefined : hasUsagePermission}
          onRequestPermission={async () => {
            await requestUsagePermission();
          }}
        />

        <Button
          variant="outline"
          className="mt-4 h-12 rounded-2xl"
          onPress={() => router.push('/weekly-review')}>
          <Icon as={TrendingUp} size={18} />
          <Text>{t('home.weeklyReview')}</Text>
        </Button>
      </ScrollView>
    </Screen>
  );
}
