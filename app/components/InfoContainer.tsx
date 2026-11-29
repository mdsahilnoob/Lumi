import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTaskStore } from '../store/taskStore';
import { useMemoryStore } from '../store/memoryStore';
import { formatDate } from '@/utils/commons';
import type { Task } from '@/utils/database';
import { Text } from '@/components/ui/text';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { useTranslation } from '@/utils/i18n';
import { CalendarDays, CheckCircle2, Circle, Trash2 } from '@/lib/icons';

export interface InfoMessageItem {
  title: string;
  text?: string;
  type: 'memory' | 'task';
  icon?: string;
  id?: string | number;
  status?: 'todo' | 'done';
  due_date?: string;
  reminder_date?: string;
  date?: string;
}

export interface InfoMessageProps {
  items: (InfoMessageItem | Task)[];
}

const InfoContainer: React.FC<InfoMessageProps> = ({ items }) => {
  const router = useRouter();
  const { t } = useTranslation();
  const { updateTask, deleteTask } = useTaskStore();
  const { deleteMemory } = useMemoryStore();
  const [taskStatuses, setTaskStatuses] = useState<Map<string | number, 'done' | 'todo'>>(
    new Map()
  );
  const [deletedItems, setDeletedItems] = useState<Set<string | number>>(new Set());

  const handleTaskToggle = async (id: number, currentStatus: 'todo' | 'done' = 'todo') => {
    const newStatus = currentStatus === 'done' ? 'todo' : 'done';
    try {
      await updateTask(id, { status: newStatus });
      setTaskStatuses(prev => {
        const next = new Map(prev);
        next.set(id, newStatus);
        return next;
      });
    } catch (error) {
      console.error('Failed to update task:', error);
    }
  };

  const handleDelete = async (id: string | number, type: 'memory' | 'task') => {
    try {
      if (type === 'memory') {
        await deleteMemory(Number(id));
      } else {
        await deleteTask(Number(id));
      }
      setDeletedItems(prev => new Set([...prev, id]));
    } catch (error) {
      console.error(`Failed to delete ${type}:`, error);
    }
  };

  return (
    <View className="w-full gap-2">
      {items
        .filter(item => !deletedItems.has(item.id!))
        .map((item, index) => {
          const isTask = 'type' in item && item.type === 'task';
          const isMemory = 'type' in item && item.type === 'memory';
          const currentStatus = isTask
            ? taskStatuses.get(item.id!) || item.status
            : undefined;
          const isCompleted = isTask && currentStatus === 'done';
          const itemDate = 'date' in item ? item.date : undefined;

          const content = (
            <View className="flex-1 gap-1">
              <Text
                className={
                  isCompleted
                    ? 'text-base text-muted-foreground line-through'
                    : 'text-base text-foreground'
                }>
                {item.title}
              </Text>
              {item.due_date || item.reminder_date || itemDate ? (
                <View className="flex-row flex-wrap items-center gap-3">
                  {item.due_date ? (
                    <View className="flex-row items-center gap-1">
                      <Icon as={CalendarDays} size={12} className="text-muted-foreground" />
                      <Text className="text-xs text-muted-foreground">
                        {t('common.due')}: {formatDate(item.due_date)}
                      </Text>
                    </View>
                  ) : null}
                  {item.reminder_date ? (
                    <View className="flex-row items-center gap-1">
                      <Icon as={CalendarDays} size={12} className="text-muted-foreground" />
                      <Text className="text-xs text-muted-foreground">
                        {t('common.reminder')}: {formatDate(item.reminder_date)}
                      </Text>
                    </View>
                  ) : null}
                  {itemDate ? (
                    <View className="flex-row items-center gap-1">
                      <Icon as={CalendarDays} size={12} className="text-muted-foreground" />
                      <Text className="text-xs text-muted-foreground">{formatDate(itemDate)}</Text>
                    </View>
                  ) : null}
                </View>
              ) : null}
            </View>
          );

          return (
            <View
              key={`${item.id ?? index}-${index}`}
              className="flex-row items-center gap-2 rounded-2xl border border-border bg-card p-3">
              {isMemory ? (
                <Pressable
                  className="flex-1"
                  onPress={() => {
                    router.push({
                      pathname: '/details',
                      params: { item: JSON.stringify(item) },
                    });
                  }}>
                  {content}
                </Pressable>
              ) : (
                content
              )}

              {item.id ? (
                <Button
                  testID={
                    isTask ? `toggle-item-${item.id}` : `delete-item-${item.id}`
                  }
                  variant="ghost"
                  size="icon"
                  className="rounded-full"
                  accessibilityLabel={isTask ? 'Toggle task' : 'Delete note'}
                  onPress={() =>
                    isTask
                      ? handleTaskToggle(
                          item.id as number,
                          (currentStatus as 'todo' | 'done') || 'todo'
                        )
                      : handleDelete(item.id!, 'memory')
                  }>
                  <Icon
                    as={isTask ? (isCompleted ? CheckCircle2 : Circle) : Trash2}
                    size={18}
                    className={isCompleted ? 'text-muted-foreground' : 'text-foreground'}
                  />
                </Button>
              ) : null}
            </View>
          );
        })}
    </View>
  );
};

export default InfoContainer;
