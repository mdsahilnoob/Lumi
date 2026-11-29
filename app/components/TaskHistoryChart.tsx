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
import { useTranslation } from '@/utils/i18n';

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
    const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const bestDayIndex = dayOfWeek.indexOf(Math.max(...dayOfWeek));
    const bestDay = dayNames[bestDayIndex];

    // Find best time
    const timeLabels = {
      morning: 'Morning',
      afternoon: 'Afternoon',
      evening: 'Evening',
      night: 'Night',
    };
    const bestTimeKey = Object.keys(timeOfDay).reduce((a, b) =>
      timeOfDay[a as keyof typeof timeOfDay] > timeOfDay[b as keyof typeof timeOfDay] ? a : b
    ) as keyof typeof timeOfDay;
    const bestTime = timeLabels[bestTimeKey];

    return {
      dayOfWeek,
      timeOfDay,
      currentStreak,
      bestDay,
      bestTime,
      dayNames,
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
            <Text className="text-xs text-muted-foreground">Last 30 days</Text>
          </View>

          <View className="items-center gap-3 py-8">
            <View className="rounded-full bg-muted p-4">
              <Icon as={BarChart3} size={26} className="text-muted-foreground" />
            </View>
            <Text className="text-center text-base font-medium text-muted-foreground">
              {t('historyChart.empty')}
            </Text>
            <Text className="text-center text-sm text-muted-foreground">
              Complete some tasks to see when you're most productive
            </Text>
          </View>
        </CardContent>
      </Card>
    );
  }

  // Find best time info
  const bestTimeCount =
    patterns.timeOfDay[patterns.bestTime.toLowerCase() as keyof typeof patterns.timeOfDay];

  return (
    <Card className="my-1.5 mb-6 gap-0 rounded-2xl py-0">
      <CardContent className="gap-5 p-5">
        <View className="gap-1">
          <View className="flex-row items-center justify-between gap-2">
            <Text className="text-lg font-semibold text-foreground">{t('historyChart.title')}</Text>
            <Badge variant="secondary" className="rounded-full">
              <Icon as={Flame} size={10} className="text-muted-foreground" />
              <Text>{patterns.currentStreak} day streak</Text>
            </Badge>
          </View>
          <Text className="text-xs text-muted-foreground">Last 30 days</Text>
        </View>

        {/* Overview Stats */}
        <View className="flex-row justify-between">
          <View className="flex-1 items-center gap-1">
            <Text className="text-2xl font-bold text-foreground">{patterns.totalTasks}</Text>
            <Text className="text-center text-[10px] text-muted-foreground">Total Tasks</Text>
          </View>
          <View className="flex-1 items-center gap-1">
            <Text className="text-2xl font-bold text-foreground">{patterns.avgPerDay}</Text>
            <Text className="text-center text-[10px] text-muted-foreground">Avg/Day</Text>
          </View>
          <View className="flex-1 items-center gap-1">
            <Text className="text-2xl font-bold text-foreground">{patterns.currentStreak}</Text>
            <Text className="text-center text-[10px] text-muted-foreground">Current Streak</Text>
          </View>
        </View>

        <Separator />

        {/* Days of Week Chart */}
        <View className="gap-2">
          <Text className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            Days of the Week
          </Text>
          {patterns.dayOfWeek.map((count, index) => (
            <View key={index} className="flex-row items-center gap-3">
              <Text className="w-8 text-xs text-muted-foreground">{patterns.dayNames[index]}</Text>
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
            Time of Day
          </Text>
          <View className="flex-row gap-2">
            {Object.entries(patterns.timeOfDay).map(([time, count]) => {
              const isActive = time === patterns.bestTime.toLowerCase();
              const timeLabels = {
                morning: 'Morning',
                afternoon: 'Afternoon',
                evening: 'Evening',
                night: 'Night',
              };

              return (
                <View
                  key={time}
                  className={cn(
                    'flex-1 items-center gap-0.5 rounded-2xl border border-border p-3',
                    isActive ? 'bg-muted' : 'bg-background'
                  )}>
                  <Text className="text-lg font-bold text-foreground">{count}</Text>
                  <Text className="text-[10px] text-muted-foreground">
                    {timeLabels[time as keyof typeof timeLabels]}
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
            <Text className="text-base font-semibold text-foreground">{patterns.bestDay}</Text>
            <Text className="text-center text-[10px] text-muted-foreground">
              Most Productive Day
            </Text>
          </View>

          <View className="flex-1 items-center gap-2 rounded-2xl border border-border bg-background p-4">
            <Icon as={Clock} size={20} className="text-foreground" />
            <Text className="text-base font-semibold text-foreground">{patterns.bestTime}</Text>
            <Text className="text-center text-[10px] text-muted-foreground">
              Best Time ({bestTimeCount} tasks)
            </Text>
          </View>
        </View>
      </CardContent>
    </Card>
  );
};

export default ProductivityPatterns;
