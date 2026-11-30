import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { DateTime } from 'luxon';
import { ArrowLeft, BarChart3, Check, Clock, Copy, Pencil, Pin, PinOff, Repeat, Tag, Trash2 } from '@/lib/icons';
import { useTaskStore } from './store/taskStore';
import { useRecurringStore } from './store/recurringStore';
import { formatDate } from '@/utils/commons';
import { parseTaskInput, parseRecurringInput } from '@/utils/taskParser';
import InputContainer from './components/inputContainer';
import { Screen, ScreenHeader } from '@/components/app/screen';
import { IconButton } from '@/components/app/icon-button';
import { Card, CardContent } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Icon } from '@/components/ui/icon';
import { cn } from '@/lib/utils';
import { useAppearanceStore } from './store/appearanceStore';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { Task, RecurringReminder } from '@/utils/database';
import { useTranslation, type TranslationKey } from '@/utils/i18n';
import { parseTagInput, normalizeTag, uniqueTags } from '@/utils/search';
import { rescheduleTarget, type ReschedulePreset } from '@/utils/taskReschedule';

type TaskItem = Task & { type?: 'task' };
type TaskRecurrence = NonNullable<Task['recurrence']>;
type RepeatValue = 'none' | TaskRecurrence;
type Translate = ReturnType<typeof useTranslation>['t'];

const REPEAT_OPTIONS: { value: RepeatValue; labelKey: TranslationKey }[] = [
  { value: 'none', labelKey: 'tasks.repeatNone' },
  { value: 'daily', labelKey: 'tasks.repeatDaily' },
  { value: 'weekly', labelKey: 'tasks.repeatWeekly' },
  { value: 'monthly', labelKey: 'tasks.repeatMonthly' },
  { value: 'every_n_days', labelKey: 'tasks.repeatEveryNDays' },
];

const getRecurrenceLabel = (
  t: Translate,
  recurrence?: Task['recurrence'],
  interval?: number | null
) => {
  switch (recurrence) {
    case 'daily':
      return t('tasks.repeatDaily');
    case 'weekly':
      return t('tasks.repeatWeekly');
    case 'monthly':
      return t('tasks.repeatMonthly');
    case 'every_n_days': {
      const days = Math.max(1, interval ?? 1);
      return days === 1 ? t('tasks.everyDay') : t('tasks.everyNDays', { count: days });
    }
    default:
      return null;
  }
};

const parseInterval = (value: string) => {
  const parsed = parseInt(value, 10);
  return Number.isFinite(parsed) ? Math.max(1, parsed) : 1;
};

const TASK_EXAMPLES: { example: string; descriptionKey: TranslationKey }[] = [
  { example: '"call mom at 7pm"', descriptionKey: 'tasks.exampleTime' },
  { example: '"gym session tomorrow"', descriptionKey: 'tasks.exampleTomorrow' },
  { example: '"doctor appointment friday at 2pm"', descriptionKey: 'tasks.exampleDayTime' },
  { example: '"buy groceries"', descriptionKey: 'tasks.exampleNoTime' },
];

function RecurrenceSelector({
  value,
  onChange,
  interval,
  onIntervalChange,
}: {
  value: RepeatValue;
  onChange: (value: RepeatValue) => void;
  interval: string;
  onIntervalChange: (value: string) => void;
}) {
  const { t } = useTranslation();
  return (
    <View className="gap-2 px-1">
      <View className="flex-row items-center gap-2">
        <Icon as={Repeat} size={14} className="text-muted-foreground" />
        <Text className="text-xs font-medium text-muted-foreground">{t('tasks.repeat')}</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          className="flex-1"
          contentContainerStyle={{ gap: 6 }}>
          {REPEAT_OPTIONS.map(option => (
            <Button
              key={option.value}
              size="sm"
              variant={value === option.value ? 'default' : 'outline'}
              className="h-7 rounded-full px-3"
              accessibilityState={{ selected: value === option.value }}
              onPress={() => onChange(option.value)}>
              <Text className="text-xs">{t(option.labelKey)}</Text>
            </Button>
          ))}
        </ScrollView>
      </View>

      {value === 'every_n_days' ? (
        <View className="flex-row items-center gap-2">
          <Text className="text-xs text-muted-foreground">{t('tasks.repeatEvery')}</Text>
          <Input
            value={interval}
            onChangeText={text => onIntervalChange(text.replace(/[^0-9]/g, ''))}
            onBlur={() => onIntervalChange(String(parseInterval(interval)))}
            keyboardType="number-pad"
            className="h-8 w-16 text-center"
            placeholder="1"
            maxLength={3}
            accessibilityLabel={t('tasks.intervalA11y')}
          />
          <Text className="text-xs text-muted-foreground">{t('tasks.days')}</Text>
        </View>
      ) : null}
    </View>
  );
}

