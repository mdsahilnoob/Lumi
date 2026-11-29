import React from 'react';
import { ScrollView, View } from 'react-native';
import { DateTime } from 'luxon';
import Share from 'react-native-share';
import ViewShot from 'react-native-view-shot';
import { Award, BookOpen, Flame, ListTodo, Share2, TrendingUp, Trophy } from '@/lib/icons';
import { Screen, ScreenHeader } from '@/components/app/screen';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { useTaskStore } from './store/taskStore';
import { useHabitStore } from './store/habitStore';
import { useReflectionStore } from './store/reflectionStore';
import { useTranslation } from '@/utils/i18n';

const startOfWindow = () => DateTime.now().startOf('day').minus({ days: 6 });

const bestStreak = (completions: Record<string, boolean>) => {
  const days = Object.keys(completions)
    .filter(day => completions[day])
    .sort();
  if (days.length === 0) return 0;

  let best = 1;
  let current = 1;
  for (let i = 1; i < days.length; i++) {
    const previous = DateTime.fromISO(days[i - 1]);
    const day = DateTime.fromISO(days[i]);
    if (day.diff(previous, 'days').days === 1) {
      current += 1;
      best = Math.max(best, current);
    } else {
      current = 1;
    }
  }
  return best;
};

export default function WeeklyReviewScreen() {
  const shotRef = React.useRef<ViewShot>(null);
  const { tasks, refreshTasks } = useTaskStore();
  const { habits, refreshHabits } = useHabitStore();
  const { reflections, refreshReflections } = useReflectionStore();
  const { t } = useTranslation();

  React.useEffect(() => {
    refreshTasks();
    refreshHabits();
    refreshReflections();
  }, []);

  const start = startOfWindow();
  const completedTasks = tasks.filter(
    task => task.completed_at && DateTime.fromISO(task.completed_at) >= start
  ).length;

  const weekDays = Array.from({ length: 7 }, (_, index) =>
    start.plus({ days: index }).toISODate()
  );
  const habitCheckIns = habits.reduce(
    (total, habit) => total + weekDays.filter(day => habit.completions[day!]).length,
    0
  );
  const habitRate = habits.length ? Math.round((habitCheckIns / (habits.length * 7)) * 100) : 0;
  const topStreak = habits.reduce((best, habit) => Math.max(best, bestStreak(habit.completions)), 0);

  const weekReflections = reflections.filter(
    reflection => DateTime.fromISO(reflection.date) >= start
  ).length;

  const summary =
    `${t('weekly.summaryTitle')}\n` +
    `${t('weekly.summaryTasks', { count: completedTasks })}\n` +
    `${t('weekly.summaryHabits', { count: habitCheckIns, rate: habitRate })}\n` +
    `${t('weekly.summaryStreak', { count: topStreak })}\n` +
    `${t('weekly.summaryReflections', { count: weekReflections })}`;

  const share = async () => {
    try {
      const uri = await shotRef.current?.capture?.();
      if (uri) {
        await Share.open({ url: uri, message: summary, type: 'image/png' });
      } else {
        await Share.open({ message: summary });
      }
    } catch (error: any) {
      if (error?.message !== 'User did not share') {
        console.error('Error sharing weekly review:', error);
      }
    }
  };

  return (
    <Screen>
      <ScreenHeader
        title={t('nav.weekly')}
        subtitle={`${start.toFormat('MMM d')} – ${DateTime.now().toFormat('MMM d')}`}
        right={
          <Button size="sm" className="rounded-full" onPress={share}>
            <Icon as={Share2} size={14} />
            <Text>{t('weekly.share')}</Text>
          </Button>
        }
      />

      <ScrollView
        className="flex-1 px-5"
        contentContainerStyle={{ gap: 12, paddingBottom: 32 }}>
        <ViewShot ref={shotRef} options={{ format: 'png', quality: 1 }}>
          <View className="gap-3">
            <Card className="rounded-2xl">
              <CardHeader className="pb-2">
                <CardTitle>{t('weekly.thisWeek')}</CardTitle>
              </CardHeader>
              <CardContent className="gap-4">
                <View className="flex-row items-center gap-3">
                  <View className="rounded-xl bg-muted p-2.5">
                    <Icon as={ListTodo} size={18} />
                  </View>
                  <View className="flex-1">
                    <Text className="text-2xl font-semibold">{completedTasks}</Text>
                    <Text className="text-xs text-muted-foreground">{t('weekly.tasksCompleted')}</Text>
                  </View>
                </View>

                <Separator />

                <View className="flex-row items-center gap-3">
                  <View className="rounded-xl bg-muted p-2.5">
                    <Icon as={Flame} size={18} />
                  </View>
                  <View className="flex-1">
                    <Text className="text-2xl font-semibold">{habitCheckIns}</Text>
                    <Text className="text-xs text-muted-foreground">{t('weekly.habitCheckins')}</Text>
                  </View>
                  <Text className="text-sm text-muted-foreground">{habitRate}%</Text>
                </View>
                <Progress value={habitRate} className="h-2" />

                <Separator />

                <View className="flex-row items-center gap-3">
                  <View className="rounded-xl bg-muted p-2.5">
                    <Icon as={Trophy} size={18} />
                  </View>
                  <View className="flex-1">
                    <Text className="text-2xl font-semibold">{topStreak}</Text>
                    <Text className="text-xs text-muted-foreground">{t('weekly.bestStreak')}</Text>
                  </View>
                </View>

                <View className="flex-row items-center gap-3">
                  <View className="rounded-xl bg-muted p-2.5">
                    <Icon as={BookOpen} size={18} />
                  </View>
                  <View className="flex-1">
                    <Text className="text-2xl font-semibold">{weekReflections}</Text>
                    <Text className="text-xs text-muted-foreground">{t('weekly.reflections')}</Text>
                  </View>
                </View>
              </CardContent>
            </Card>

            <Card className="rounded-2xl border-dashed">
              <CardContent className="flex-row items-center gap-3 p-4">
                <Icon as={Award} size={20} className="text-muted-foreground" />
                <Text className="flex-1 text-sm text-muted-foreground">
                  {completedTasks > 0 || habitCheckIns > 0
                    ? t('weekly.momentum')
                    : t('weekly.freshStart')}
                </Text>
                <Icon as={TrendingUp} size={18} className="text-muted-foreground" />
              </CardContent>
            </Card>
          </View>
        </ViewShot>
      </ScrollView>
    </Screen>
  );
}
