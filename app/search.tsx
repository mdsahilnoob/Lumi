import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  BookOpen,
  Calendar,
  ChevronRight,
  Flame,
  ListTodo,
  NotebookPen,
  Save,
  Search as SearchIcon,
  Tag,
  X,
} from '@/lib/icons';
import { Screen, ScreenHeader, EmptyState } from '@/components/app/screen';
import { Card, CardContent } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { HighlightedText } from './components/HighlightedText';
import { useTaskStore } from './store/taskStore';
import { useMemoryStore } from './store/memoryStore';
import { useHabitStore } from './store/habitStore';
import { useReflectionStore } from './store/reflectionStore';
import { useSearchFilterStore } from './store/searchFilterStore';
import { useRecentSearchStore } from './store/recentSearchStore';
import { useAppearanceStore } from './store/appearanceStore';
import { cn } from '@/lib/utils';
import { DateTime } from 'luxon';
import { useTranslation, type TranslationKey } from '@/utils/i18n';
import {
  habitSearchDate,
  matchesDateRange,
  matchesSearchTerm,
  matchesTags,
  noteSearchDate,
  reflectionSearchDate,
  taskSearchDate,
  uniqueTags,
  type DateRange,
  type SearchScope,
} from '@/utils/search';

const FILTERS: { key: SearchScope; labelKey: TranslationKey }[] = [
  { key: 'all', labelKey: 'search.all' },
  { key: 'tasks', labelKey: 'nav.tasks' },
  { key: 'notes', labelKey: 'nav.notes' },
  { key: 'habits', labelKey: 'nav.habits' },
  { key: 'reflections', labelKey: 'nav.reflections' },
];

const DATE_RANGES: { key: DateRange; labelKey: TranslationKey }[] = [
  { key: 'any', labelKey: 'search.anyTime' },
  { key: 'today', labelKey: 'search.today' },
  { key: '7d', labelKey: 'search.last7Days' },
  { key: '30d', labelKey: 'search.last30Days' },
  { key: '90d', labelKey: 'search.last90Days' },
];