function SectionHeader({ title, count }: { title: string; count: number }) {
  return (
    <View className="mb-2 mt-5 flex-row items-center justify-between px-1">
      <Text className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
        {title}
      </Text>
      <Badge variant="secondary">
        <Text>{count}</Text>
      </Badge>
    </View>
  );
}

function TaskRow({
  task,
  onToggle,
  onEdit,
  onDelete,
  onPin,
  onReschedule,
}: {
  task: TaskItem;
  onToggle: (id: number, status: 'todo' | 'done') => void;
  onEdit: (task: TaskItem) => void;
  onDelete: (id: number) => void;
  onPin: (task: TaskItem) => void;
  onReschedule: (task: TaskItem) => void;
}) {
  const { t } = useTranslation();
  const compact = useAppearanceStore(state => state.compactMode);
  const done = task.status === 'done';
  const id = task.id;
  const dateLabel = formatDate(task.due_date || task.reminder_date || '');
  const recurrenceLabel = getRecurrenceLabel(t, task.recurrence, task.recurrence_interval);

  return (
    <View className={cn('flex-row items-start gap-3', compact ? 'p-3' : 'p-4')}>
      <View className="pt-0.5">
        <Switch
          testID={`toggle-item-${id}`}
          checked={done}
          onCheckedChange={() => {
            if (id !== undefined) onToggle(id, task.status);
          }}
          accessibilityLabel={
            done
              ? t('tasks.markNotDone', { title: task.title })
              : t('tasks.markDone', { title: task.title })
          }
        />
      </View>

      <View className="flex-1">
        <Text
          className={
            done
              ? 'text-base text-muted-foreground line-through'
              : 'text-base font-medium text-foreground'
          }>
          {task.title}
        </Text>
        <View className="mt-1 flex-row flex-wrap items-center gap-2">
          {dateLabel ? (
            <Text className="text-xs text-muted-foreground">{dateLabel}</Text>
          ) : null}
          {recurrenceLabel ? (
            <Badge variant="secondary" className="gap-1">
              <Icon as={Repeat} size={10} />
              <Text>{recurrenceLabel}</Text>
            </Badge>
          ) : null}
        </View>
        {task.tags && task.tags.length > 0 ? (
          <View className="mt-1.5 flex-row flex-wrap gap-1.5">
            {task.tags.map(tag => (
              <View key={tag} className="rounded-full bg-muted px-2 py-0.5">
                <Text className="text-[10px] text-muted-foreground">#{tag}</Text>
              </View>
            ))}
          </View>
        ) : null}
      </View>

      <View className="flex-row items-center gap-1">
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 rounded-full"
          accessibilityLabel={
            task.pinned
              ? t('tasks.unpin', { title: task.title })
              : t('tasks.pin', { title: task.title })
          }
          onPress={() => onPin(task)}>
          <Icon
            as={task.pinned ? PinOff : Pin}
            size={15}
            className={task.pinned ? 'text-foreground' : 'text-muted-foreground'}
          />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 rounded-full"
          accessibilityLabel={t('tasks.reschedule', { title: task.title })}
          onPress={() => onReschedule(task)}>
          <Icon as={Clock} size={15} className="text-muted-foreground" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 rounded-full"
          accessibilityLabel={t('tasks.editItem', { title: task.title })}
          onPress={() => onEdit(task)}>
          <Icon as={Pencil} size={16} className="text-muted-foreground" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 rounded-full"
          testID={`delete-item-${id}`}
          accessibilityLabel={t('tasks.deleteItem', { title: task.title })}
          onPress={() => {
            if (id !== undefined) onDelete(id);
          }}>
          <Icon as={Trash2} size={16} className="text-destructive" />
        </Button>
      </View>
    </View>
  );
}

