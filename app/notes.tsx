import React from 'react';
import { KeyboardAvoidingView, Platform, Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { NotebookPen, ChevronRight, Tag } from '@/lib/icons';
import { useMemoryStore } from './store/memoryStore';
import InputContainer from './components/inputContainer';
import { clientTools } from '@/utils/tools';
import { useTranslation } from '@/utils/i18n';
import { Screen, ScreenHeader, EmptyState } from '@/components/app/screen';
import { Card, CardContent } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';

export default function Notes() {
  const router = useRouter();
  const { t } = useTranslation();
  const [userResponse, setUserResponse] = React.useState('');
  const [isRecording, setIsRecording] = React.useState(false);
  const [refreshing, setRefreshing] = React.useState(false);
  const { memories, refreshMemories } = useMemoryStore();
  const { tag } = useLocalSearchParams();
  const filteredMemories = React.useMemo(
    () => (tag ? memories.filter(memory => memory.tags.includes(tag as string)) : memories),
    [memories, tag]
  );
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
                icon={NotebookPen}
                title={t('notes.emptyTitle')}
                description={t('notes.emptyDescription')}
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
                    <CardContent className="flex-row items-center gap-3 p-4">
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

