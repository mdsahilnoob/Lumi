import React from 'react';
import { ScrollView, View } from 'react-native';
import { DateTime } from 'luxon';
import {
  Bell,
  BookOpen,
  CheckCircle2,
  Clock,
  Flame,
  Heart,
  Send,
  Sparkles,
  Tag,
  Target,
  User,
} from '@/lib/icons';
import type { Task } from '@/utils/database';
import { Card, CardContent } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Icon } from '@/components/ui/icon';
import { useTranslation } from '@/utils/i18n';

interface RecentTimelineProps {
  tasks: Task[];
  limit?: number;
}

const getTaskIcon = (task: Task) => {
  // Simple icon selection based on task content
  const title = task.title.toLowerCase();

  if (title.includes('call') || title.includes('phone')) return Bell;
  if (title.includes('meeting') || title.includes('meet')) return User;
  if (title.includes('email') || title.includes('message')) return Send;
  if (title.includes('buy') || title.includes('shop') || title.includes('grocery')) return Tag;
  if (title.includes('workout') || title.includes('gym') || title.includes('exercise')) return Flame;
  if (title.includes('read') || title.includes('book')) return BookOpen;
  if (title.includes('clean') || title.includes('tidy')) return Sparkles;
  if (title.includes('doctor') || title.includes('appointment')) return Heart;
  if (title.includes('work') || title.includes('project')) return Target;

  return CheckCircle2;
};

const RecentTimeline: React.FC<RecentTimelineProps> = ({ tasks, limit = 20 }) => {
  const { t } = useTranslation();
  // Group tasks by date
  const groupedTasks = React.useMemo(() => {
    const groups: { [key: string]: Task[] } = {};

    tasks.slice(0, limit).forEach(task => {
      if (task.completed_at) {
        const date = DateTime.fromISO(task.completed_at).startOf('day');
        const dateKey = date.toISODate();
        if (dateKey) {
          if (!groups[dateKey]) {
            groups[dateKey] = [];
          }
          groups[dateKey].push(task);
        }
      }
    });

    // Sort groups by date (most recent first)
    const sortedGroups = Object.keys(groups)
      .sort((a, b) => new Date(b).getTime() - new Date(a).getTime())
      .reduce((acc, key) => {
        acc[key] = groups[key];
        return acc;
      }, {} as { [key: string]: Task[] });

    return sortedGroups;
  }, [tasks, limit]);

  const formatDate = (dateString: string) => {
    const date = DateTime.fromISO(dateString);
    const now = DateTime.now();
    const diffDays = Math.floor(now.diff(date, 'days').days);

    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return date.toFormat('cccc'); // Monday, Tuesday, etc.
    return date.toFormat('MMM dd'); // Jan 15, Feb 03, etc.
  };

  const formatTime = (dateString: string) => {
    const date = DateTime.fromISO(dateString);
    return date.toFormat('h:mm a'); // 2:30 PM
  };

  if (tasks.length === 0) {
    return (
      <Card className="my-1.5 mb-6 gap-0 rounded-2xl py-0">
        <CardContent className="p-5">
          <View className="gap-1">
            <Text className="text-lg font-semibold text-foreground">{t('timeline.title')}</Text>
            <Text className="text-xs text-muted-foreground">Your completed tasks</Text>
          </View>

          <View className="items-center gap-3 py-8">
            <View className="rounded-full bg-muted p-4">
              <Icon as={Clock} size={26} className="text-muted-foreground" />
            </View>
            <Text className="text-center text-base font-medium text-muted-foreground">
              {t('timeline.empty')}
            </Text>
            <Text className="text-center text-sm text-muted-foreground">
              Your recent completions will appear here
            </Text>
          </View>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="my-1.5 mb-6 gap-0 rounded-2xl py-0">
      <CardContent className="p-5">
        <View className="gap-1">
          <Text className="text-lg font-semibold text-foreground">{t('timeline.title')}</Text>
          <Text className="text-xs text-muted-foreground">Your completed tasks</Text>
        </View>

        <ScrollView
          className="mt-4"
          style={{ maxHeight: 400 }}
          showsVerticalScrollIndicator={false}
          nestedScrollEnabled>
          {Object.entries(groupedTasks).map(([dateKey, dayTasks]) => (
            <View key={dateKey} className="mb-5">
              <View className="mb-2 flex-row items-center gap-2">
                <View className="size-2 rounded-full bg-muted" />
                <Text className="text-sm font-semibold text-foreground">
                  {formatDate(dateKey)}
                </Text>
              </View>
              <Separator className="mb-3" />

              {dayTasks.map((task, index) => (
                <View
                  key={task.id || index}
                  className="mb-2 flex-row items-center gap-3 rounded-2xl border border-border bg-background p-3">
                  <View className="size-9 items-center justify-center rounded-full bg-muted">
                    <Icon as={getTaskIcon(task)} size={16} className="text-foreground" />
                  </View>

                  <View className="flex-1 gap-0.5">
                    <Text className="text-base text-foreground">{task.title}</Text>
                    {task.description ? (
                      <Text className="text-xs text-muted-foreground" numberOfLines={1}>
                        {task.description}
                      </Text>
                    ) : null}
                  </View>

                  {task.completed_at ? (
                    <Badge variant="secondary" className="rounded-full">
                      <Text className="text-[10px]">{formatTime(task.completed_at)}</Text>
                    </Badge>
                  ) : null}
                </View>
              ))}
            </View>
          ))}

          {tasks.length > limit ? (
            <View className="gap-2 border-t border-border pt-4">
              <Progress value={(limit / tasks.length) * 100} className="h-1.5" />
              <Text className="text-center text-xs italic text-muted-foreground">
                Showing {limit} most recent tasks
              </Text>
            </View>
          ) : null}
        </ScrollView>
      </CardContent>
    </Card>
  );
};

export default RecentTimeline;