function RecurringRow({
  reminder,
  checked,
  onToggle,
  onDelete,
}: {
  reminder: RecurringReminder;
  checked: boolean;
  onToggle: (id: number) => void | Promise<void>;
  onDelete: (id: number) => void | Promise<void>;
}) {
  const { t } = useTranslation();
  const compact = useAppearanceStore(state => state.compactMode);
  const id = reminder.id;

  return (
    <View className={cn('flex-row items-center gap-3', compact ? 'p-3' : 'p-4')}>
      <View className="rounded-full bg-muted p-2">
        <Icon as={Repeat} size={14} className="text-muted-foreground" />
      </View>

      <View className="flex-1">
        <View className="flex-row items-center gap-2">
          <Text className="text-base font-medium text-foreground">{reminder.title}</Text>
          {checked ? (
            <Badge variant="secondary">
              <Text>{t('tasks.skipped')}</Text>
            </Badge>
          ) : null}
        </View>
        <Text className="mt-1 text-xs text-muted-foreground">
          {t('tasks.nextReminder', {
            date: formatDate(reminder.next_occurrence ?? '') ?? '',
          })}
        </Text>
      </View>

      <View className="flex-row items-center gap-1">
        <Button
          variant={checked ? 'default' : 'outline'}
          size="icon"
          className="h-8 w-8 rounded-full"
          testID={`toggle-item-recurring-${id}`}
          accessibilityLabel={
            checked
              ? t('tasks.unskip', { title: reminder.title })
              : t('tasks.skip', { title: reminder.title })
          }
          onPress={() => {
            if (id !== undefined) onToggle(id);
          }}>
          <Icon as={Check} size={14} />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 rounded-full"
          testID={`delete-item-recurring-${id}`}
          accessibilityLabel={t('tasks.deleteItem', { title: reminder.title })}
          onPress={() => {
            if (id !== undefined) onDelete(id);
          }}>
          <Icon as={Trash2} size={16} className="text-destructive" />
        </Button>
      </View>
    </View>
  );
}

