import React from 'react';
import { View, Dimensions, Alert } from 'react-native';
import { DateTime } from 'luxon';
import { useColorScheme } from 'nativewind';
import { getResponsiveSize } from '@/utils/responsive';
import type { Habit } from '@/utils/database';
import Share from 'react-native-share';
import ViewShot from 'react-native-view-shot';
import { BarChart3, CheckCircle2, Flame, Share2, Trophy } from '@/lib/icons';
import { EmptyState } from '@/components/app/screen';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { THEME } from '@/lib/theme';
import { useTranslation } from '@/utils/i18n';

type HeatmapViewMode = 'stripes' | 'blend' | 'dots' | 'intensity';

interface HabitHeatmapProps {
  habits: Habit[];
  selectedHabits: number[];
  viewMode?: HeatmapViewMode;
}

interface DayData {
  date: string;
  count: number;
  total: number;
  intensity: number;
  habitColors: string[];
}

type TimePeriod = '7d' | '1m' | '6m';

const HABIT_COLOR = '#FFB3BA'; // The pinkish color used for habits

export const HabitHeatmap: React.FC<HabitHeatmapProps> = ({
  habits,
  selectedHabits,
  viewMode = 'stripes',
}) => {
  const { colorScheme } = useColorScheme();
  const { t } = useTranslation();
  const palette = THEME[colorScheme === 'dark' ? 'dark' : 'light'];
  const [selectedPeriod, setSelectedPeriod] = React.useState<TimePeriod>('1m');
  const screenWidth = Dimensions.get('window').width;
  const heatmapShotRef = React.useRef<ViewShot>(null);

  // Calculate cell size based on screen width and period
  const getCellSize = (period: TimePeriod) => {
    let maxCells = 31; // Default for 1 month
    if (period === '7d') maxCells = 7;
    else if (period === '6m') maxCells = 180;

    if (period === '7d') {
      return Math.min(getResponsiveSize(42), (screenWidth + 420) / Math.min(maxCells, 30));
    } else {
      return Math.min(getResponsiveSize(50), (screenWidth + 500) / Math.min(maxCells, 30));
    }
  };

  const cellSize = getCellSize(selectedPeriod);
  const cellGap = getResponsiveSize(1);
  const dotSize = Math.max(4, Math.floor(cellSize / 5));

  // Generate data based on selected period
  const generateHeatmapData = React.useMemo(() => {
    const endDate = DateTime.now();
    let startDate: DateTime;

    switch (selectedPeriod) {
      case '7d':
        startDate = endDate.minus({ days: 6 });
        break;
      case '1m':
        startDate = endDate.minus({ days: 29 });
        break;
      case '6m':
        startDate = endDate.minus({ days: 179 });
        break;
    }

    const data: DayData[] = [];

    // Get filtered habits
    const filteredHabits = habits.filter(habit => selectedHabits.includes(habit.id!));

    let currentDate = startDate;
    while (currentDate <= endDate) {
      const dateStr = currentDate.toISODate() || '';

      // Count completions for this date across selected habits
      let completedCount = 0;
      const habitColors: string[] = [];

      filteredHabits.forEach(habit => {
        if (habit.completions[dateStr]) {
          completedCount++;
          habitColors.push(habit.color);
        }
      });

      const totalHabits = filteredHabits.length;
      const intensity = totalHabits > 0 ? completedCount / totalHabits : 0;

      data.push({
        date: dateStr,
        count: completedCount,
        total: totalHabits,
        intensity,
        habitColors,
      });

      currentDate = currentDate.plus({ days: 1 });
    }

    return data;
  }, [habits, selectedHabits, selectedPeriod]);

  // Group data by rows for horizontal layout
  const getHeatmapRows = () => {
    const rows: DayData[][] = [];
    const itemsPerRow = Math.floor((screenWidth - 80) / (cellSize + cellGap));

    for (let i = 0; i < generateHeatmapData.length; i += itemsPerRow) {
      rows.push(generateHeatmapData.slice(i, i + itemsPerRow));
    }

    return rows;
  };

  const getIntensityColor = (day: DayData) => {
    if (day.intensity === 0) return palette.background;

    // Always use the pinkish habit color with intensity-based opacity
    const opacity = Math.min(0.4 + day.intensity * 0.8, 1);
    const hex = Math.round(opacity * 255)
      .toString(16)
      .padStart(2, '0');
    return HABIT_COLOR + hex;
  };

  const hexToRgb = (hex: string) => {
    const cleaned = hex.replace('#', '');
    const r = parseInt(cleaned.substring(0, 2), 16);
    const g = parseInt(cleaned.substring(2, 4), 16);
    const b = parseInt(cleaned.substring(4, 6), 16);
    return { r, g, b };
  };

  const getBlendedRgba = (colorsHex: string[], alpha: number) => {
    if (colorsHex.length === 0) return `rgba(0,0,0,0)`;
    const rgbs = colorsHex.map(hexToRgb);
    const avgR = Math.round(rgbs.reduce((sum, c) => sum + c.r, 0) / rgbs.length);
    const avgG = Math.round(rgbs.reduce((sum, c) => sum + c.g, 0) / rgbs.length);
    const avgB = Math.round(rgbs.reduce((sum, c) => sum + c.b, 0) / rgbs.length);
    return `rgba(${avgR}, ${avgG}, ${avgB}, ${alpha})`;
  };

  const timePeriods = [
    { key: '7d' as TimePeriod, label: '7 Days' },
    { key: '1m' as TimePeriod, label: '1 Month' },
    { key: '6m' as TimePeriod, label: '6 Months' },
  ];

  // Calculate stats
  const totalDays = generateHeatmapData.length;
  const completedDays = generateHeatmapData.filter(day => day.count > 0).length;
  const currentStreak = React.useMemo(() => {
    let streak = 0;
    for (let i = generateHeatmapData.length - 1; i >= 0; i--) {
      if (generateHeatmapData[i].count > 0) {
        streak++;
      } else {
        break;
      }
    }
    return streak;
  }, [generateHeatmapData]);

  const longestStreak = React.useMemo(() => {
    let maxStreak = 0;
    let currentStreak = 0;

    generateHeatmapData.forEach(day => {
      if (day.count > 0) {
        currentStreak++;
        maxStreak = Math.max(maxStreak, currentStreak);
      } else {
        currentStreak = 0;
      }
    });

    return maxStreak;
  }, [generateHeatmapData]);

  const captureHeatmap = async (): Promise<string | null> => {
    try {
      if (heatmapShotRef.current) {
        const uri = await heatmapShotRef.current.capture();
        return uri;
      }
      return null;
    } catch (error) {
      console.error('Error capturing heatmap:', error);
      Alert.alert('Error', 'Failed to capture heatmap image');
      return null;
    }
  };

  const handleShareHeatmap = async () => {
    try {
      const uri = await captureHeatmap();
      if (!uri) return;

      await Share.open({
        url: uri,
        message: `My habit activity - ${completedDays}/${totalDays} days active!`,
        title: 'Share Habit Activity',
      });
    } catch (error: any) {
      console.error('Error sharing heatmap:', error);
      // User cancelled the share dialog, don't show error
      if (error?.message !== 'User did not share') {
        console.error('Error sharing heatmap:', error);
      }
    }
  };

  const getPeriodLabel = () => {
    switch (selectedPeriod) {
      case '7d':
        return '7 Days';
      case '1m':
        return '1 Month';
      case '6m':
        return '6 Months';
    }
  };

  const getViewModeLabel = () => {
    switch (viewMode) {
      case 'stripes':
        return 'Stripes';
      case 'blend':
        return 'Blend';
      case 'dots':
        return 'Dots';
      case 'intensity':
        return 'Intensity';
    }
  };

  const renderHeatmapGrid = () => (
    <View className="items-center justify-center">
      {getHeatmapRows().map((row, rowIndex) => (
        <View
          key={rowIndex}
          className="flex-row items-center justify-center"
          style={{ marginBottom: cellGap }}>
          {row.map((day, dayIndex) => {
            const hasCompletions = day.count > 0;
            const limitedColors = day.habitColors.slice(0, 4);
            const cellStyle = { width: cellSize, height: cellSize, marginRight: cellGap };

            if (!hasCompletions) {
              return (
                <View
                  key={`${rowIndex}-${dayIndex}`}
                  className="rounded-sm border border-border"
                  style={[cellStyle, { backgroundColor: palette.background }]}
                />
              );
            }

            if (viewMode === 'intensity') {
              return (
                <View
                  key={`${rowIndex}-${dayIndex}`}
                  className="rounded-sm border border-border"
                  style={[cellStyle, { backgroundColor: getIntensityColor(day) }]}
                />
              );
            }

            if (viewMode === 'blend') {
              const opacity = Math.min(0.4 + day.intensity * 0.8, 1);
              const bg = getBlendedRgba(day.habitColors, opacity);
              return (
                <View
                  key={`${rowIndex}-${dayIndex}`}
                  className="rounded-sm border border-border"
                  style={[cellStyle, { backgroundColor: bg }]}
                />
              );
            }

            if (viewMode === 'dots') {
              return (
                <View
                  key={`${rowIndex}-${dayIndex}`}
                  className="rounded-sm border border-border"
                  style={[cellStyle, { backgroundColor: palette.background }]}>
                  <View
                    className="h-full w-full flex-row items-center justify-center"
                    style={{ gap: getResponsiveSize(2) }}>
                    {limitedColors.map((c, idx) => (
                      <View
                        key={idx}
                        className="rounded-sm border border-border"
                        style={{ width: dotSize, height: dotSize, backgroundColor: c }}
                      />
                    ))}
                  </View>
                </View>
              );
            }

            // stripes (default)
            return (
              <View
                key={`${rowIndex}-${dayIndex}`}
                className="rounded-sm border border-border"
                style={[cellStyle, { backgroundColor: palette.background }]}>
                <View className="h-full w-full flex-row overflow-hidden rounded-sm">
                  {limitedColors.map((c, idx) => (
                    <View key={idx} className="flex-1" style={{ backgroundColor: c }} />
                  ))}
                </View>
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );

  const renderLegend = () =>
    viewMode === 'intensity' ? (
      <View className="mt-3 flex-row items-center justify-center gap-1">
        <Text className="mx-1.5 text-[10px] text-muted-foreground">Less</Text>
        <View
          className="mx-0.5 size-2 rounded-sm border border-border"
          style={{ backgroundColor: palette.background }}
        />
        <View
          className="mx-0.5 size-2 rounded-sm border border-border"
          style={{ backgroundColor: HABIT_COLOR + '4D' }}
        />
        <View
          className="mx-0.5 size-2 rounded-sm border border-border"
          style={{ backgroundColor: HABIT_COLOR + '80' }}
        />
        <View
          className="mx-0.5 size-2 rounded-sm border border-border"
          style={{ backgroundColor: HABIT_COLOR + 'B3' }}
        />
        <View
          className="mx-0.5 size-2 rounded-sm border border-border"
          style={{ backgroundColor: HABIT_COLOR }}
        />
        <Text className="mx-1.5 text-[10px] text-muted-foreground">More</Text>
      </View>
    ) : (
      <View className="mt-3 flex-row flex-wrap items-center justify-center gap-2">
        {habits
          .filter(h => selectedHabits.includes(h.id!))
          .map(habit => (
            <View key={habit.id} className="max-w-[48%] flex-row items-center gap-1.5">
              <View
                className="size-3 rounded-sm border border-border"
                style={{ backgroundColor: habit.color }}
              />
              <Text className="shrink text-xs" numberOfLines={1}>
                {habit.title}
              </Text>
            </View>
          ))}
      </View>
    );

  const renderStats = () => (
    <View className="flex-row flex-wrap gap-2">
      <Card className="min-w-[47%] flex-1 items-center gap-1 rounded-2xl px-3 py-3">
        <Icon as={CheckCircle2} size={getResponsiveSize(28)} color={HABIT_COLOR} />
        <Text className="text-xl font-bold">{completedDays}</Text>
        <Text className="text-center text-sm text-muted-foreground">Days Active</Text>
      </Card>

      <Card className="min-w-[47%] flex-1 items-center gap-1 rounded-2xl px-3 py-3">
        <Icon as={Flame} size={getResponsiveSize(28)} color={HABIT_COLOR} />
        <Text className="text-xl font-bold">{currentStreak}</Text>
        <Text className="text-center text-sm text-muted-foreground">Current Streak</Text>
      </Card>

      <Card className="min-w-[47%] flex-1 items-center gap-1 rounded-2xl px-3 py-3">
        <Icon as={Trophy} size={getResponsiveSize(28)} color={HABIT_COLOR} />
        <Text className="text-xl font-bold">{longestStreak}</Text>
        <Text className="text-center text-sm text-muted-foreground">Longest Streak</Text>
      </Card>

      <Card className="min-w-[47%] flex-1 items-center gap-1 rounded-2xl px-3 py-3">
        <Icon as={BarChart3} size={getResponsiveSize(28)} color={HABIT_COLOR} />
        <Text className="text-xl font-bold">
          {Math.round((completedDays / totalDays) * 100)}%
        </Text>
        <Text className="text-center text-sm text-muted-foreground">Activity Rate</Text>
      </Card>
    </View>
  );

  if (selectedHabits.length === 0) {
    return (
      <View className="gap-3">
        <Card className="min-h-40 justify-center rounded-2xl p-0">
          <EmptyState icon={BarChart3} title={t('heatmap.empty')} />
        </Card>
      </View>
    );
  }

  return (
    <View className="gap-3">
      {/* Heatmap Card */}
      <Card className="gap-3 rounded-2xl p-4">
        <View className="flex-row items-center justify-between">
          <Text className="text-base font-semibold">{t('heatmap.title')}</Text>
          <Button
            size="icon"
            variant="ghost"
            className="rounded-full"
            onPress={handleShareHeatmap}
            accessibilityLabel="Share heatmap">
            <Icon as={Share2} size={getResponsiveSize(20)} />
          </Button>
        </View>

        {/* Time Period Selector */}
        <View className="flex-row rounded-full bg-muted p-1">
          {timePeriods.map(period => (
            <Button
              key={period.key}
              size="sm"
              variant={selectedPeriod === period.key ? 'default' : 'ghost'}
              className="flex-1 rounded-full"
              onPress={() => setSelectedPeriod(period.key)}>
              <Text>{period.label}</Text>
            </Button>
          ))}
        </View>

        <View className="items-center">
          {renderHeatmapGrid()}
          {renderLegend()}
        </View>
      </Card>

      {/* Stats Cards */}
      {renderStats()}

      {/* Hidden ViewShot for sharing - includes header */}
      <ViewShot
        ref={heatmapShotRef}
        options={{ format: 'png', quality: 1 }}
        style={{ position: 'absolute', left: -9999, opacity: 0 }}>
        <View className="bg-background p-4">
          <View className="mb-4 items-center">
            <Text className="text-center text-2xl font-bold">Streaks</Text>
            <Text className="mt-1 text-center text-sm text-muted-foreground">
              {getPeriodLabel()} • {getViewModeLabel()} • {completedDays}/{totalDays} days active
            </Text>
          </View>

          {/* Heatmap */}
          <Card className="mb-3 gap-3 rounded-2xl p-4">
            <View className="items-center">
              {renderHeatmapGrid()}
              {renderLegend()}
            </View>
          </Card>

          {/* Stats Grid */}
          {renderStats()}
        </View>
      </ViewShot>
    </View>
  );
};
