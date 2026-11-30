import React from 'react';
import { RefreshControl, ScrollView, View, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { BarChart3, ChevronLeft, Clock, Trash2 } from '@/lib/icons';
import { clientTools } from '@/utils/tools';
import type { Task } from '@/utils/database';
import { DateTime } from 'luxon';
import { useTaskStore } from './store/taskStore';
import {
  EmptyState,
  Screen,
  ScreenHeader,
  SectionTitle,
} from '@/components/app/screen';
import { IconButton } from '@/components/app/icon-button';
import { Card, CardContent } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Icon } from '@/components/ui/icon';
import { useTranslation, type TranslationKey } from '@/utils/i18n';

type TimeRange = 'weekly' | 'monthly' | 'yearly';

const TIME_RANGES: { value: TimeRange; labelKey: TranslationKey }[] = [
  { value: 'weekly', labelKey: 'history.weekly' },
  { value: 'monthly', labelKey: 'history.monthly' },
  { value: 'yearly', labelKey: 'history.yearly' },
];

export default function TaskHistory() {
  const router = useRouter();
  const { t } = useTranslation();
  const { refreshTasks } = useTaskStore();
  const [refreshing, setRefreshing] = React.useState(false);
  const [tasks, setTasks] = React.useState<Task[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [timeRange, setTimeRange] = React.useState<TimeRange>('weekly');

  const loadTaskHistory = React.useCallback(async () => {
    try {
      setLoading(true);
      // Load all data at once (1 year)
      const result = await clientTools.getTaskHistory(365);
      if (result.success && result.tasks) {
        setTasks(result.tasks);
      }
    } catch (error) {
      console.error('Error loading task history:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  const onRefresh = React.useCallback(async () => {
    setRefreshing(true);
    await loadTaskHistory();
    setRefreshing(false);
  }, [loadTaskHistory]);

  React.useEffect(() => {
    loadTaskHistory();
  }, [loadTaskHistory]);

  const handleClearCompleted = () => {
    Alert.alert(t('history.clearTitle'), t('history.clearMessage'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('history.clearAction'),
        style: 'destructive',
        onPress: async () => {
          const result = await clientTools.clearCompletedTasks();
          if (result.success) {
            await refreshTasks();
            await loadTaskHistory();
          }
        },
      },
    ]);
  };

  // Aggregate tasks by time period
  const chartData = React.useMemo(() => {
    if (!tasks.length) return [];

    const now = DateTime.now();
    const dataPoints: { label: string; count: number; date: DateTime }[] = [];

    if (timeRange === 'weekly') {
      // Last 7 days
      for (let i = 6; i >= 0; i--) {
        const date = now.minus({ days: i }).startOf('day');
        const count = tasks.filter(task => {
          if (!task.completed_at) return false;
          const completedDate = DateTime.fromISO(task.completed_at).startOf('day');
          return completedDate.equals(date);
        }).length;

        dataPoints.push({
          label: date.toFormat('ccc'), // Mon, Tue, etc
          count,
          date,
        });
      }
    } else if (timeRange === 'monthly') {
      // Last 4 weeks
      for (let i = 3; i >= 0; i--) {
        const weekStart = now.minus({ weeks: i }).startOf('week');
        const weekEnd = weekStart.endOf('week');
        const count = tasks.filter(task => {
          if (!task.completed_at) return false;
          const completedDate = DateTime.fromISO(task.completed_at);
          return completedDate >= weekStart && completedDate <= weekEnd;
        }).length;

        dataPoints.push({
          label: `W${weekStart.weekNumber}`,
          count,
          date: weekStart,
        });
      }
    } else {
      // Last 12 months
      for (let i = 11; i >= 0; i--) {
        const monthStart = now.minus({ months: i }).startOf('month');
        const monthEnd = monthStart.endOf('month');
        const count = tasks.filter(task => {
          if (!task.completed_at) return false;
          const completedDate = DateTime.fromISO(task.completed_at);
          return completedDate >= monthStart && completedDate <= monthEnd;
        }).length;

        dataPoints.push({
          label: monthStart.toFormat('MMM'), // Jan, Feb, etc
          count,
          date: monthStart,
        });
      }
    }

    return dataPoints;
  }, [tasks, timeRange]);

  const maxCount = Math.max(...chartData.map(d => d.count), 1);
  const totalCompleted = chartData.reduce((sum, d) => sum + d.count, 0);
  const avgPerPeriod = chartData.length > 0 ? (totalCompleted / chartData.length).toFixed(1) : '0';
  const avgLabel =
    timeRange === 'weekly'
      ? t('history.avgDay')
      : timeRange === 'monthly'
        ? t('history.avgWeek')
        : t('history.avgMonth');
  const rangeLabel =
    timeRange === 'weekly'
      ? t('history.last7Days')
      : timeRange === 'monthly'
        ? t('history.last4Weeks')
        : t('history.last12Months');

  const header = (
    <ScreenHeader
      title={t('nav.taskHistory')}
      subtitle={t('history.subtitle')}
      left={<IconButton icon={ChevronLeft} label={t('common.back')} onPress={() => router.back()} />}
      right={
        tasks.length > 0 ? (
          <IconButton
            icon={Trash2}
            label={t('history.clearAction')}
            onPress={handleClearCompleted}
          />
        ) : undefined
      }
    />
  );

  if (loading) {
    return (
      <Screen>
        {header}

        <View className="flex-1 items-center justify-center gap-3 px-8 py-16">
          <View className="rounded-full bg-muted p-4">
            <Icon as={Clock} size={26} className="text-muted-foreground" />
          </View>
          <Text className="text-sm text-muted-foreground">{t('history.loading')}</Text>
        </View>
      </Screen>
    );
  }

  if (tasks.length === 0) {
    return (
      <Screen>
        {header}
        <EmptyState
          icon={BarChart3}
          title={t('history.empty')}
          description={t('history.emptyDescription')}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      {header}

      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#71717a" />
        }
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }}>
        {/* Time Range Selector */}
        <View className="flex-row rounded-full border border-border bg-muted p-1">
          {TIME_RANGES.map(range => (
            <Button
              key={range.value}
              size="sm"
              variant={timeRange === range.value ? 'default' : 'ghost'}
              className="flex-1 rounded-full"
              onPress={() => setTimeRange(range.value)}>
              <Text>{t(range.labelKey)}</Text>
            </Button>
          ))}
        </View>

        {/* Stats */}
        <View className="mt-5 flex-row gap-3">
          <Card className="flex-1 gap-0 rounded-2xl py-0">
            <CardContent className="items-center gap-1 p-4">
              <Text className="text-2xl font-bold text-foreground">{totalCompleted}</Text>
              <Text className="text-[10px] uppercase tracking-widest text-muted-foreground">
                {t('history.totalTasks')}
              </Text>
            </CardContent>
          </Card>

          <Card className="flex-1 gap-0 rounded-2xl py-0">
            <CardContent className="items-center gap-1 p-4">
              <Text className="text-2xl font-bold text-foreground">{avgPerPeriod}</Text>
              <Text className="text-[10px] uppercase tracking-widest text-muted-foreground">
                {avgLabel}
              </Text>
            </CardContent>
          </Card>
        </View>

        {/* Chart */}
        <SectionTitle>{t('history.tasksCompleted')}</SectionTitle>
        <Card className="gap-0 rounded-2xl py-0">
          <CardContent className="p-4">
            <View className="flex-row items-center justify-between gap-2">
              <Text className="text-sm text-muted-foreground">{rangeLabel}</Text>
              <Badge variant="secondary" className="rounded-full">
                <Text>{t('history.completed', { count: totalCompleted })}</Text>
              </Badge>
            </View>

            <Separator className="my-3" />

            <View className="gap-3">
              {chartData.map((point, index) => (
                <View key={index} className="gap-1.5">
                  <View className="flex-row items-center justify-between">
                    <Text className="text-xs text-muted-foreground">{point.label}</Text>
                    <Text className="text-xs font-medium text-foreground">{point.count}</Text>
                  </View>
                  <Progress
                    value={maxCount > 0 ? (point.count / maxCount) * 100 : 0}
                    className="h-2"
                  />
                </View>
              ))}
            </View>
          </CardContent>
        </Card>
      </ScrollView>
    </Screen>
  );
}
