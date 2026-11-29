import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft, Target } from '@/lib/icons';
import { PASTEL_COLORS, useHabitStore } from '../store/habitStore';
import { clientTools } from '@/utils/tools';
import { Screen, ScreenHeader, SectionTitle } from '@/components/app/screen';
import { useTranslation } from '@/utils/i18n';
import { IconButton } from '@/components/app/icon-button';
import { Text } from '@/components/ui/text';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Icon } from '@/components/ui/icon';
import { cn } from '@/lib/utils';

const WEEKLY_GOAL_OPTIONS = [1, 2, 3, 4, 5, 6, 7] as const;

export default function NewHabit() {
  const router = useRouter();
  const { t } = useTranslation();
  const { refreshHabits } = useHabitStore();
  const [title, setTitle] = React.useState('');
  const [selectedColor, setSelectedColor] = React.useState<string>(PASTEL_COLORS[0]);
  const [goalPerWeek, setGoalPerWeek] = React.useState<number>(7);

  const handleCreate = async () => {
    const trimmed = title.trim();
    if (!trimmed) return;

    const result = await clientTools.addHabit({ title: trimmed, color: selectedColor });
    if (result.success && result.id) {
      await clientTools.updateHabit({
        id: result.id.toString(),
        goal_per_week: goalPerWeek,
      });
      await refreshHabits();
    }
    router.back();
  };

  return (
    <Screen>
      <ScreenHeader
        title={t('nav.newHabit')}
        left={<IconButton icon={ArrowLeft} label={t('common.back')} onPress={() => router.back()} />}
      />

      <ScrollView
        className="flex-1 px-5"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 24 }}>
        <SectionTitle className="mt-2 px-0">{t('habits.name')}</SectionTitle>
        <Input
          className="h-12 rounded-xl text-lg"
          placeholder={t('habits.namePlaceholder')}
          value={title}
          onChangeText={setTitle}
          autoFocus
          returnKeyType="done"
          onSubmitEditing={handleCreate}
        />

        <SectionTitle className="mt-6 px-0">{t('habits.color')}</SectionTitle>
        <View className="mt-1 flex-row flex-wrap gap-3">
          {PASTEL_COLORS.map(color => (
            <Pressable
              key={color}
              onPress={() => setSelectedColor(color)}
              accessibilityLabel={t('habit.selectColor', { color })}
              className={cn(
                'size-9 rounded-full border border-border',
                selectedColor === color && 'border-2 border-foreground'
              )}
              style={{ backgroundColor: color }}
            />
          ))}
        </View>

        <SectionTitle className="mt-6 px-0">{t('habits.weeklyTarget')}</SectionTitle>
        <View className="mb-3 flex-row items-center justify-between">
          <View className="flex-row items-center gap-2">
            <Icon as={Target} size={16} className="text-muted-foreground" />
            <Text className="text-sm text-muted-foreground">{t('habits.daysPerWeek')}</Text>
          </View>
          <Text className="text-sm font-medium">{t('habits.perWeek', { count: goalPerWeek })}</Text>
        </View>
        <View className="flex-row gap-1">
          {WEEKLY_GOAL_OPTIONS.map(day => (
            <Button
              key={day}
              size="sm"
              variant={goalPerWeek === day ? 'default' : 'outline'}
              className="h-10 flex-1 rounded-full px-0"
              onPress={() => setGoalPerWeek(day)}
              accessibilityLabel={t('habits.daysPerWeekA11y', { count: day })}>
              <Text>{day}</Text>
            </Button>
          ))}
        </View>
      </ScrollView>

      <View className="px-5 pb-6 pt-2">
        <Button
          size="lg"
          className="rounded-full"
          disabled={!title.trim()}
          onPress={handleCreate}>
          <Text>{t('common.create')}</Text>
        </Button>
      </View>
    </Screen>
  );
}
