import {
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  LayoutAnimation,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  UIManager,
  View,
} from 'react-native';
import React from 'react';
import { useRouter } from 'expo-router';
import { ArrowLeft, ArrowUpDown, Archive, BarChart3, ChevronDown, ChevronUp, Flame, Plus, Target, Trophy } from '@/lib/icons';
import { useHabitStore } from './store/habitStore';
import { useAppearanceStore } from './store/appearanceStore';
import { useTranslation } from '@/utils/i18n';
import type { Habit } from '@/utils/database';
import { DateTime } from 'luxon';
import { isHabitAtRisk } from '@/utils/habitInsights';
import { clientTools } from '@/utils/tools';
import { Screen, ScreenHeader, EmptyState } from '@/components/app/screen';
import { IconButton } from '@/components/app/icon-button';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Icon } from '@/components/ui/icon';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

// Enable LayoutAnimation for Android
if (Platform.OS === 'android') {
  if (UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
  }
}

export default function Habits() {
  const router = useRouter();
  const { t } = useTranslation();
  const compact = useAppearanceStore(state => state.compactMode);
  const [refreshing, setRefreshing] = React.useState(false);
  const [expandedHabitId, setExpandedHabitId] = React.useState<number | null>(null);
  const [editingHabitId, setEditingHabitId] = React.useState<number | null>(null);
  const [editHabitTitle, setEditHabitTitle] = React.useState('');
  const [colorPickerForHabitId, setColorPickerForHabitId] = React.useState<number | null>(null);
  const [settingsModalHabitId, setSettingsModalHabitId] = React.useState<number | null>(null);
  const [showArchivedModal, setShowArchivedModal] = React.useState(false);
  const [isReorderMode, setIsReorderMode] = React.useState(false);
  const [reorderedHabits, setReorderedHabits] = React.useState<Habit[]>([]);
  const [editInModal, setEditInModal] = React.useState(false);
  const [modalEditTitle, setModalEditTitle] = React.useState('');
  const scrollViewRef = React.useRef<React.ComponentRef<typeof ScrollView>>(null);
  const {
    habits,
    archivedHabits,
    updateHabitProgress,
    refreshHabits,
    getWeekProgress,
    addHabit,
    deleteHabit,
    updateHabitColor,
    archiveHabit,
    unarchiveHabit,
    reorderHabits,
    refreshArchivedHabits,
  } = useHabitStore();

  const onRefresh = React.useCallback(async () => {
    setRefreshing(true);
    try {
      await refreshHabits();
    } catch (error) {
      console.error('Error refreshing streaks:', error);
    }
    setRefreshing(false);
  }, []);

  React.useEffect(() => {
    refreshHabits();
    refreshArchivedHabits();
  }, []);

  // Handle keyboard dismiss for edit mode
  React.useEffect(() => {
    if (!editingHabitId) return;

    const keyboardDidHideListener = Keyboard.addListener('keyboardDidHide', () => {
      setTimeout(() => {
        handleSaveEdit();
      }, 100);
    });

    return () => {
      keyboardDidHideListener.remove();
    };
  }, [editingHabitId, editHabitTitle]);

  const toggleExpand = (habitId: number) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpandedHabitId(expandedHabitId === habitId ? null : habitId);
  };

  const ProgressCircles = ({
    habit,
    onDayPress,
  }: {
    habit: Habit;
    onDayPress: (date: string) => void;
  }) => {
    const days = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
    const progress = getWeekProgress(habit);
    const todayISO = DateTime.now().toISODate();

    // Get array of ISO date strings for current week starting from Monday
    const weekDates = React.useMemo(() => {
      const now = DateTime.now();
      const monday = now.startOf('week'); // Luxon uses Monday as start of week by default
      return Array.from({ length: 7 }, (_, i) => monday.plus({ days: i }).toISODate() || '');
    }, []);

    return (
      <View className="flex-row justify-between p-0.5">
        {days.map((day, index) => {
          const isToday = weekDates[index] === todayISO;
          const isDone = progress[index];

          return (
            <View key={index} className="items-center">
              <Text
                className={cn(
                  'mb-1 text-xs text-muted-foreground',
                  isToday && !isDone && 'font-semibold text-foreground'
                )}>
                {day}
              </Text>
              <Pressable
                onPress={() => onDayPress(weekDates[index])}
                accessibilityLabel={`Toggle ${weekDates[index]}`}
                className={cn(
                  'size-9 rounded-full border border-border bg-background',
                  isToday && !isDone && 'border-2 border-primary'
                )}
                style={isDone ? { backgroundColor: habit.color } : undefined}
              />
            </View>
          );
        })}
      </View>
    );
  };

  const handleDayPress = (habit: Habit, date: string) => {
    if (habit.id !== undefined) {
      updateHabitProgress(habit.id.toString(), date);
    }
  };

  const handleDeleteHabit = async (habitId: number, habitTitle: string) => {
    Alert.alert(
      t('habit.deleteTitle'),
      t('habit.deleteMessage', { title: habitTitle }),
      [
        {
          text: t('common.cancel'),
          style: 'cancel',
        },
        {
          text: t('common.delete'),
          style: 'destructive',
          onPress: async () => {
            await deleteHabit(habitId.toString());
            refreshHabits();
          },
        },
      ]
    );
  };

  const handleEditHabit = (habitId: number, currentTitle: string) => {
    setEditingHabitId(habitId);
    setEditHabitTitle(currentTitle);
  };

  const handleSaveEdit = async () => {
    if (!editingHabitId || !editHabitTitle.trim()) {
      setEditingHabitId(null);
      return;
    }

    try {
      const result = await clientTools.updateHabit({
        id: editingHabitId.toString(),
        title: editHabitTitle.trim(),
      });

      if (result.success) {
        await refreshHabits();
      }
    } catch (error) {
      console.error('Error updating streak:', error);
    }

    setEditingHabitId(null);
    setEditHabitTitle('');
  };

  const handleCancelEdit = () => {
    setEditingHabitId(null);
    setEditHabitTitle('');
  };

  const handleOutsidePress = () => {
    if (editingHabitId !== null) {
      Keyboard.dismiss();
    }
  };

  const handleArchiveHabit = async (habitId: number) => {
    await archiveHabit(habitId.toString());
    setSettingsModalHabitId(null);
    setExpandedHabitId(null);
    refreshHabits();
  };

  const handleUnarchiveHabit = async (habitId: number) => {
    await unarchiveHabit(habitId.toString());
    refreshArchivedHabits();
  };

  const handleOpenArchivedModal = async () => {
    await refreshArchivedHabits();
    setShowArchivedModal(true);
  };

  const handleEnterReorderMode = () => {
    setIsReorderMode(true);
    setReorderedHabits([...habits]);
    setExpandedHabitId(null);
  };

  const handleExitReorderMode = () => {
    setIsReorderMode(false);
    setReorderedHabits([]);
  };

  const handleSaveReorder = async () => {
    await reorderHabits(reorderedHabits);
    setIsReorderMode(false);
    setReorderedHabits([]);
  };

  const moveHabitUp = (index: number) => {
    if (index === 0) return;
    const newHabits = [...reorderedHabits];
    [newHabits[index - 1], newHabits[index]] = [newHabits[index], newHabits[index - 1]];
    setReorderedHabits(newHabits);
  };

  const moveHabitDown = (index: number) => {
    if (index === reorderedHabits.length - 1) return;
    const newHabits = [...reorderedHabits];
    [newHabits[index], newHabits[index + 1]] = [newHabits[index + 1], newHabits[index]];
    setReorderedHabits(newHabits);
  };

  const handleSaveModalEdit = async () => {
    if (!settingsModalHabitId || !modalEditTitle.trim()) {
      setEditInModal(false);
      return;
    }

    try {
      const result = await clientTools.updateHabit({
        id: settingsModalHabitId.toString(),
        title: modalEditTitle.trim(),
      });

      if (result.success) {
        await refreshHabits();
      }
    } catch (error) {
      console.error('Error updating streak:', error);
    }

    setEditInModal(false);
    setSettingsModalHabitId(null);
  };

  const getWeeklyGoalProgress = (habit: Habit) => {
    const completed = getWeekProgress(habit).filter(Boolean).length;
    const goal = Math.min(7, Math.max(1, habit.goal_per_week ?? 7));

    return {
      completed,
      goal,
      percent: Math.min(100, Math.round((completed / goal) * 100)),
      reached: completed >= goal,
    };
  };

  return (
    <Screen>
      <ScreenHeader
        title={t('nav.habits')}
        left={
          <IconButton icon={ArrowLeft} label="Back" onPress={() => router.push('/')} />
        }
        right={
          isReorderMode ? (
            <Button
              size="sm"
              variant="ghost"
              className="rounded-full"
              onPress={handleSaveReorder}>
              <Text>{t('common.done')}</Text>
            </Button>
          ) : (
            <>
              <IconButton icon={ArrowUpDown} label={t('habits.reorder')} onPress={handleEnterReorderMode} />
              <IconButton
                icon={BarChart3}
                label={t('habits.analysisA11y')}
                onPress={() => router.push('/habits-analysis')}
              />
            </>
          )
        }
      />

      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}>
        <Pressable
          onPress={handleOutsidePress}
          disabled={editingHabitId === null}
          className="flex-1 px-5 pt-2">
          <ScrollView
            ref={scrollViewRef}
            className="flex-1"
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#71717a" />
            }
            contentContainerStyle={{ paddingBottom: 40 }}>
            {habits.length === 0 && (
              <EmptyState
                icon={Flame}
                title={t('habits.emptyTitle')}
                description={t('habits.emptyDescription')}
              />
            )}

            {isReorderMode ? (
              // Reorder Mode
              reorderedHabits.map((habit, index) => (
                <Card
                  key={habit.id}
                  className="mb-3 flex-row items-center justify-between gap-2 rounded-2xl p-4">
                  <Text className="flex-1 text-base" numberOfLines={1}>
                    {habit.title}
                  </Text>
                  <View className="flex-row items-center gap-1">
                    <Button
                      size="icon"
                      variant="ghost"
                      className="rounded-full"
                      disabled={index === 0}
                      onPress={() => moveHabitUp(index)}
                      accessibilityLabel={t('habits.moveUp', { title: habit.title })}>
                      <Icon as={ChevronUp} size={22} />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="rounded-full"
                      disabled={index === reorderedHabits.length - 1}
                      onPress={() => moveHabitDown(index)}
                      accessibilityLabel={t('habits.moveDown', { title: habit.title })}>
                      <Icon as={ChevronDown} size={22} />
                    </Button>
                  </View>
                </Card>
              ))
            ) : (
              // Normal Mode
              habits.map(habit => {
                const weekly = getWeeklyGoalProgress(habit);
                const atRisk = isHabitAtRisk(weekly.completed, weekly.goal);

                return (
                  <Card key={habit.id} className={cn('mb-4 gap-3 rounded-2xl', compact ? 'p-3' : 'p-4')}>
                    <Pressable
                      onPress={() => habit.id && !isReorderMode && router.push(`/habit/${habit.id}`)}
                      disabled={isReorderMode}
                      className="flex-row items-center justify-between">
                      <Text className="flex-1 text-2xl" numberOfLines={1}>
                        {habit.title}
                      </Text>
                    </Pressable>

                    <View className="gap-1.5">
                      <View className="flex-row items-center justify-between">
                        <View className="flex-row items-center gap-1.5">
                          <Icon
                            as={weekly.reached ? Trophy : Target}
                            size={14}
                            className="text-muted-foreground"
                          />
                          <Text className="text-xs text-muted-foreground">
                            {t('habits.thisWeek', {
                              done: weekly.completed,
                              goal: weekly.goal,
                            })}
                          </Text>
                        </View>
                        <Text className="text-xs font-medium text-muted-foreground">
                          {weekly.percent}%
                        </Text>
                      </View>
                      {atRisk ? (
                        <Text className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-destructive">
                          {t('habits.atRisk')}
                        </Text>
                      ) : null}
                      <Progress value={weekly.percent} className="h-1.5" />
                    </View>

                    <ProgressCircles habit={habit} onDayPress={date => handleDayPress(habit, date)} />
                  </Card>
                );
              })
            )}

            {/* View Archived Button */}
            {!isReorderMode && (
              <Button
                variant="outline"
                className="mt-1 rounded-full opacity-60"
                onPress={handleOpenArchivedModal}>
                <Icon as={Archive} size={18} />
                <Text>{t('habits.viewArchived', { count: archivedHabits.length })}</Text>
              </Button>
            )}

            {/* Add Habit Icon at the end */}
            {!isReorderMode && (
              <View className="mt-2 items-center opacity-40">
                <Button
                  size="icon"
                  variant="ghost"
                  className="size-14 rounded-full"
                  onPress={() => router.push('/habits/new')}
                  accessibilityLabel={t('habits.new')}>
                  <Icon as={Plus} size={32} />
                </Button>
              </View>
            )}
          </ScrollView>
        </Pressable>
      </KeyboardAvoidingView>

      {/* Archived Habits Modal */}
      <Dialog open={showArchivedModal} onOpenChange={setShowArchivedModal}>
        <DialogContent className="gap-4 rounded-2xl">
          <DialogHeader>
            <DialogTitle>{t('habits.archivedTitle')}</DialogTitle>
          </DialogHeader>

          <ScrollView className="max-h-96">
            {archivedHabits.length === 0 ? (
              <Text className="py-6 text-center text-sm text-muted-foreground">
                {t('habits.noArchived')}
              </Text>
            ) : (
              archivedHabits.map(habit => (
                <View
                  key={habit.id}
                  className="flex-row items-center justify-between gap-3 border-b border-border py-3">
                  <Text className="flex-1 text-base">{habit.title}</Text>
                  <Button
                    size="sm"
                    variant="secondary"
                    className="rounded-full"
                    onPress={() => habit.id && handleUnarchiveHabit(habit.id)}>
                    <Text>{t('habit.unarchive')}</Text>
                  </Button>
                </View>
              ))
            )}
          </ScrollView>
        </DialogContent>
      </Dialog>
    </Screen>
  );
}
