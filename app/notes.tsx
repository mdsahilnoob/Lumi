import React from 'react';
import { KeyboardAvoidingView, Platform, Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  Archive,
  ArchiveRestore,
  ChevronRight,
  NotebookPen,
  Pin,
  PinOff,
  Tag,
} from '@/lib/icons';
import { useMemoryStore } from './store/memoryStore';
import InputContainer from './components/inputContainer';
import { clientTools } from '@/utils/tools';
import { useTranslation } from '@/utils/i18n';
import { Screen, ScreenHeader, EmptyState } from '@/components/app/screen';
import { Card, CardContent } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { useAppearanceStore } from './store/appearanceStore';
import { cn } from '@/lib/utils';

export default function Notes() {
  const router = useRouter();
  const { t } = useTranslation();
  const [userResponse, setUserResponse] = React.useState('');
  const [isRecording, setIsRecording] = React.useState(false);
  const [refreshing, setRefreshing] = React.useState(false);
  const [showArchived, setShowArchived] = React.useState(false);
  const compact = useAppearanceStore(state => state.compactMode);
  const { memories, refreshMemories, updateMemory } = useMemoryStore();
  const { tag } = useLocalSearchParams();
  const filteredMemories = React.useMemo(() => {
    const scoped = memories.filter(memory =>
      showArchived ? memory.archived : !memory.archived
    );
    const tagged = tag
      ? scoped.filter(memory => memory.tags.includes(tag as string))
      : scoped;
    return [...tagged].sort((a, b) => {
      if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
      return new Date(b.date).getTime() - new Date(a.date).getTime();
    });
  }, [memories, showArchived, tag]);
  const uniqueTags = React.useMemo(
    () => [...new Set(memories.flatMap(memory => memory.tags))],
    [memories]
  );

  React.useEffect(() => {
    refreshMemories();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshMemories();
    } finally {
      setRefreshing(false);
    }
  };

  const handleSubmit = async () => {
    const tagRegex = /^([a-zA-Z]+):\s*(.+)$/;
    const match = userResponse.match(tagRegex);

    let selectedTag = (tag as string) || 'untagged';
    let noteContent = userResponse;

    if (match) {
      selectedTag = match[1].toLowerCase();
      noteContent = match[2].trim();
    }

    const title = noteContent.split(/\s+/).slice(0, 3).join(' ');

    await clientTools.addMemory({ title, content: noteContent, tags: [selectedTag] });
    setUserResponse('');
    await refreshMemories();
  };

  return (
    <Screen>
      <ScreenHeader title={t('nav.notes')} subtitle={t('notes.subtitle')} />

      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View className="flex-1 px-5">
          <View className="flex-row gap-2 pb-3">
            <Button
              size="sm"
              variant={showArchived ? 'outline' : 'default'}
              className="flex-1 rounded-full"
              onPress={() => setShowArchived(false)}>
              <Text>{t('notes.showActive')}</Text>
            </Button>
            <Button
              size="sm"
              variant={showArchived ? 'default' : 'outline'}
              className="flex-1 rounded-full"
              onPress={() => setShowArchived(true)}>
              <Icon as={Archive} size={12} />
              <Text>{t('notes.showArchived')}</Text>
            </Button>
          </View>

          {uniqueTags.length > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8, paddingBottom: 12 }}>
              <Button
                size="sm"
                variant={!tag ? 'default' : 'outline'}
                className="h-8 rounded-full px-3"
                onPress={() => router.replace('/notes')}>
                <Text>{t('search.all')}</Text>
              </Button>
              {uniqueTags.map(currTag => (
                <Button
                  key={currTag}
                  size="sm"
                  variant={tag === currTag ? 'default' : 'outline'}
                  className="h-8 rounded-full px-3"
                  onPress={() =>
                    router.replace({
                      pathname: '/notes',
                      params: tag === currTag ? {} : { tag: currTag },
                    })
                  }>
                  <Icon as={Tag} size={12} />
                  <Text>{currTag}</Text>
                </Button>
              ))}
            </ScrollView>
          ) : null}

          <ScrollView
            className="flex-1"
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor="#71717a"
              />
            }
            contentContainerStyle={{ gap: 10, paddingBottom: 16 }}>
            {filteredMemories.length === 0 ? (
              <EmptyState
                icon={showArchived ? Archive : NotebookPen}
                title={showArchived ? t('notes.archivedEmpty') : t('notes.emptyTitle')}
                description={showArchived ? undefined : t('notes.emptyDescription')}
              />
            ) : (
              filteredMemories.map(note => (
                <Pressable
                  key={note.id}
                  onPress={() =>
                    router.push({
                      pathname: '/details',
                      params: { item: JSON.stringify(note) },
                    })
                  }>
                  <Card className="rounded-2xl">
                    <CardContent className={cn('flex-row items-center gap-3', compact ? 'p-3' : 'p-4')}>
                      <View className="flex-1 gap-1">
                        <Text className="text-base font-medium">{note.title}</Text>
                        <Text className="text-sm text-muted-foreground" numberOfLines={1}>
                          {note.content}
                        </Text>
                        {note.tags.length > 0 ? (
                          <View className="mt-1 flex-row gap-1.5">
                            {note.tags.map(noteTag => (
                              <View key={noteTag} className="rounded-full bg-muted px-2 py-0.5">
                                <Text className="text-[10px] text-muted-foreground">{noteTag}</Text>
                              </View>
                            ))}
                          </View>
                        ) : null}
                      </View>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-8 rounded-full"
                        accessibilityLabel={
                          note.pinned
                            ? t('notes.unpin', { title: note.title })
                            : t('notes.pin', { title: note.title })
                        }
                        onPress={event => {
                          event.stopPropagation();
                          updateMemory(note.id, { pinned: !note.pinned });
                        }}>
                        <Icon
                          as={note.pinned ? PinOff : Pin}
                          size={14}
                          className={note.pinned ? 'text-foreground' : 'text-muted-foreground'}
                        />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-8 rounded-full"
                        accessibilityLabel={
                          note.archived
                            ? t('notes.unarchive', { title: note.title })
                            : t('notes.archive', { title: note.title })
                        }
                        onPress={event => {
                          event.stopPropagation();
                          updateMemory(note.id, { archived: !note.archived });
                        }}>
                        <Icon
                          as={note.archived ? ArchiveRestore : Archive}
                          size={14}
                          className="text-muted-foreground"
                        />
                      </Button>
                      <Icon as={ChevronRight} size={18} className="text-muted-foreground" />
                    </CardContent>
                  </Card>
                </Pressable>
              ))
            )}
          </ScrollView>

          <View className="pb-4">
            <InputContainer
              userResponse={userResponse}
              setUserResponse={setUserResponse}
              handleSubmit={handleSubmit}
              isRecording={isRecording}
              setIsRecording={setIsRecording}
              placeholder={t('notes.placeholder')}
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