export default function Tasks() {
  const router = useRouter();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [userResponse, setUserResponse] = React.useState('');
  const [isRecording, setIsRecording] = React.useState(false);
  const [refreshing, setRefreshing] = React.useState(false);
  const { tasks, updateTask, refreshTasks, deleteTask, addTask, duplicateTask, error, clearError } =
    useTaskStore();
  const {
    reminders: recurringReminders,
    refreshReminders,
    addRecurring,
    updateRecurring,
    deleteRecurring,
    skipNext,
    error: recurringError,
    clearError: clearRecurringError,
  } = useRecurringStore();
  const [groupedTasks, setGroupedTasks] = React.useState<{ [key: string]: TaskItem[] }>({});
  const [shouldRegroup, setShouldRegroup] = React.useState(true);
  const [editingTaskId, setEditingTaskId] = React.useState<number | null>(null);
  const [editingTitle, setEditingTitle] = React.useState('');
  const [editingTags, setEditingTags] = React.useState('');
  const [editingRecurrence, setEditingRecurrence] = React.useState<RepeatValue>('none');
  const [editingInterval, setEditingInterval] = React.useState('1');
  const [newTaskRecurrence, setNewTaskRecurrence] = React.useState<RepeatValue>('none');
  const [newTaskInterval, setNewTaskInterval] = React.useState('1');
  const [selectedTag, setSelectedTag] = React.useState<string | null>(null);
  const [rescheduleTaskId, setRescheduleTaskId] = React.useState<number | null>(null);
  const [recurringSkipState, setRecurringSkipState] = React.useState<
    Record<number, { checked: boolean; originalNext: string }>
  >({});

  const availableTags = React.useMemo(
    () => uniqueTags(tasks.flatMap(task => task.tags ?? [])),
    [tasks]
  );
  const visibleTasks = React.useMemo(
    () =>
      selectedTag
        ? tasks.filter(task =>
            (task.tags ?? []).some(tag => normalizeTag(tag) === selectedTag)
          )
        : tasks,
    [tasks, selectedTag]
  );
  const pinnedTasks = React.useMemo(
    () => visibleTasks.filter(task => task.pinned),
    [visibleTasks]
  );
  const visibleReminders = selectedTag ? [] : recurringReminders;

  React.useEffect(() => {
    refreshTasks();
    refreshReminders();
  }, []);

  // Clear skip state for recurring reminders whose next occurrence has arrived
  React.useEffect(() => {
    const today = DateTime.now().startOf('day');
    const updatedSkipState = { ...recurringSkipState };
    let hasChanges = false;

    // Check each reminder that has skip state
    Object.keys(updatedSkipState).forEach(idStr => {
      const id = parseInt(idStr);
      const reminder = recurringReminders.find(r => r.id === id);

      if (reminder && updatedSkipState[id]?.checked) {
        const nextOccurrence = DateTime.fromISO(reminder.next_occurrence).startOf('day');

        // If the next occurrence is today or in the past, clear the skip state
        // This means the reminder is due again and should show as unchecked
        if (nextOccurrence <= today) {
          delete updatedSkipState[id];
          hasChanges = true;
        }
      }
    });

    if (hasChanges) {
      setRecurringSkipState(updatedSkipState);
    }
  }, [recurringReminders]);

  // Group and sort tasks when needed
  React.useEffect(() => {
    if (shouldRegroup) {
      const grouped: { [key: string]: TaskItem[] } = {};
      const today = DateTime.now().startOf('day');

      visibleTasks.forEach(task => {
        if (task.pinned) return;
        const taskDateStr = task.due_date || task.reminder_date;
        let groupKey = 'No Date';

        if (taskDateStr) {
          const taskDate = DateTime.fromISO(taskDateStr).startOf('day');
          const diffDays = Math.floor(taskDate.diff(today, 'days').days);

          if (diffDays < 0) {
            groupKey = 'Overdue';
          } else if (diffDays === 0) {
            groupKey = 'Today';
          } else if (diffDays === 1) {
            groupKey = 'Tomorrow';
          } else if (diffDays > 1 && diffDays <= 7) {
            groupKey = taskDate.toFormat('cccc'); // Day name (e.g., "Monday")
          } else {
            groupKey = taskDate.toFormat('MMM dd'); // e.g., "Jan 15"
          }
        }

        if (!grouped[groupKey]) {
          grouped[groupKey] = [];
        }
        grouped[groupKey].push(task);
      });

      // Sort tasks within each group: incomplete tasks first, completed tasks last
      Object.keys(grouped).forEach(groupKey => {
        grouped[groupKey].sort((a, b) => {
          // If one task is done and the other isn't, put the incomplete task first
          if (a.status === 'done' && b.status !== 'done') return 1;
          if (a.status !== 'done' && b.status === 'done') return -1;
          // If both have the same status, maintain original order
          return 0;
        });
      });

      setGroupedTasks(grouped);
      setShouldRegroup(false);
    }
  }, [visibleTasks, shouldRegroup]);

  const onRefresh = React.useCallback(async () => {
    setRefreshing(true);
    try {
      await refreshTasks();
      setShouldRegroup(true); // Trigger regrouping on manual refresh
    } catch (error) {
      console.error('Error refreshing tasks:', error);
    }
    setRefreshing(false);
  }, []);

  const handleSubmit = async () => {
    if (!userResponse.trim()) return; // Don't create task if no input

    const recurrence = newTaskRecurrence === 'none' ? null : newTaskRecurrence;
    const recurrenceInterval =
      recurrence === 'every_n_days' ? parseInterval(newTaskInterval) : null;

    try {
      // An explicit repeat selection wins: create a recurring task instead of
      // letting natural-language recurrence create a separate reminder.
      const recurringData = recurrence ? null : parseRecurringInput(userResponse);
      if (recurringData) {
        const res = await addRecurring(recurringData);
        if (res.success) {
          await refreshReminders();
          setUserResponse('');
          setNewTaskRecurrence('none');
          setNewTaskInterval('1');
        }
      } else {
        // Parse the user input using the utility function
        const taskData = parseTaskInput(userResponse);
        // Save the task using the store method
        const result = await addTask({
          ...taskData,
          recurrence,
          recurrence_interval: recurrenceInterval,
        });
        if (result.success) {
          await refreshTasks();
          setShouldRegroup(true); // Trigger regrouping when new task is added
          setUserResponse('');
          setNewTaskRecurrence('none');
          setNewTaskInterval('1');
        }
      }
      // Error handling is done by the store and will be shown in UI
    } catch (error) {
      console.error('Error creating task:', error);
    }
  };

  const handleTaskToggle = async (id: number, currentStatus: 'todo' | 'done') => {
    try {
      const task = tasks.find(item => item.id === id);
      const newStatus = currentStatus === 'done' ? 'todo' : 'done';
      await updateTask(id, { status: newStatus });

      // Completing a recurring task creates its next occurrence in the
      // database; refresh so the new occurrence shows up immediately.
      if (newStatus === 'done' && task?.recurrence) {
        await refreshTasks();
        setShouldRegroup(true);
      }
      // Don't trigger regrouping on other toggles - only on manual refresh
    } catch (error) {
      console.error('Failed to update task:', error);
    }
  };

  const handleTaskDelete = async (id: number) => {
    try {
      await deleteTask(id);
      setShouldRegroup(true); // Trigger regrouping after deletion
    } catch (error) {
      console.error('Failed to delete task:', error);
    }
  };

  const handleTaskUpdate = async (id: number, updates: Partial<Omit<Task, 'id'>>) => {
    try {
      await updateTask(id, updates);
    } catch (error) {
      console.error('Failed to update task:', error);
    }
  };

  const handleTaskPin = async (task: TaskItem) => {
    if (task.id === undefined) return;
    await handleTaskUpdate(task.id, { pinned: !task.pinned });
    setShouldRegroup(true);
  };

  const applyReschedule = async (preset: ReschedulePreset | 'clear') => {
    const id = rescheduleTaskId;
    if (id === null) return;

    if (preset === 'clear') {
      await handleTaskUpdate(id, { due_date: null, reminder_date: null });
    } else {
      const iso = rescheduleTarget(preset).toISO();
      await handleTaskUpdate(id, { due_date: iso, reminder_date: iso });
    }

    setRescheduleTaskId(null);
    setShouldRegroup(true);
  };

  const handleEditStart = (task: TaskItem) => {
    if (task.id === undefined) return;
    setEditingTaskId(task.id);
    setEditingTitle(task.title);
    setEditingTags((task.tags ?? []).join(', '));
    setEditingRecurrence(task.recurrence ?? 'none');
    setEditingInterval(String(task.recurrence_interval ?? 1));
  };

  const handleEditEnd = () => {
    setEditingTaskId(null);
    setEditingTitle('');
    setEditingTags('');
    setEditingRecurrence('none');
    setEditingInterval('1');
  };

  const handleSaveEdit = async () => {
    const id = editingTaskId;
    if (id === null) return;

    const nextTitle = editingTitle.trim();
    const currentTitle = tasks.find(task => task.id === id)?.title;
    const recurrence = editingRecurrence === 'none' ? null : editingRecurrence;
    const updates: Partial<Omit<Task, 'id'>> = {
      recurrence,
      recurrence_interval:
        recurrence === 'every_n_days' ? parseInterval(editingInterval) : null,
      tags: parseTagInput(editingTags),
    };

    if (nextTitle && nextTitle !== currentTitle) {
      updates.title = nextTitle;
    }

    await handleTaskUpdate(id, updates);
    handleEditEnd();
  };

  const handleDuplicate = async () => {
    const id = editingTaskId;
    if (id === null) return;
    await duplicateTask(id);
    handleEditEnd();
    setShouldRegroup(true);
  };

  // Build a map of section keys to their actual dates for proper sorting
  const today = DateTime.now().startOf('day');
  const sectionDates: { [key: string]: DateTime | null } = {};

  Object.keys(groupedTasks).forEach(sectionKey => {
    if (sectionKey === 'Overdue') {
      sectionDates[sectionKey] = today.minus({ days: 1000 }); // Will be sorted first
    } else if (sectionKey === 'Today') {
      sectionDates[sectionKey] = today;
    } else if (sectionKey === 'Tomorrow') {
      sectionDates[sectionKey] = today.plus({ days: 1 });
    } else if (sectionKey === 'No Date') {
      sectionDates[sectionKey] = null; // Will be sorted last
    } else {
      // For day names and specific dates, find the actual date from the first task in that group
      const firstTask = groupedTasks[sectionKey]?.[0];
      if (firstTask) {
        const taskDateStr = firstTask.due_date || firstTask.reminder_date;
        sectionDates[sectionKey] = taskDateStr
          ? DateTime.fromISO(taskDateStr).startOf('day')
          : null;
      }
    }
  });

  const sortedSections = Object.keys(groupedTasks).sort((a, b) => {
    const dateA = sectionDates[a];
    const dateB = sectionDates[b];

    // No Date sections go to the end
    if (!dateA && !dateB) return 0;
    if (!dateA) return 1;
    if (!dateB) return -1;

    // Sort by actual date
    return dateA.toMillis() - dateB.toMillis();
  });

  const hasNoItems = visibleTasks.length === 0 && visibleReminders.length === 0;

  const sectionLabel = (key: string) => {
    const labels: Record<string, TranslationKey> = {
      Overdue: 'common.overdue',
      Today: 'common.today',
      Tomorrow: 'common.tomorrow',
      'No Date': 'common.noDate',
      Recurring: 'common.recurring',
    };
    return labels[key] ? t(labels[key]) : key;
  };

  return (
    <Screen>
      <ScreenHeader
        title={t('nav.tasks')}
        left={
          <IconButton
            icon={ArrowLeft}
            label={t('common.back')}
            onPress={() => router.push('/')}
          />
        }
        right={
          <IconButton
            icon={BarChart3}
            label={t('nav.taskHistory')}
            onPress={() => router.push('/task-history')}
          />
        }
      />

      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View className="flex-1 px-5">
          {error || recurringError ? (
            <View className="gap-2 pt-2">
              {error ? (
                <View className="flex-row items-center justify-between gap-3 rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3">
                  <Text className="flex-1 text-sm text-destructive">{error}</Text>
                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-full border-destructive/30"
                    onPress={() => clearError()}>
                    <Text className="text-destructive">{t('tasks.dismiss')}</Text>
                  </Button>
                </View>
              ) : null}
              {recurringError ? (
                <View className="flex-row items-center justify-between gap-3 rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3">
                  <Text className="flex-1 text-sm text-destructive">{recurringError}</Text>
                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-full border-destructive/30"
                    onPress={() => clearRecurringError()}>
                    <Text className="text-destructive">{t('tasks.dismiss')}</Text>
                  </Button>
                </View>
              ) : null}
            </View>
          ) : null}

          {availableTags.length > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ flexGrow: 0 }}
              contentContainerStyle={{ gap: 8, paddingTop: 10, paddingBottom: 4 }}>
              <Button
                size="sm"
                variant={selectedTag === null ? 'default' : 'outline'}
                className="h-8 rounded-full px-3"
                onPress={() => {
                  setSelectedTag(null);
                  setShouldRegroup(true);
                }}>
                <Text>{t('search.all')}</Text>
              </Button>
              {availableTags.map(tag => (
                <Button
                  key={tag}
                  size="sm"
                  variant={selectedTag === tag ? 'default' : 'outline'}
                  className="h-8 rounded-full px-3"
                  onPress={() => {
                    setSelectedTag(selectedTag === tag ? null : tag);
                    setShouldRegroup(true);
                  }}>
                  <Icon as={Tag} size={12} />
                  <Text>{tag}</Text>
                </Button>
              ))}
            </ScrollView>
          ) : null}

          <ScrollView
            className="flex-1"
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="interactive"
            contentContainerStyle={{ paddingBottom: 16 }}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#71717a" />
            }>
            {hasNoItems && !selectedTag ? (
              <Card className="mt-2 rounded-2xl">
                <CardContent className="gap-5 p-5">
                  <Text className="text-lg font-semibold">
                    {t('tasks.naturalLanguage')}
                  </Text>

                  <View className="gap-4">
                    {TASK_EXAMPLES.map(item => (
                      <View key={item.example} className="gap-0.5">
                        <Text className="text-sm italic text-foreground">{item.example}</Text>
                        <Text className="text-xs text-muted-foreground">
                          {t(item.descriptionKey)}
                        </Text>
                      </View>
                    ))}
                  </View>
                </CardContent>
              </Card>
            ) : null}

            {selectedTag && visibleTasks.length === 0 ? (
              <Card className="mt-2 rounded-2xl">
                <CardContent className="p-5">
                  <Text className="text-sm text-muted-foreground">
                    {t('tasks.noTagMatches', { tag: selectedTag })}
                  </Text>
                </CardContent>
              </Card>
            ) : null}

            {pinnedTasks.length > 0 ? (
              <View>
                <SectionHeader title={t('tasks.pinned')} count={pinnedTasks.length} />
                <Card className="gap-0 rounded-2xl py-0">
                  <CardContent className="p-0">
                    {pinnedTasks.map((task, index) => (
                      <React.Fragment key={`pinned-${task.id}`}>
                        {index > 0 ? <Separator /> : null}
                        <TaskRow
                          task={task}
                          onToggle={handleTaskToggle}
                          onEdit={handleEditStart}
                          onDelete={handleTaskDelete}
                          onPin={handleTaskPin}
                          onReschedule={current => setRescheduleTaskId(current.id ?? null)}
                        />
                      </React.Fragment>
                    ))}
                  </CardContent>
                </Card>
              </View>
            ) : null}

            {sortedSections.map((sectionKey, sectionIndex) => {
              const sectionTasks = groupedTasks[sectionKey] ?? [];
              if (sectionTasks.length === 0) return null;

              return (
                <View key={sectionKey} className={sectionIndex === 0 ? 'mt-1' : undefined}>
                  <SectionHeader title={sectionLabel(sectionKey)} count={sectionTasks.length} />
                  <Card className="gap-0 rounded-2xl py-0">
                    <CardContent className="p-0">
                      {sectionTasks.map((cachedTask, index) => {
                        // Get current task data from store for real-time status updates
                        const currentTask =
                          tasks.find(task => task.id === cachedTask.id) || cachedTask;

                        return (
                          <React.Fragment key={`${cachedTask.id}-${sectionKey}-${index}`}>
                            {index > 0 ? <Separator /> : null}
                            <TaskRow
                              task={currentTask}
                              onToggle={handleTaskToggle}
                              onEdit={handleEditStart}
                              onDelete={handleTaskDelete}
                              onPin={handleTaskPin}
                              onReschedule={current => setRescheduleTaskId(current.id ?? null)}
                            />
                          </React.Fragment>
                        );
                      })}
                    </CardContent>
                  </Card>
                </View>
              );
            })}

            {visibleReminders.length > 0 ? (
              <View className={visibleTasks.length === 0 ? 'mt-1' : undefined}>
                <SectionHeader title={t('common.recurring')} count={visibleReminders.length} />
                <Card className="gap-0 rounded-2xl py-0">
                  <CardContent className="p-0">
                    {visibleReminders.map((reminder, index) => {
                      const id = reminder.id;
                      if (id === undefined) return null;

                      return (
                        <React.Fragment key={id}>
                          {index > 0 ? <Separator /> : null}
                          <RecurringRow
                            reminder={reminder}
                            checked={!!recurringSkipState[id]?.checked}
                            onToggle={async reminderId => {
                              const current = recurringSkipState[reminderId];
                              if (!current || !current.checked) {
                                // First time check: record original and skip once
                                const originalNext = reminder.next_occurrence;
                                setRecurringSkipState(prev => ({
                                  ...prev,
                                  [reminderId]: { checked: true, originalNext },
                                }));
                                await skipNext(reminderId);
                                await refreshReminders();
                              } else {
                                // Uncheck: revert to original next occurrence
                                const originalNext = current.originalNext;
                                await updateRecurring(reminderId, {
                                  next_occurrence: originalNext,
                                });
                                await refreshReminders();
                                setRecurringSkipState(prev => {
                                  const copy = { ...prev };
                                  delete copy[reminderId];
                                  return copy;
                                });
                              }
                            }}
                            onDelete={async reminderId => {
                              await deleteRecurring(reminderId);
                              await refreshReminders();
                              setRecurringSkipState(prev => {
                                const copy = { ...prev };
                                delete copy[reminderId];
                                return copy;
                              });
                            }}
                          />
                        </React.Fragment>
                      );
                    })}
                  </CardContent>
                </Card>
              </View>
            ) : null}
          </ScrollView>

          {/* Only show InputContainer when not editing any task */}
          {editingTaskId === null ? (
            <View
              className="gap-2 pt-2"
              style={{ paddingBottom: Math.max(insets.bottom, 12) }}>
              <RecurrenceSelector
                value={newTaskRecurrence}
                onChange={setNewTaskRecurrence}
                interval={newTaskInterval}
                onIntervalChange={setNewTaskInterval}
              />
              <InputContainer
                userResponse={userResponse}
                setUserResponse={setUserResponse}
                handleSubmit={handleSubmit}
                isRecording={isRecording}
                setIsRecording={setIsRecording}
                onlyRecording={false}
                placeholder={t('tasks.addPlaceholder')}
                containerStyle={{ marginBottom: 0 }}
              />
            </View>
          ) : null}
        </View>
      </KeyboardAvoidingView>

      <Dialog
        open={editingTaskId !== null}
        onOpenChange={open => {
          if (!open) handleEditEnd();
        }}>
        <DialogContent className="rounded-2xl">
          <DialogHeader>
            <DialogTitle>{t('tasks.editTitle')}</DialogTitle>
            <DialogDescription>{t('tasks.editDescription')}</DialogDescription>
          </DialogHeader>

          <Input
            value={editingTitle}
            onChangeText={setEditingTitle}
            placeholder={t('tasks.titlePlaceholder')}
            autoFocus
            returnKeyType="done"
            onSubmitEditing={handleSaveEdit}
          />

          <Input
            value={editingTags}
            onChangeText={setEditingTags}
            placeholder={t('tags.placeholder')}
            autoCapitalize="none"
            returnKeyType="done"
          />

          <RecurrenceSelector
            value={editingRecurrence}
            onChange={setEditingRecurrence}
            interval={editingInterval}
            onIntervalChange={setEditingInterval}
          />

          <DialogFooter>
            <Button variant="outline" onPress={handleDuplicate}>
              <Icon as={Copy} size={14} />
              <Text>{t('tasks.duplicate')}</Text>
            </Button>
            <Button variant="outline" onPress={handleEditEnd}>
              <Text>{t('common.cancel')}</Text>
            </Button>
            <Button onPress={handleSaveEdit} className="rounded-full">
              <Text>{t('common.save')}</Text>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={rescheduleTaskId !== null}
        onOpenChange={open => {
          if (!open) setRescheduleTaskId(null);
        }}>
        <DialogContent className="rounded-2xl">
          <DialogHeader>
            <DialogTitle>{t('tasks.rescheduleTitle')}</DialogTitle>
          </DialogHeader>
          <View className="gap-2">
            <Button variant="outline" onPress={() => applyReschedule('tonight')}>
              <Text>{t('tasks.tonight')}</Text>
            </Button>
            <Button variant="outline" onPress={() => applyReschedule('tomorrow')}>
              <Text>{t('tasks.tomorrowMorning')}</Text>
            </Button>
            <Button variant="outline" onPress={() => applyReschedule('nextWeek')}>
              <Text>{t('tasks.nextWeek')}</Text>
            </Button>
            <Button variant="ghost" onPress={() => applyReschedule('clear')}>
              <Text className="text-destructive">{t('tasks.clearDate')}</Text>
            </Button>
          </View>
        </DialogContent>
      </Dialog>
    </Screen>
  );
}
