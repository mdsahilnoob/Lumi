import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { DateTime } from 'luxon';
import type { LucideIcon } from 'lucide-react-native';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Circle,
  CircleAlert,
  Moon,
  RefreshCw,
  Sparkles,
  Sun,
} from '@/lib/icons';
import { useReflectionStore } from './store/reflectionStore';
import type { Reflection } from '@/utils/database';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { Screen, ScreenHeader, EmptyState, SectionTitle } from '@/components/app/screen';
import { IconButton } from '@/components/app/icon-button';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { useTranslation, type TranslationKey } from '@/utils/i18n';

type MoodKey = 'bright' | 'calm' | 'reflective' | 'heavy' | 'neutral';
type EnergyLevel = 'low' | 'medium' | 'high';

const POSITIVE_WORDS = [
  'joy',
  'happy',
  'excited',
  'love',
  'grateful',
  'grace',
  'proud',
  'sun',
  'light',
  'smile',
  'good',
  'win',
  'progress',
  'fun',
  'peaceful',
  'delight',
];

const HEAVY_WORDS = [
  'tired',
  'sad',
  'lonely',
  'stress',
  'anxious',
  'angry',
  'frustrated',
  'overwhelmed',
  'cry',
  'pain',
  'stuck',
  'lost',
  'worried',
  'fear',
];

const CALM_WORDS = [
  'calm',
  'slow',
  'still',
  'quiet',
  'rest',
  'breathe',
  'breath',
  'meditate',
  'balance',
  'gentle',
  'soft',
  'cozy',
];

const REFLECTIVE_WORDS = [
  'learned',
  'noticed',
  'realize',
  'wonder',
  'question',
  'journal',
  'ponder',
  'insight',
  'observe',
  'thought',
  'reflect',
];

const ENERGY_WORDS = [
  'running',
  'gym',
  'adventure',
  'travel',
  'buzzing',
  'charged',
  'wild',
  'dance',
];

const THEME_KEYWORDS: Record<string, string[]> = {
  gratitude: ['thankful', 'grateful', 'appreciate', 'blessed'],
  growth: ['habit', 'progress', 'learn', 'improve', 'practice', 'skill'],
  relationships: ['friend', 'family', 'call', 'together', 'hug', 'talk'],
  health: ['run', 'workout', 'sleep', 'breathe', 'yoga', 'meditate'],
  creativity: ['write', 'draw', 'design', 'music', 'create', 'paint'],
  calm: ['calm', 'peace', 'quiet', 'slow', 'still'],
};

const THEME_LABELS: Record<string, string> = {
  gratitude: 'Gratitude',
  growth: 'Growth',
  relationships: 'Connection',
  health: 'Health',
  creativity: 'Creativity',
  calm: 'Calm',
};

const THEME_TAG_KEYS: Record<string, TranslationKey> = {
  Gratitude: 'wall.theme.gratitude',
  Growth: 'wall.theme.growth',
  Connection: 'wall.theme.connection',
  Health: 'wall.theme.health',
  Creativity: 'wall.theme.creativity',
  Calm: 'wall.theme.calm',
};

const MOOD_META: Record<
  MoodKey,
  { label: string; color: string; description: string; icon: LucideIcon }
> = {
  bright: {
    label: 'Bright Sparks',
    color: '#FFC857',
    description: 'uplifts & gratitude',
    icon: Sun,
  },
  calm: {
    label: 'Calm Waters',
    color: '#7FD1B9',
    description: 'slow + grounded days',
    icon: Moon,
  },
  reflective: {
    label: 'Deep Dive',
    color: '#A68DD8',
    description: 'thoughtful check-ins',
    icon: BookOpen,
  },
  heavy: {
    label: 'Heavy Skies',
    color: '#FF7F87',
    description: 'stormy feels + venting',
    icon: CircleAlert,
  },
  neutral: {
    label: 'Everyday Notes',
    color: '#9FA4C4',
    description: 'observations + logs',
    icon: Circle,
  },
};

interface EnhancedReflection extends Reflection {
  prompt: string;
  response: string;
  moodKey: MoodKey;
  moodLabel: string;
  moodColor: string;
  moodDescription: string;
  tags: string[];
  sentimentScore: number;
  energy: EnergyLevel;
  monthKey: string;
  snippet: string;
}