export default function SearchScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const [query, setQuery] = React.useState('');
  const [filter, setFilter] = React.useState<SearchScope>('all');
  const [selectedTags, setSelectedTags] = React.useState<string[]>([]);
  const [dateRange, setDateRange] = React.useState<DateRange>('any');
  const [showSaveDialog, setShowSaveDialog] = React.useState(false);
  const [filterName, setFilterName] = React.useState('');
  const { savedFilters, saveFilter, deleteFilter } = useSearchFilterStore();
  const { searches, addSearch, clearSearches } = useRecentSearchStore();
  const compact = useAppearanceStore(state => state.compactMode);
  const { tasks, refreshTasks } = useTaskStore();
  const { memories, refreshMemories } = useMemoryStore();
  const { habits, refreshHabits } = useHabitStore();
  const { reflections, refreshReflections } = useReflectionStore();

  React.useEffect(() => {
    refreshTasks();
    refreshMemories();
    refreshHabits();
    refreshReflections();
  }, []);

  const rawTerm = query.trim();
  const term = rawTerm.toLowerCase();
  const hasActiveFilters =
    filter !== 'all' || selectedTags.length > 0 || dateRange !== 'any';
  const shouldSearch = term.length > 0 || hasActiveFilters;

  const availableTags = React.useMemo(
    () =>
      uniqueTags([
        ...tasks.flatMap(task => task.tags ?? []),
        ...memories.flatMap(memory => memory.tags),
      ]),
    [tasks, memories]
  );

  const taskResults = React.useMemo(
    () =>
      shouldSearch
        ? tasks.filter(
            task =>
              matchesSearchTerm(
                [task.title, task.description, ...(task.tags ?? [])],
                rawTerm
              ) &&
              matchesTags(task.tags, selectedTags) &&
              matchesDateRange(taskSearchDate(task), dateRange)
          )
        : [],
    [tasks, rawTerm, shouldSearch, selectedTags, dateRange]
  );
  const noteResults = React.useMemo(
    () =>
      shouldSearch
        ? memories.filter(
            memory =>
              !memory.archived &&
              matchesSearchTerm(
                [memory.title, memory.content, ...memory.tags],
                rawTerm
              ) &&
              matchesTags(memory.tags, selectedTags) &&
              matchesDateRange(noteSearchDate(memory), dateRange)
          )
        : [],
    [memories, rawTerm, shouldSearch, selectedTags, dateRange]
  );
  const habitResults = React.useMemo(
    () =>
      shouldSearch
        ? habits.filter(
            habit =>
              matchesSearchTerm([habit.title], rawTerm) &&
              matchesTags(undefined, selectedTags) &&
              matchesDateRange(habitSearchDate(habit), dateRange)
          )
        : [],
    [habits, rawTerm, shouldSearch, selectedTags, dateRange]
  );
  const reflectionResults = React.useMemo(
    () =>
      shouldSearch
        ? reflections.filter(
            reflection =>
              matchesSearchTerm([reflection.content], rawTerm) &&
              matchesTags(undefined, selectedTags) &&
              matchesDateRange(reflectionSearchDate(reflection), dateRange)
          )
        : [],
    [reflections, rawTerm, shouldSearch, selectedTags, dateRange]
  );

  const total =
    (filter === 'all' || filter === 'tasks' ? taskResults.length : 0) +
    (filter === 'all' || filter === 'notes' ? noteResults.length : 0) +
    (filter === 'all' || filter === 'habits' ? habitResults.length : 0) +
    (filter === 'all' || filter === 'reflections' ? reflectionResults.length : 0);

  const toggleTag = (tag: string) => {
    setSelectedTags(previous =>
      previous.includes(tag) ? previous.filter(item => item !== tag) : [...previous, tag]
    );
  };

  const openSaveDialog = () => {
    if (!shouldSearch) return;
    const suggested =
      rawTerm || selectedTags.join(', ') || t('search.untitledFilter');
    setFilterName(suggested);
    setShowSaveDialog(true);
  };

  const handleSaveFilter = () => {
    saveFilter({
      name: filterName.trim() || t('search.untitledFilter'),
      query: rawTerm,
      scope: filter,
      tags: selectedTags,
      dateRange,
    });
    setShowSaveDialog(false);
    setFilterName('');
  };

  const applySavedFilter = (id: string) => {
    const saved = savedFilters.find(item => item.id === id);
    if (!saved) return;
    setQuery(saved.query);
    setFilter(saved.scope);
    setSelectedTags(saved.tags);
    setDateRange(saved.dateRange);
    if (saved.query) addSearch(saved.query);
  };

  const renderTagChips = (tags: string[] | undefined) =>
    tags && tags.length > 0 ? (
      <View className="mt-1 flex-row flex-wrap gap-1.5">
        {tags.map(tag => (
          <View key={tag} className="rounded-full bg-muted px-2 py-0.5">
            <Text className="text-[10px] text-muted-foreground">#{tag}</Text>
          </View>
        ))}
      </View>
    ) : null;

  return (
    <Screen>
      <ScreenHeader title={t('nav.search')} subtitle={t('search.subtitle')} />

      <View className="flex-1 gap-3 px-5">
        <View className="flex-row items-center gap-2">
          <View className="flex-1">
            <Input
              value={query}
              onChangeText={setQuery}
              placeholder={t('search.placeholder')}
              autoFocus
              returnKeyType="search"
              onSubmitEditing={event => addSearch(event.nativeEvent.text || rawTerm)}
            />
          </View>
          <Button
            size="icon"
            variant="outline"
            className="size-10 rounded-full"
            disabled={!shouldSearch}
            accessibilityLabel={t('search.saveFilter')}
            onPress={openSaveDialog}>
            <Icon as={Save} size={16} className="text-foreground" />
          </Button>
          <Icon as={SearchIcon} size={18} className="text-muted-foreground" />
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ flexGrow: 0 }}
          contentContainerStyle={{ gap: 8 }}>
          {FILTERS.map(item => (
            <Button
              key={item.key}
              size="sm"
              variant={filter === item.key ? 'default' : 'outline'}
              className="h-8 rounded-full px-3"
              testID={`search-scope-${item.key}`}
              onPress={() => setFilter(item.key)}>
              <Text>{t(item.labelKey)}</Text>
            </Button>
          ))}
        </ScrollView>

        <View className="flex-row items-center gap-2">
          <Icon as={Calendar} size={14} className="text-muted-foreground" />
          <View className="flex-1">
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ flexGrow: 0 }}
              contentContainerStyle={{ gap: 8 }}>
              {DATE_RANGES.map(item => (
                <Button
                  key={item.key}
                  size="sm"
                  variant={dateRange === item.key ? 'default' : 'outline'}
                  className="h-8 rounded-full px-3"
                  testID={`search-date-${item.key}`}
                  onPress={() => setDateRange(item.key)}>
                  <Text>{t(item.labelKey)}</Text>
                </Button>
              ))}
            </ScrollView>
          </View>
        </View>

        {availableTags.length > 0 ? (
          <View className="flex-row items-center gap-2">
            <Icon as={Tag} size={14} className="text-muted-foreground" />
            <View className="flex-1">
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={{ flexGrow: 0 }}
                contentContainerStyle={{ gap: 8 }}>
                {availableTags.map(tag => (
                  <Button
                    key={tag}
                    size="sm"
                    variant={selectedTags.includes(tag) ? 'default' : 'outline'}
                    className="h-8 rounded-full px-3"
                    testID={`search-tag-${tag}`}
                    onPress={() => toggleTag(tag)}>
                    <Text>#{tag}</Text>
                  </Button>
                ))}
              </ScrollView>
            </View>
          </View>
        ) : null}

        {savedFilters.length > 0 ? (
          <View className="gap-1">
            <Text className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
              {t('search.savedFilters')}
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ flexGrow: 0 }}
              contentContainerStyle={{ gap: 8 }}>
              {savedFilters.map(saved => (
                <View key={saved.id} className="flex-row items-center gap-1">
                  <Button
                    size="sm"
                    variant="secondary"
                    className="h-8 rounded-full px-3"
                    onPress={() => applySavedFilter(saved.id)}>
                    <Text>{saved.name}</Text>
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-7 rounded-full"
                    accessibilityLabel={t('search.deleteFilter', { name: saved.name })}
                    onPress={() => deleteFilter(saved.id)}>
                    <Icon as={X} size={12} className="text-muted-foreground" />
                  </Button>
                </View>
              ))}
            </ScrollView>
          </View>
        ) : null}

        <ScrollView
          className="flex-1"
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ gap: 10, paddingBottom: 24 }}>
          {!shouldSearch ? (
            <>
              {searches.length > 0 ? (
                <View className="gap-2">
                  <View className="flex-row items-center justify-between">
                    <Text className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                      {t('search.recent')}
                    </Text>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 rounded-full px-2"
                      onPress={clearSearches}>
                      <Text className="text-xs text-muted-foreground">
                        {t('search.clearRecent')}
                      </Text>
                    </Button>
                  </View>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={{ flexGrow: 0 }}
                    contentContainerStyle={{ gap: 8 }}>
                    {searches.map(recent => (
                      <Button
                        key={recent}
                        size="sm"
                        variant="outline"
                        className="h-8 rounded-full px-3"
                        onPress={() => setQuery(recent)}>
                        <Text>{recent}</Text>
                      </Button>
                    ))}
                  </ScrollView>
                </View>
              ) : null}
              <EmptyState
                icon={SearchIcon}
                title={t('search.everythingTitle')}
                description={t('search.everythingDescription')}
              />
            </>
          ) : total === 0 ? (
            <EmptyState
              icon={SearchIcon}
              title={t('search.noMatches')}
              description={
                rawTerm
                  ? t('search.noMatchesDescription', { query: rawTerm })
                  : t('search.noFilterMatches')
              }
            />
          ) : (
            <>
              {(filter === 'all' || filter === 'tasks') && taskResults.length > 0 ? (
                <View className="gap-2">
                  <Text className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                    {t('nav.tasks')}
                  </Text>
                  {taskResults.map(task => (
                    <Pressable
                      key={`task-${task.id}`}
                      onPress={() => {
                        addSearch(rawTerm);
                        router.push('/tasks');
                      }}>
                      <Card className="rounded-2xl">
                        <CardContent
                          className={cn(
                            'flex-row items-center gap-3',
                            compact ? 'p-3' : 'p-4'
                          )}>
                          <Icon as={ListTodo} size={18} className="text-muted-foreground" />
                          <View className="flex-1">
                            <HighlightedText
                              text={task.title}
                              term={rawTerm}
                              className="text-base"
                            />
                            {task.description ? (
                              <HighlightedText
                                text={task.description}
                                term={rawTerm}
                                className="text-xs text-muted-foreground"
                                numberOfLines={1}
                              />
                            ) : null}
                            <Text className="text-xs text-muted-foreground">
                              {task.status === 'done'
                                ? t('search.statusDone')
                                : t('search.statusTodo')}
                            </Text>
                            {renderTagChips(task.tags)}
                          </View>
                          <Icon as={ChevronRight} size={16} className="text-muted-foreground" />
                        </CardContent>
                      </Card>
                    </Pressable>
                  ))}
                </View>
              ) : null}

              {(filter === 'all' || filter === 'notes') && noteResults.length > 0 ? (
                <View className="gap-2">
                  <Text className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                    {t('nav.notes')}
                  </Text>
                  {noteResults.map(note => (
                    <Pressable
                      key={`note-${note.id}`}
                      onPress={() => {
                        addSearch(rawTerm);
                        router.push({
                          pathname: '/details',
                          params: { item: JSON.stringify(note) },
                        });
                      }}>
                      <Card className="rounded-2xl">
                        <CardContent
                          className={cn(
                            'flex-row items-center gap-3',
                            compact ? 'p-3' : 'p-4'
                          )}>
                          <Icon as={NotebookPen} size={18} className="text-muted-foreground" />
                          <View className="flex-1">
                            <HighlightedText
                              text={note.title}
                              term={rawTerm}
                              className="text-base"
                            />
                            <HighlightedText
                              text={note.content}
                              term={rawTerm}
                              className="text-xs text-muted-foreground"
                              numberOfLines={1}
                            />
                            {renderTagChips(note.tags)}
                          </View>
                          <Icon as={ChevronRight} size={16} className="text-muted-foreground" />
                        </CardContent>
                      </Card>
                    </Pressable>
                  ))}
                </View>
              ) : null}

              {(filter === 'all' || filter === 'habits') && habitResults.length > 0 ? (
                <View className="gap-2">
                  <Text className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                    {t('nav.habits')}
                  </Text>
                  {habitResults.map(habit => (
                    <Pressable
                      key={`habit-${habit.id}`}
                      onPress={() => {
                        addSearch(rawTerm);
                        router.push({
                          pathname: '/habit/[id]',
                          params: { id: String(habit.id) },
                        });
                      }}>
                      <Card className="rounded-2xl">
                        <CardContent
                          className={cn(
                            'flex-row items-center gap-3',
                            compact ? 'p-3' : 'p-4'
                          )}>
                          <Icon as={Flame} size={18} className="text-muted-foreground" />
                          <HighlightedText
                            text={habit.title}
                            term={rawTerm}
                            className="flex-1 text-base"
                          />
                          <Icon as={ChevronRight} size={16} className="text-muted-foreground" />
                        </CardContent>
                      </Card>
                    </Pressable>
                  ))}
                </View>
              ) : null}

              {(filter === 'all' || filter === 'reflections') &&
              reflectionResults.length > 0 ? (
                <View className="gap-2">
                  <Text className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                    {t('nav.reflections')}
                  </Text>
                  {reflectionResults.map(reflection => (
                    <Pressable
                      key={`reflection-${reflection.id}`}
                      onPress={() => {
                        addSearch(rawTerm);
                        router.push({
                          pathname: '/reflection/[id]',
                          params: { id: String(reflection.id) },
                        });
                      }}>
                      <Card className="rounded-2xl">
                        <CardContent
                          className={cn(
                            'flex-row items-center gap-3',
                            compact ? 'p-3' : 'p-4'
                          )}>
                          <Icon as={BookOpen} size={18} className="text-muted-foreground" />
                          <View className="flex-1">
                            <Text className="text-xs text-muted-foreground">
                              {DateTime.fromISO(reflection.date).toFormat('MMM d, yyyy')}
                            </Text>
                            <HighlightedText
                              text={reflection.content}
                              term={rawTerm}
                              className="text-base"
                              numberOfLines={2}
                            />
                          </View>
                          <Icon as={ChevronRight} size={16} className="text-muted-foreground" />
                        </CardContent>
                      </Card>
                    </Pressable>
                  ))}
                </View>
              ) : null}
            </>
          )}
        </ScrollView>
      </View>

      <Dialog open={showSaveDialog} onOpenChange={setShowSaveDialog}>
        <DialogContent className="rounded-2xl">
          <DialogHeader>
            <DialogTitle>{t('search.saveFilter')}</DialogTitle>
            <DialogDescription>{t('search.filterName')}</DialogDescription>
          </DialogHeader>
          <Input
            value={filterName}
            onChangeText={setFilterName}
            placeholder={t('search.filterNamePlaceholder')}
            autoFocus
            returnKeyType="done"
            onSubmitEditing={handleSaveFilter}
          />
          <DialogFooter>
            <Button variant="outline" onPress={() => setShowSaveDialog(false)}>
              <Text>{t('common.cancel')}</Text>
            </Button>
            <Button className="rounded-full" onPress={handleSaveFilter}>
              <Text>{t('common.save')}</Text>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Screen>
  );
}
