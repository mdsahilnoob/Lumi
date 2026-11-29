import { Pressable, RefreshControl, ScrollView, View } from 'react-native';
import React from 'react';
import { useRouter } from 'expo-router';
import { ArrowLeft } from '@/lib/icons';
import { useHabitStore } from './store/habitStore';
import { Screen, ScreenHeader, SectionTitle } from '@/components/app/screen';
import { useTranslation, type TranslationKey } from '@/utils/i18n';
import { IconButton } from '@/components/app/icon-button';
import { Text } from '@/components/ui/text';
import { Button } from '@/components/ui/button';
import { HabitHeatmap } from './components/HabitHeatmap';
import { cn } from '@/lib/utils';

const VIEW_MODES: { key: 'dots' | 'stripes' | 'intensity' | 'blend'; labelKey: TranslationKey }[] = [
  { key: 'dots', labelKey: 'analysis.dots' },
  { key: 'stripes', labelKey: 'analysis.stripes' },
  { key: 'intensity', labelKey: 'analysis.intensity' },
  { key: 'blend', labelKey: 'analysis.blend' },
];

type ViewMode = (typeof VIEW_MODES)[number]['key'];

export default function HabitsAnalysis() {
  const router = useRouter();
  const { t } = useTranslation();
  const [refreshing, setRefreshing] = React.useState(false);
  const [selectedHabits, setSelectedHabits] = React.useState<number[]>([]);
  const { habits, refreshHabits } = useHabitStore();
  const [viewMode, setViewMode] = React.useState<ViewMode>('dots');

  const onRefresh = React.useCallback(async () => {
    setRefreshing(true);
    try {
      await refreshHabits();
    } catch (error) {
      console.error('Error refreshing habits:', error);
    }
    setRefreshing(false);
  }, []);

  React.useEffect(() => {
    refreshHabits();
  }, []);

  React.useEffect(() => {
    // Select all habits by default when habits are loaded
    if (habits.length > 0) {
      setSelectedHabits(habits.map(habit => habit.id!));
    }
  }, [habits]);

  const toggleHabitSelection = (habitId: number) => {
    setSelectedHabits(prev =>
      prev.includes(habitId) ? prev.filter(id => id !== habitId) : [...prev, habitId]
    );
  };

  return (
    <Screen>
      <ScreenHeader
        title={t('nav.analysis')}
        left={
          <IconButton icon={ArrowLeft} label={t('common.back')} onPress={() => router.push('/habits')} />
        }
      />

      <ScrollView
        className="flex-1 px-5"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#71717a" />
        }
        contentContainerStyle={{ paddingBottom: 40 }}>
        {/* View mode selector */}
        <View className="mb-4 flex-row rounded-full bg-muted p-1">
          {VIEW_MODES.map(mode => (
            <Button
              key={mode.key}
              size="sm"
              variant={viewMode === mode.key ? 'default' : 'ghost'}
              className="flex-1 rounded-full"
              onPress={() => setViewMode(mode.key)}>
              <Text>{t(mode.labelKey)}</Text>
            </Button>
          ))}
        </View>

        {/* Habit filter */}
        {habits.length > 0 ? (
          <View className="mb-4">
            <SectionTitle className="mt-0 px-0">{t('analysis.streaks')}</SectionTitle>
            <View className="flex-row flex-wrap gap-2">
              {habits.map(habit => {
                const selected = selectedHabits.includes(habit.id!);
                return (
                  <Pressable
                    key={habit.id}
                    onPress={() => toggleHabitSelection(habit.id!)}
                    accessibilityLabel={t('analysis.toggleHabit', { title: habit.title })}
                    className={cn(
                      'flex-row items-center gap-1.5 rounded-full border px-3 py-1.5',
                      selected ? 'border-primary bg-primary' : 'border-border bg-card'
                    )}>
                    <View
                      className="size-2.5 rounded-full"
                      style={{ backgroundColor: habit.color }}
                    />
                    <Text
                      className={cn(
                        'text-sm',
                        selected ? 'text-primary-foreground' : 'text-foreground'
                      )}>
                      {habit.title}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}

        <View className="mb-20 mt-2">
          <HabitHeatmap habits={habits} selectedHabits={selectedHabits} viewMode={viewMode} />
        </View>
      </ScrollView>
    </Screen>
  );
}
