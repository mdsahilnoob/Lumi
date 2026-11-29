import React from 'react';
import { Alert, Pressable, ScrollView, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, Check, Pencil, Share2, Target, Trash2 } from '@/lib/icons';
import { useHabitStore, PASTEL_COLORS } from '@/app/store/habitStore';
import type { Habit } from '@/utils/database';
import { HabitHistory } from '@/app/components/HabitHistory';
import { clientTools } from '@/utils/tools';
import { DateTime } from 'luxon';
import Share from 'react-native-share';
import ViewShot from 'react-native-view-shot';
import { Screen, ScreenHeader } from '@/components/app/screen';
import { IconButton } from '@/components/app/icon-button';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Icon } from '@/components/ui/icon';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/utils/i18n';

const WEEKLY_GOAL_OPTIONS = [1, 2, 3, 4, 5, 6, 7] as const;

export default function HabitDetail() {
  const router = useRouter();
  const { t } = useTranslation();
  const params = useLocalSearchParams();
  const habitId = Number(params.id);
  const { habits, refreshHabits, updateHabitColor, archiveHabit, unarchiveHabit, deleteHabit } =
    useHabitStore();

  const habit = habits.find(h => h.id === habitId) as Habit | undefined;

  // Early return MUST be after all hooks but before conditional hooks
  // to avoid "Rendered fewer hooks than expected" error
  const [title, setTitle] = React.useState(habit?.title || '');
  const [isEditingTitle, setIsEditingTitle] = React.useState(false);
  const [selectedColor, setSelectedColor] = React.useState<string>(
    habit?.color || PASTEL_COLORS[0]
  );
  const [goalPerWeek, setGoalPerWeek] = React.useState<number>(
    Math.min(7, Math.max(1, habit?.goal_per_week ?? 7))
  );
  // Track the currently visible month in the calendar
  const [visibleMonth, setVisibleMonth] = React.useState<number>(DateTime.now().month);
  const [visibleYear, setVisibleYear] = React.useState<number>(DateTime.now().year);

  React.useEffect(() => {
    refreshHabits();
  }, []);

  React.useEffect(() => {
    if (habit) {
      setTitle(habit.title);
      setSelectedColor(habit.color);
      setGoalPerWeek(Math.min(7, Math.max(1, habit.goal_per_week ?? 7)));
    }
  }, [habit?.title, habit?.color, habit?.goal_per_week]);

  // Don't early return here to avoid hook violation - handle in render instead
  const completions = habit?.completions || {};
  const today = DateTime.now().toISODate() || '';

  const getLongestStreakInMonth = (): number => {
    const visibleDate = DateTime.fromObject({ year: visibleYear, month: visibleMonth });
    const startOfMonth = visibleDate.startOf('month');
    const endOfMonth = visibleDate.endOf('month');

    let longestStreak = 0;
    let currentStreak = 0;

    // Iterate through each day in the visible month
    let day = startOfMonth;
    while (day <= endOfMonth) {
      const key = day.toISODate() || '';
      if (completions[key]) {
        currentStreak++;
        longestStreak = Math.max(longestStreak, currentStreak);
      } else {
        currentStreak = 0;
      }
      day = day.plus({ days: 1 });
    }

    return longestStreak;
  };

  const getTotals = () => {
    // Calculate stats for the visible month
    const visibleDate = DateTime.fromObject({ year: visibleYear, month: visibleMonth });
    const startOfMonth = visibleDate.startOf('month');
    const endOfMonth = visibleDate.endOf('month');
    const now = DateTime.now();

    // If viewing current month, only count up to today
    // If viewing past month, count entire month
    // If viewing future month, show 0
    const isCurrentMonth = visibleYear === now.year && visibleMonth === now.month;
    const isPastMonth = visibleDate < now.startOf('month');
    const isFutureMonth = visibleDate > now.endOf('month');

    const endDate = isCurrentMonth ? now : endOfMonth;

    // Count completed days in visible month
    const completedDays = Object.entries(completions).reduce((count, [date, done]) => {
      if (!done) return count;
      const dt = DateTime.fromISO(date);
      if (!dt.isValid) return count;
      if (dt >= startOfMonth && dt <= endDate) return count + 1;
      return count;
    }, 0);

    // Days to consider for completion rate
    const totalDays = isFutureMonth
      ? 1 // Avoid division by zero
      : Math.max(1, Math.floor(endDate.diff(startOfMonth, 'days').days || 0) + 1);

    const completionRate = isFutureMonth
      ? 0
      : Math.min(100, Math.round((completedDays / totalDays) * 100));

    // Total days in the visible month
    const totalDaysInMonth = visibleDate.daysInMonth || 30;

    return { completedDays, totalDays, completionRate, totalDaysInMonth, isCurrentMonth, isPastMonth };
  };

  const { completedDays, completionRate, totalDaysInMonth, isCurrentMonth } = getTotals();

  const handleMonthChange = React.useCallback((month: number, year: number) => {
    setVisibleMonth(month);
    setVisibleYear(year);
  }, []);

  const saveTitle = async () => {
    try {
      if (habit?.id && title.trim() && title.trim() !== habit.title) {
        await clientTools.updateHabit({ id: habit.id.toString(), title: title.trim() });
        await refreshHabits();
      }
      setIsEditingTitle(false);
    } catch (e) {
      setIsEditingTitle(false);
    }
  };

  const changeColor = async (c: string) => {
    if (!habit?.id) return;
    setSelectedColor(c);
    await updateHabitColor(habit.id.toString(), c);
  };

  const changeGoal = async (goal: number) => {
    if (!habit?.id) return;
    const nextGoal = Math.min(7, Math.max(1, goal));
    setGoalPerWeek(nextGoal);

    const result = await clientTools.updateHabit({
      id: habit.id.toString(),
      goal_per_week: nextGoal,
    });

    if (result.success) {
      await refreshHabits();
    }
  };

  const calendarShotRef = React.useRef<ViewShot>(null);

  const handleArchiveToggle = async () => {
    if (!habit?.id) return;
    if (habit.archived) {
      await unarchiveHabit(habit.id.toString());
    } else {
      await archiveHabit(habit.id.toString());
    }
    router.back();
  };

  const handleDelete = () => {
    if (!habit?.id) return;
    Alert.alert(
      t('habit.deleteTitle'),
      t('habit.deleteMessage', { title: habit.title }),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('common.delete'),
          style: 'destructive',
          onPress: async () => {
            await deleteHabit(habit.id!.toString());
            router.back();
          },
        },
      ]
    );
  };

  const captureCalendar = async (): Promise<string | null> => {
    try {
      if (calendarShotRef.current) {
        // Delay to ensure the hidden calendar has fully rendered with the correct month
        await new Promise(resolve => setTimeout(resolve, 300));
        const uri = await calendarShotRef.current.capture();
        return uri;
      }
      return null;
    } catch (error) {
      console.error('Error capturing calendar:', error);
      Alert.alert(t('habit.captureErrorTitle'), t('habit.captureError'));
      return null;
    }
  };

  const handleShareCalendar = async () => {
    if (!habit) return;
    try {
      const uri = await captureCalendar();
      if (!uri) return;

      const monthName = DateTime.fromObject({ year: visibleYear, month: visibleMonth }).toFormat('MMMM yyyy');
      const timeframe = isCurrentMonth
        ? t('habit.thisMonthSoFar')
        : t('habit.inMonth', { month: monthName });

      await Share.open({
        url: uri,
        message: t('habit.shareMessage', {
          title: habit.title,
          rate: completionRate,
          timeframe,
        }),
        title: t('habit.shareTitle'),
      });
    } catch (error: any) {
      console.error('Error sharing calendar:', error);
      // User cancelled the share dialog, don't show error
      if (error?.message !== 'User did not share') {
        console.error('Error sharing calendar:', error);
      }
    }
  };

  // Handle case where habit doesn't exist (e.g., after archiving/deleting)
  if (!habit) {
    return null;
  }

  return (
    <Screen>
      <ScreenHeader
        title={t('habit.title')}
        left={<IconButton icon={ArrowLeft} label={t('common.back')} onPress={() => router.back()} />}
      />

      <ScrollView
        className="flex-1 px-5 pt-2"
        contentContainerStyle={{ paddingBottom: 40 }}
        keyboardShouldPersistTaps="handled">
        <Card className="mb-3 rounded-2xl p-4">
          <View className="flex-row items-center justify-between gap-3">
            {isEditingTitle ? (
              <>
                <Input
                  className="flex-1"
                  value={title}
                  onChangeText={setTitle}
                  autoFocus
                  returnKeyType="done"
                  onSubmitEditing={saveTitle}
                />
                <IconButton icon={Check} label={t('habit.saveTitle')} onPress={saveTitle} />
              </>
            ) : (
              <>
                <Text className="flex-1 text-2xl font-semibold" numberOfLines={2}>
                  {habit.title}
                </Text>
                <IconButton
                  icon={Pencil}
                  label={t('habit.editTitle')}
                  onPress={() => setIsEditingTitle(true)}
                />
              </>
            )}
          </View>
        </Card>

        <View className="mb-3 flex-row gap-3">
          <Card className="flex-1 rounded-2xl px-3 py-3">
            <Text className="text-xl font-bold">
              {t('habit.daysCount', { count: getLongestStreakInMonth() })}
            </Text>
            <Text className="text-xs text-muted-foreground">{t('habit.longestStreak')}</Text>
          </Card>
          <Card className="flex-1 rounded-2xl px-3 py-3">
            <Text className="text-xl font-bold">{completionRate}%</Text>
            <Text className="text-xs text-muted-foreground">{t('habit.completionRate')}</Text>
          </Card>
        </View>

        <Card className="mt-3 gap-3 rounded-2xl p-4">
          <View className="flex-row items-center justify-between">
            <Text className="flex-1 text-base font-semibold">
              {isCurrentMonth
                ? t('habit.monthlyStats')
                : t('habit.statsFor', {
                    month: DateTime.fromObject({ year: visibleYear, month: visibleMonth }).toFormat(
                      'MMMM yyyy'
                    ),
                  })}
            </Text>
            <IconButton icon={Share2} label={t('habit.shareMonth')} onPress={handleShareCalendar} />
          </View>
          <HabitHistory habit={habit} onClose={() => {}} onMonthChange={handleMonthChange} />
        </Card>

        {/* Hidden ViewShot for sharing - includes header */}
        <ViewShot
          ref={calendarShotRef}
          options={{ format: 'png', quality: 1 }}
          style={{ position: 'absolute', left: -9999, opacity: 0 }}
          key={`${visibleYear}-${visibleMonth}`}>
          <View className="bg-background p-4">
            <View className="mb-4 items-center">
              <Text className="text-center text-2xl font-bold">{habit.title}</Text>
              <Text className="mt-1 text-center text-sm text-muted-foreground">
                {DateTime.fromObject({ year: visibleYear, month: visibleMonth }).toFormat('MMMM yyyy')} •{' '}
                {t('habit.daysCompleted', { done: completedDays, total: totalDaysInMonth })}
              </Text>
            </View>
            <HabitHistory
              habit={habit}
              onClose={() => {}}
              initialMonth={visibleMonth}
              initialYear={visibleYear}
            />
          </View>
        </ViewShot>

        <Card className="mt-4 rounded-2xl p-4">
          <View className="mb-3 flex-row items-center justify-between">
            <View className="flex-row items-center gap-2">
              <Icon as={Target} size={16} className="text-muted-foreground" />
              <Text className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                {t('habits.weeklyTarget')}
              </Text>
            </View>
            <Text className="text-sm font-medium">
              {t('habit.daysPerWeek', { count: goalPerWeek })}
            </Text>
          </View>
          <View className="flex-row gap-1">
            {WEEKLY_GOAL_OPTIONS.map(day => (
              <Button
                key={day}
                size="sm"
                variant={goalPerWeek === day ? 'default' : 'outline'}
                className="h-10 flex-1 rounded-full px-0"
                onPress={() => changeGoal(day)}
                accessibilityLabel={t('habit.setWeeklyTarget', { count: day })}>
                <Text>{day}</Text>
              </Button>
            ))}
          </View>
        </Card>

        <Card className="mt-4 rounded-2xl p-4">
          <Text className="mb-3 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            {t('habit.color')}
          </Text>
          <View className="flex-row flex-wrap">
            {PASTEL_COLORS.map(c => (
              <Pressable
                key={c}
                onPress={() => changeColor(c)}
                accessibilityLabel={t('habit.selectColor', { color: c })}
                className={cn(
                  'mb-2.5 mr-2.5 size-8 rounded-full border border-border',
                  selectedColor === c && 'border-2 border-foreground'
                )}
                style={{ backgroundColor: c }}
              />
            ))}
          </View>
        </Card>

        <View className="mt-4 flex-row gap-3 pb-8">
          <Button variant="outline" className="flex-1 rounded-full" onPress={handleArchiveToggle}>
            <Text>{habit.archived ? t('habit.unarchive') : t('habit.archive')}</Text>
          </Button>
          <Button
            variant="outline"
            className="flex-1 rounded-full border-destructive"
            onPress={handleDelete}>
            <Icon as={Trash2} size={16} className="text-destructive" />
            <Text className="text-destructive">{t('common.delete')}</Text>
          </Button>
        </View>
      </ScrollView>
    </Screen>
  );
}