interface MonthSummary {
  month: string;
  entries: EnhancedReflection[];
  total: number;
  topMood: { key: MoodKey; label: string; color: string; icon: LucideIcon };
  moodBreakdown: { key: MoodKey; count: number }[];
}

const parseContent = (content: string) => {
  const lines = content.split('\n');
  const promptLineIndex = lines.findIndex(line => line.toLowerCase().startsWith('prompt:'));

  if (promptLineIndex === -1) {
    return { prompt: '', response: content };
  }

  const prompt = lines[promptLineIndex].substring(7).trim();
  const response = lines
    .slice(promptLineIndex + 1)
    .join('\n')
    .trim();

  return { prompt, response };
};

const analyzeMood = (text: string, prompt?: string) => {
  const combined = `${text} ${prompt || ''}`.toLowerCase();
  const tokens = combined.match(/[a-z']+/g) || [];

  const positiveHits = tokens.filter(word => POSITIVE_WORDS.includes(word)).length;
  const heavyHits = tokens.filter(word => HEAVY_WORDS.includes(word)).length;
  const calmHits = tokens.filter(word => CALM_WORDS.includes(word)).length;
  const reflectiveHits = tokens.filter(word => REFLECTIVE_WORDS.includes(word)).length;
  const energyHits = tokens.filter(word => ENERGY_WORDS.includes(word)).length;
  const exclamations = (text.match(/!/g) || []).length;
  const questionMarks = (text.match(/\?/g) || []).length;
  const gratitudeCue = combined.includes('gratitude') || combined.includes('thank');

  const sentimentScore = positiveHits - heavyHits;
  let moodKey: MoodKey = 'neutral';

  if (heavyHits >= 1 || sentimentScore <= -2) {
    moodKey = 'heavy';
  } else if (positiveHits >= 1 || sentimentScore >= 1 || gratitudeCue) {
    moodKey = 'bright';
  } else if (calmHits >= 1) {
    moodKey = 'calm';
  } else if (reflectiveHits >= 1 || questionMarks >= 1) {
    moodKey = 'reflective';
  }

  const meta = MOOD_META[moodKey];
  const tags = Object.entries(THEME_KEYWORDS).reduce<string[]>((acc, [key, words]) => {
    if (words.some(word => combined.includes(word))) {
      acc.push(THEME_LABELS[key]);
    }
    return acc;
  }, []);

  const energy: EnergyLevel =
    moodKey === 'heavy'
      ? 'low'
      : energyHits + exclamations >= 2 || positiveHits >= 2
        ? 'high'
        : 'medium';

  return {
    moodKey,
    moodLabel: meta.label,
    moodColor: meta.color,
    moodDescription: meta.description,
    tags: tags.slice(0, 3),
    sentimentScore,
    energy,
  };
};

const enhanceReflection = (reflection: Reflection): EnhancedReflection => {
  const { prompt, response } = parseContent(reflection.content);
  const textBody = (response || reflection.content || '').trim();
  const mood = analyzeMood(textBody, prompt);
  const monthKey = DateTime.fromISO(reflection.date).toFormat('MMMM yyyy');

  return {
    ...reflection,
    prompt,
    response,
    ...mood,
    monthKey,
    snippet: textBody.replace(/\s+/g, ' '),
  };
};

const groupByMonth = (entries: EnhancedReflection[]) => {
  const sorted = [...entries].sort(
    (a, b) => DateTime.fromISO(b.date).toMillis() - DateTime.fromISO(a.date).toMillis()
  );
  const groups = new Map<string, EnhancedReflection[]>();

  sorted.forEach(item => {
    if (!groups.has(item.monthKey)) {
      groups.set(item.monthKey, []);
    }
    groups.get(item.monthKey)!.push(item);
  });

  return Array.from(groups.entries());
};

const computeWritingStreak = (entries: EnhancedReflection[]) => {
  const dateSet = Array.from(new Set(entries.map(item => item.date))).sort();
  if (dateSet.length === 0) return 0;

  let longest = 0;
  let current = 0;
  let previous: DateTime | null = null;

  dateSet.forEach(dateStr => {
    const dt = DateTime.fromISO(dateStr).startOf('day');
    if (previous && dt.diff(previous, 'days').days === 1) {
      current += 1;
    } else {
      current = 1;
    }
    longest = Math.max(longest, current);
    previous = dt;
  });

  return longest;
};

const computeStats = (entries: EnhancedReflection[]) => {
  if (!entries.length) {
    return {
      total: 0,
      months: 0,
      streak: 0,
      dominantMood: null,
      moodBreakdown: [] as { key: MoodKey; count: number }[],
      lastEntry: null as DateTime | null,
    };
  }

  const moodCounts: Record<MoodKey, number> = {
    bright: 0,
    calm: 0,
    reflective: 0,
    heavy: 0,
    neutral: 0,
  };

  entries.forEach(entry => {
    moodCounts[entry.moodKey] += 1;
  });

  const breakdown = Object.entries(moodCounts).map(([key, count]) => ({
    key: key as MoodKey,
    count,
  }));

  const dominant = breakdown.reduce((best, current) => {
    if (current.count > best.count) return current;
    return best;
  }, breakdown[0]);

  const lastEntry = entries.reduce<DateTime | null>((latest, item) => {
    const date = DateTime.fromISO(item.date);
    if (!latest || date > latest) return date;
    return latest;
  }, null);

  return {
    total: entries.length,
    months: new Set(entries.map(entry => entry.monthKey)).size,
    streak: computeWritingStreak(entries),
    dominantMood: dominant.count > 0 ? { key: dominant.key, ...MOOD_META[dominant.key] } : null,
    moodBreakdown: breakdown,
    lastEntry,
  };
};

export default function ReflectionWall() {
  const router = useRouter();
  const { t } = useTranslation();
  const moodLabel = (key: MoodKey) => t(`wall.mood.${key}.label` as TranslationKey);
  const moodDescription = (key: MoodKey) =>
    t(`wall.mood.${key}.description` as TranslationKey);
  const themeTagLabel = (tag: string) => {
    const key = THEME_TAG_KEYS[tag];
    return key ? t(key) : tag;
  };
  const { reflections, refreshReflections } = useReflectionStore();
  const [capsule, setCapsule] = React.useState<EnhancedReflection | null>(null);
  const [openBook, setOpenBook] = React.useState<{
    summary: MonthSummary;
    pageIndex: number;
  } | null>(null);

  React.useEffect(() => {
    refreshReflections();
  }, []);

  const enhancedEntries = React.useMemo(
    () => reflections.map(reflection => enhanceReflection(reflection)),
    [reflections]
  );

  const stats = React.useMemo(() => computeStats(enhancedEntries), [enhancedEntries]);

  const groupedEntries = React.useMemo(() => groupByMonth(enhancedEntries), [enhancedEntries]);

  const monthSummaries: MonthSummary[] = React.useMemo(() => {
    return groupedEntries.map(([month, entries]) => {
      const moodCounts: Record<MoodKey, number> = {
        bright: 0,
        calm: 0,
        reflective: 0,
        heavy: 0,
        neutral: 0,
      };
      entries.forEach(entry => {
        moodCounts[entry.moodKey] += 1;
      });
      const breakdown = Object.entries(moodCounts).map(([key, count]) => ({
        key: key as MoodKey,
        count,
      }));
      const topMoodKey =
        (breakdown.sort((a, b) => b.count - a.count)[0]?.key as MoodKey) ?? 'neutral';
      return {
        month,
        entries,
        total: entries.length,
        topMood: { key: topMoodKey, ...MOOD_META[topMoodKey] },
        moodBreakdown: breakdown,
      };
    });
  }, [groupedEntries]);

  const heroMood: {
    key: MoodKey;
    label: string;
    color: string;
    description: string;
    icon: LucideIcon;
  } = stats.dominantMood ?? { key: 'neutral', ...MOOD_META.neutral };

  const currentPage = openBook ? openBook.summary.entries[openBook.pageIndex] : null;

  const openBookShelf = (summary: MonthSummary) => {
    if (!summary.entries.length) return;
    setOpenBook({ summary, pageIndex: 0 });
  };

  const closeBookShelf = () => setOpenBook(null);

  const goToNextPage = () =>
    setOpenBook(prev =>
      prev
        ? {
            summary: prev.summary,
            pageIndex: (prev.pageIndex + 1) % prev.summary.entries.length,
          }
        : prev
    );

  const goToRandomPage = () =>
    setOpenBook(prev =>
      prev
        ? {
            summary: prev.summary,
            pageIndex: Math.floor(Math.random() * prev.summary.entries.length),
          }
        : prev
    );

  const handleMemoryCapsule = () => {
    if (!enhancedEntries.length) return;
    const pick = enhancedEntries[Math.floor(Math.random() * enhancedEntries.length)];
    setCapsule(pick);
  };

  const currentPageTags = currentPage
    ? currentPage.tags.length > 0
      ? currentPage.tags
      : [
          currentPage.energy === 'high'
            ? t('wall.highEnergy')
            : currentPage.energy === 'low'
              ? t('wall.softPace')
              : t('wall.steadyPace'),
        ]
    : [];

  if (!reflections.length) {
    return (
      <Screen>
        <ScreenHeader
          title={t('nav.wall')}
          left={<IconButton icon={ArrowLeft} label={t('common.back')} onPress={() => router.back()} />}
        />
        <EmptyState
          icon={Sparkles}
          title={t('wall.emptyTitle')}
          description={t('wall.emptyDescription')}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScreenHeader
        title={t('nav.wall')}
        subtitle={t('wall.subtitle')}
        left={<IconButton icon={ArrowLeft} label={t('common.back')} onPress={() => router.back()} />}
      />

      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }}>
        <Card className="mt-1 gap-3 rounded-2xl p-5">
          <View className="flex-row items-start justify-between gap-3">
            <View className="flex-1">
              <Text className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                {t('wall.moodCompass')}
              </Text>
              <Text className="mt-1 text-2xl font-semibold tracking-tight text-foreground">
                {moodLabel(heroMood.key)}
              </Text>
            </View>
            <View className="flex-row items-center gap-1.5 rounded-full bg-muted px-3 py-1.5">
              <View className="size-2 rounded-full" style={{ backgroundColor: heroMood.color }} />
              <Text className="text-xs font-medium text-muted-foreground">
                {heroMood.key === 'neutral' ? t('wall.balanced') : moodLabel(heroMood.key)}
              </Text>
            </View>
          </View>

          <Text className="text-sm text-muted-foreground">{moodDescription(heroMood.key)}</Text>

          <View className="h-2.5 flex-row overflow-hidden rounded-full border border-border bg-muted">
            {stats.moodBreakdown.map(section => (
              <View
                key={section.key}
                style={{
                  flex: Math.max(1, section.count || 1),
                  backgroundColor: MOOD_META[section.key].color,
                  opacity: section.count === 0 ? 0.15 : 1,
                }}
              />
            ))}
          </View>

          <View className="flex-row">
            <View className="flex-1 pr-3">
              <Text className="text-xl font-semibold text-foreground">{stats.total}</Text>
              <Text className="mt-0.5 text-xs text-muted-foreground">{t('wall.entriesCaptured')}</Text>
            </View>
            <View className="flex-1 pr-3">
              <Text className="text-xl font-semibold text-foreground">{stats.months}</Text>
              <Text className="mt-0.5 text-xs text-muted-foreground">{t('wall.monthsJournaling')}</Text>
            </View>
            <View className="flex-1">
              <Text className="text-xl font-semibold text-foreground">{stats.streak}</Text>
              <Text className="mt-0.5 text-xs text-muted-foreground">{t('wall.dayStreakBest')}</Text>
            </View>
          </View>

          {stats.lastEntry ? (
            <Text className="text-xs text-muted-foreground">
              {t('wall.lastEntry', { date: stats.lastEntry.toFormat('MMM d, yyyy') })}
            </Text>
          ) : null}
        </Card>

        <SectionTitle>{t('wall.monthlyShelf')}</SectionTitle>
        <View className="flex-row flex-wrap justify-between gap-y-3">
          {monthSummaries.map((summary, index) => (
            <Animated.View
              key={summary.month}
              entering={FadeInDown.delay(index * 50).springify()}
              className="w-[48%]">
              <Pressable onPress={() => openBookShelf(summary)}>
                <Card className="gap-2 rounded-2xl p-4">
                  <View className="flex-row items-center justify-between gap-2">
                    <Text
                      className="flex-1 text-base font-semibold text-foreground"
                      numberOfLines={1}>
                      {summary.month}
                    </Text>
                    <Icon as={summary.topMood.icon} size={16} className="text-muted-foreground" />
                  </View>
                  <View className="flex-row items-center gap-1.5">
                    <View
                      className="size-2 rounded-full"
                      style={{ backgroundColor: summary.topMood.color }}
                    />
                    <Text className="text-sm font-medium" style={{ color: summary.topMood.color }}>
                      {moodLabel(summary.topMood.key)}
                    </Text>
                  </View>
                  <View className="mt-1 h-2.5 flex-row overflow-hidden rounded-full border border-border bg-muted">
                    {summary.moodBreakdown.map(section => (
                      <View
                        key={`${summary.month}-${section.key}`}
                        style={{
                          flex: Math.max(1, section.count || 1),
                          backgroundColor: MOOD_META[section.key].color,
                          opacity: section.count === 0 ? 0.15 : 1,
                        }}
                      />
                    ))}
                  </View>
                  <Text className="text-xs text-muted-foreground">
                    {summary.total}{' '}
                    {summary.total === 1 ? t('wall.entry') : t('wall.entries')}
                  </Text>
                </Card>
              </Pressable>
            </Animated.View>
          ))}
        </View>
      </ScrollView>

      <Dialog
        open={!!capsule}
        onOpenChange={open => {
          if (!open) setCapsule(null);
        }}>
        <DialogContent className="rounded-2xl">
          {capsule ? (
            <Animated.View entering={ZoomIn.springify()} className="gap-3">
              <Text
                className="text-xs font-semibold uppercase tracking-widest"
                style={{ color: capsule.moodColor }}>
                {moodLabel(capsule.moodKey)}
              </Text>
              <Text className="text-xl font-semibold text-foreground">
                {DateTime.fromISO(capsule.date).toFormat('MMM d, yyyy')}
              </Text>
              <Text className="text-base leading-6 text-foreground">{capsule.snippet}</Text>
              <Button
                variant="outline"
                className="mt-1 self-end rounded-full"
                onPress={() => setCapsule(null)}>
                <Text>{t('wall.close')}</Text>
              </Button>
            </Animated.View>
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!openBook}
        onOpenChange={open => {
          if (!open) closeBookShelf();
        }}>
        <DialogContent className="rounded-2xl">
          {openBook ? (
            <Animated.View entering={ZoomIn.springify()} className="gap-4">
              <View className="gap-1 pr-8">
                <Text className="text-xl font-semibold text-foreground">
                  {openBook.summary.month}
                </Text>
                <View className="flex-row items-center gap-1.5">
                  <View
                    className="size-2 rounded-full"
                    style={{ backgroundColor: openBook.summary.topMood.color }}
                  />
                  <Text
                    className="text-sm font-medium"
                    style={{ color: openBook.summary.topMood.color }}>
                    {moodLabel(openBook.summary.topMood.key)}
                  </Text>
                </View>
              </View>

              <View className="flex-row gap-3">
                <Button variant="outline" className="flex-1 rounded-full" onPress={goToRandomPage}>
                  <Icon as={RefreshCw} size={16} />
                  <Text>{t('wall.randomPage')}</Text>
                </Button>
                <Button variant="outline" className="flex-1 rounded-full" onPress={goToNextPage}>
                  <Icon as={ArrowRight} size={16} />
                  <Text>{t('wall.nextEntry')}</Text>
                </Button>
              </View>

              {currentPage ? (
                <Animated.View
                  key={currentPage.id}
                  entering={FadeInDown.springify()}
                  className="rounded-2xl border border-border bg-muted/40 p-4">
                  <Text className="text-xs font-medium text-muted-foreground">
                    {DateTime.fromISO(currentPage.date).toFormat('MMM d, yyyy')}
                  </Text>
                  <View className="mt-1 flex-row items-center gap-1.5">
                    <View
                      className="size-2 rounded-full"
                      style={{ backgroundColor: currentPage.moodColor }}
                    />
                    <Text
                      className="text-base font-semibold"
                      style={{ color: currentPage.moodColor }}>
                      {moodLabel(currentPage.moodKey)}
                    </Text>
                  </View>
                  <Text className="mt-2 text-base leading-6 text-foreground">
                    {currentPage.snippet}
                  </Text>
                  <View className="mt-3 flex-row flex-wrap gap-2">
                    {currentPageTags.map(tag => (
                      <View
                        key={`${currentPage.id}-${tag}`}
                        className="rounded-full border border-border bg-background px-2.5 py-1">
                        <Text className="text-xs text-muted-foreground">{themeTagLabel(tag)}</Text>
                      </View>
                    ))}
                  </View>
                </Animated.View>
              ) : null}
            </Animated.View>
          ) : null}
        </DialogContent>
      </Dialog>
    </Screen>
  );
}
