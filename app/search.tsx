import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  BookOpen,
  ChevronRight,
  Flame,
  ListTodo,
  NotebookPen,
  Search as SearchIcon,
} from '@/lib/icons';
import { Screen, ScreenHeader, EmptyState } from '@/components/app/screen';
import { Card, CardContent } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { useTaskStore } from './store/taskStore';
import { useMemoryStore } from './store/memoryStore';
import { useHabitStore } from './store/habitStore';
import { useReflectionStore } from './store/reflectionStore';
import { DateTime } from 'luxon';
import { useTranslation, type TranslationKey } from '@/utils/i18n';

type Filter = 'all' | 'tasks' | 'notes' | 'habits' | 'reflections';

const FILTERS: { key: Filter; labelKey: TranslationKey }[] = [
  { key: 'all', labelKey: 'search.all' },
  { key: 'tasks', labelKey: 'nav.tasks' },
  { key: 'notes', labelKey: 'nav.notes' },
  { key: 'habits', labelKey: 'nav.habits' },
  { key: 'reflections', labelKey: 'nav.reflections' },
];

export default function SearchScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const [query, setQuery] = React.useState('');
  const [filter, setFilter] = React.useState<Filter>('all');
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

  const term = query.trim().toLowerCase();

  const taskResults = React.useMemo(
    () =>
      term
        ? tasks.filter(
            task =>
              task.title.toLowerCase().includes(term) ||
              (task.description ?? '').toLowerCase().includes(term)
          )
        : [],
    [tasks, term]
  );
  const noteResults = React.useMemo(
    () =>
      term
        ? memories.filter(
            memory =>
              memory.title.toLowerCase().includes(term) ||
              memory.content.toLowerCase().includes(term) ||
              memory.tags.some(tag => tag.toLowerCase().includes(term))
          )
        : [],
    [memories, term]
  );
  const habitResults = React.useMemo(
    () => (term ? habits.filter(habit => habit.title.toLowerCase().includes(term)) : []),
    [habits, term]
  );
  const reflectionResults = React.useMemo(
    () =>
      term
        ? reflections.filter(reflection => reflection.content.toLowerCase().includes(term))
        : [],
    [reflections, term]
  );

  const total =
    (filter === 'all' || filter === 'tasks' ? taskResults.length : 0) +
    (filter === 'all' || filter === 'notes' ? noteResults.length : 0) +
    (filter === 'all' || filter === 'habits' ? habitResults.length : 0) +
    (filter === 'all' || filter === 'reflections' ? reflectionResults.length : 0);

  return (
    <Screen>
      <ScreenHeader title={t('nav.search')} subtitle={t('search.subtitle')} />

      <View className="flex-1 gap-3 px-5">
        <View className="flex-row items-center gap-2">
          <View className="flex-1">
            <Input
              value={query}
              onChangeText={setQuery}
              placeholder="Search tasks, notes, habits, reflections…"
              autoFocus
            />
          </View>
          <Icon as={SearchIcon} size={18} className="text-muted-foreground" />
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}>
          {FILTERS.map(item => (
            <Button
              key={item.key}
              size="sm"
              variant={filter === item.key ? 'default' : 'outline'}
              className="h-8 rounded-full px-3"
              onPress={() => setFilter(item.key)}>
              <Text>{t(item.labelKey)}</Text>
            </Button>
          ))}
        </ScrollView>

        <ScrollView
          className="flex-1"
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ gap: 10, paddingBottom: 24 }}>
          {!term ? (
            <EmptyState
              icon={SearchIcon}
              title={t('search.everythingTitle')}
              description={t('search.everythingDescription')}
            />
          ) : total === 0 ? (
            <EmptyState
              icon={SearchIcon}
              title={t('search.noMatches')}
              description={t('search.noMatchesDescription', { query: query.trim() })}
            />
          ) : (
            <>
              {(filter === 'all' || filter === 'tasks') && taskResults.length > 0 ? (
                <View className="gap-2">
                  <Text className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                    Tasks
                  </Text>
                  {taskResults.map(task => (
                    <Pressable key={`task-${task.id}`} onPress={() => router.push('/tasks')}>
                      <Card className="rounded-2xl">
                        <CardContent className="flex-row items-center gap-3 p-4">
                          <Icon as={ListTodo} size={18} className="text-muted-foreground" />
                          <View className="flex-1">
                            <Text className="text-base">{task.title}</Text>
                            <Text className="text-xs text-muted-foreground">
                              {task.status === 'done' ? 'Completed' : 'To do'}
                            </Text>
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
                    Notes
                  </Text>
                  {noteResults.map(note => (
                    <Pressable
                      key={`note-${note.id}`}
                      onPress={() =>
                        router.push({
                          pathname: '/details',
                          params: { item: JSON.stringify(note) },
                        })
                      }>
                      <Card className="rounded-2xl">
                        <CardContent className="flex-row items-center gap-3 p-4">
                          <Icon as={NotebookPen} size={18} className="text-muted-foreground" />
                          <View className="flex-1">
                            <Text className="text-base">{note.title}</Text>
                            <Text className="text-xs text-muted-foreground" numberOfLines={1}>
                              {note.content}
                            </Text>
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
                    Habits
                  </Text>
                  {habitResults.map(habit => (
                    <Pressable
                      key={`habit-${habit.id}`}
                      onPress={() =>
                        router.push({
                          pathname: '/habit/[id]',
                          params: { id: String(habit.id) },
                        })
                      }>
                      <Card className="rounded-2xl">
                        <CardContent className="flex-row items-center gap-3 p-4">
                          <Icon as={Flame} size={18} className="text-muted-foreground" />
                          <Text className="flex-1 text-base">{habit.title}</Text>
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
                    Reflections
                  </Text>
                  {reflectionResults.map(reflection => (
                    <Pressable
                      key={`reflection-${reflection.id}`}
                      onPress={() =>
                        router.push({
                          pathname: '/reflection/[id]',
                          params: { id: String(reflection.id) },
                        })
                      }>
                      <Card className="rounded-2xl">
                        <CardContent className="flex-row items-center gap-3 p-4">
                          <Icon as={BookOpen} size={18} className="text-muted-foreground" />
                          <View className="flex-1">
                            <Text className="text-xs text-muted-foreground">
                              {DateTime.fromISO(reflection.date).toFormat('MMM d, yyyy')}
                            </Text>
                            <Text className="text-base" numberOfLines={2}>
                              {reflection.content}
                            </Text>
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
    </Screen>
  );
}
