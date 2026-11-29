import React from 'react';
import { View } from 'react-native';
import { DateTime } from 'luxon';
import { BarChart3, Calendar, Clock, Flame } from '@/lib/icons';
import type { Task } from '@/utils/database';
import { Card, CardContent } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Icon } from '@/components/ui/icon';
import { cn } from '@/lib/utils';
import { useTranslation, type TranslationKey } from '@/utils/i18n';

type TimeKey = 'morning' | 'afternoon' | 'evening' | 'night';

const DAY_KEYS: TranslationKey[] = [
  'day.mon',
  'day.tue',
  'day.wed',
  'day.thu',
  'day.fri',
  'day.sat',
  'day.sun',
];

const TIME_KEYS: Record<TimeKey, TranslationKey> = {
  morning: 'time.morning',
  afternoon: 'time.afternoon',
  evening: 'time.evening',
  night: 'time.night',
};

interface ProductivityPatternsProps {
  tasks: Task[];
}

const ProductivityPatterns: React.FC<ProductivityPatternsProps> = ({ tasks }) => {
  const { t } = useTranslation();
  // Analyze productivity patterns
  const patterns = React.useMemo(() => {
    const dayOfWeek = Array(7).fill(0); // Mon-Sun
    const timeOfDay = { morning: 0, afternoon: 0, evening: 0, night: 0 };
    const dailyCompletions: { [key: string]: number } = {};

    tasks.forEach(task => {
      if (task.completed_at) {
        const date = DateTime.fromISO(task.completed_at);

        // Day of week (0 = Monday, 6 = Sunday)
        dayOfWeek[date.weekday - 1]++;

        // Time of day
        const hour = date.hour;
        if (hour >= 6 && hour < 12) timeOfDay.morning++;
        else if (hour >= 12 && hour < 17) timeOfDay.afternoon++;
        else if (hour >= 17 && hour < 22) timeOfDay.evening++;
        else timeOfDay.night++;

        // Daily completions for streak calculation
        const dateKey = date.toISODate();
        if (dateKey) {
          dailyCompletions[dateKey] = (dailyCompletions[dateKey] || 0) + 1;
        }
      }
    });

    // Calculate current streak
    let currentStreak = 0;
    const today = DateTime.now();
    for (let i = 0; i < 30; i++) {
      const checkDate = today.minus({ days: i }).toISODate();
      if (checkDate && dailyCompletions[checkDate]) {
        currentStreak++;
      } else {
        break;
      }
    }

    // Find best day
    const bestDayIndex = dayOfWeek.indexOf(Math.max(...dayOfWeek));

    // Find best time
    const bestTimeKey = Object.keys(timeOfDay).reduce((a, b) =>
      timeOfDay[a as TimeKey] > timeOfDay[b as TimeKey] ? a : b
    ) as TimeKey;

    return {
      dayOfWeek,
      timeOfDay,
      currentStreak,
      bestDayIndex,
      bestTimeKey,
      totalTasks: tasks.length,
      avgPerDay: tasks.length > 0 ? (tasks.length / 30).toFixed(1) : '0',
    };
  }, [tasks]);

  const maxDayCount = Math.max(...patterns.dayOfWeek, 1);

  if (patterns.totalTasks === 0) {
    return (
      <Card className="my-1.5 mb-6 gap-0 rounded-2xl py-0">
        <CardContent className="p-5">
          <View className="gap-1">
            <Text className="text-lg font-semibold text-foreground">{t('historyChart.title')}</Text>
            <Text className="text-xs text-muted-foreground">{t('historyChart.last30Days')}</Text>
          </View>

          <View className="items-center gap-3 py-8">
            <View className="rounded-full bg-muted p-4">
              <Icon as={BarChart3} size={26} className="text-muted-foreground" />
            </View>
            <Text className="text-center text-base font-medium text-muted-foreground">
              {t('historyChart.empty')}
            </Text>
            <Text className="text-center text-sm text-muted-foreground">
              {t('historyChart.emptyHint')}
            </Text>
          </View>
        </CardContent>
      </Card>
    );
  }

  // Find best time info
  const bestTimeCount = patterns.timeOfDay[patterns.bestTimeKey];

  return (
    <Card className="my-1.5 mb-6 gap-0 rounded-2xl py-0">
      <CardContent className="gap-5 p-5">
        <View className="gap-1">
          <View className="flex-row items-center justify-between gap-2">
            <Text className="text-lg font-semibold text-foreground">{t('historyChart.title')}</Text>
            <Badge variant="secondary" className="rounded-full">
              <Icon as={Flame} size={10} className="text-muted-foreground" />
              <Text>{t('historyChart.dayStreak', { count: patterns.currentStreak })}</Text>
            </Badge>
          </View>
          <Text className="text-xs text-muted-foreground">{t('historyChart.last30Days')}</Text>
        </View>

        {/* Overview Stats */}
        <View className="flex-row justify-between">
          <View className="flex-1 items-center gap-1">
            <Text className="text-2xl font-bold text-foreground">{patterns.totalTasks}</Text>
            <Text className="text-center text-[10px] text-muted-foreground">
              {t('historyChart.totalTasks')}
            </Text>
          </View>
          <View className="flex-1 items-center gap-1">
            <Text className="text-2xl font-bold text-foreground">{patterns.avgPerDay}</Text>
            <Text className="text-center text-[10px] text-muted-foreground">
              {t('historyChart.avgPerDay')}
            </Text>
          </View>
          <View className="flex-1 items-center gap-1">
            <Text className="text-2xl font-bold text-foreground">{patterns.currentStreak}</Text>
            <Text className="text-center text-[10px] text-muted-foreground">
              {t('historyChart.currentStreak')}
            </Text>
          </View>
        </View>

        <Separator />

        {/* Days of Week Chart */}
        <View className="gap-2">
          <Text className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            {t('historyChart.daysOfWeek')}
          </Text>
          {patterns.dayOfWeek.map((count, index) => (
            <View key={index} className="flex-row items-center gap-3">
              <Text className="w-8 text-xs text-muted-foreground">{t(DAY_KEYS[index])}</Text>
              <View className="flex-1">
                <Progress
                  value={maxDayCount > 0 ? (count / maxDayCount) * 100 : 0}
                  className="h-2"
                />
              </View>
              <Text className="w-5 text-right text-xs text-muted-foreground">{count}</Text>
            </View>
          ))}
        </View>

        <Separator />

        {/* Time of Day */}
        <View className="gap-2">
          <Text className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            {t('historyChart.timeOfDay')}
          </Text>
          <View className="flex-row gap-2">
            {Object.entries(patterns.timeOfDay).map(([time, count]) => {
              const isActive = time === patterns.bestTimeKey;

              return (
                <View
                  key={time}
                  className={cn(
                    'flex-1 items-center gap-0.5 rounded-2xl border border-border p-3',
                    isActive ? 'bg-muted' : 'bg-background'
                  )}>
                  <Text className="text-lg font-bold text-foreground">{count}</Text>
                  <Text className="text-[10px] text-muted-foreground">
                    {t(TIME_KEYS[time as TimeKey])}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>

        <Separator />

        {/* Key Insights */}
        <View className="flex-row gap-3">
          <View className="flex-1 items-center gap-2 rounded-2xl border border-border bg-background p-4">
            <Icon as={Calendar} size={20} className="text-foreground" />
            <Text className="text-base font-semibold text-foreground">
              {t(DAY_KEYS[patterns.bestDayIndex])}
            </Text>
            <Text className="text-center text-[10px] text-muted-foreground">
              {t('historyChart.mostProductiveDay')}
            </Text>
          </View>

          <View className="flex-1 items-center gap-2 rounded-2xl border border-border bg-background p-4">
            <Icon as={Clock} size={20} className="text-foreground" />
            <Text className="text-base font-semibold text-foreground">
              {t(TIME_KEYS[patterns.bestTimeKey])}
            </Text>
            <Text className="text-center text-[10px] text-muted-foreground">
              {t('historyChart.bestTime', { count: bestTimeCount })}
            </Text>
          </View>
        </View>
      </CardContent>
    </Card>
  );
};

export default ProductivityPatterns;
