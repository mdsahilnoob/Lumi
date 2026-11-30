import React from 'react';
import { Alert, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronLeft, Pencil, Tag, Trash2 } from '@/lib/icons';
import { Screen, ScreenHeader, EmptyState } from '@/components/app/screen';
import { IconButton } from '@/components/app/icon-button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { Icon } from '@/components/ui/icon';
import { useTaskStore } from './store/taskStore';
import { useMemoryStore } from './store/memoryStore';
import { useTranslation } from '@/utils/i18n';
import { normalizeTag, removeTag, replaceTag, uniqueTags } from '@/utils/search';
import { cn } from '@/lib/utils';
import { useAppearanceStore } from './store/appearanceStore';

export default function TagsScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const compact = useAppearanceStore(state => state.compactMode);
  const { tasks, refreshTasks, updateTask } = useTaskStore();
  const { memories, refreshMemories, updateMemory } = useMemoryStore();
  const [editingTag, setEditingTag] = React.useState<string | null>(null);
  const [newTag, setNewTag] = React.useState('');

  React.useEffect(() => {
    refreshTasks();
    refreshMemories();
  }, []);

  const stats = React.useMemo(
    () =>
      uniqueTags([
        ...tasks.flatMap(task => task.tags ?? []),
        ...memories.flatMap(memory => memory.tags),
      ]).map(tag => ({
        tag,
        tasks: tasks.filter(task =>
          (task.tags ?? []).some(item => normalizeTag(item) === tag)
        ).length,
        notes: memories.filter(memory =>
          memory.tags.some(item => normalizeTag(item) === tag)
        ).length,
      })),
    [tasks, memories]
  );

  const applyRename = async () => {
    const from = editingTag;
    const to = normalizeTag(newTag);
    if (!from || !to || from === to) {
      setEditingTag(null);
      return;
    }

    await Promise.all([
      ...tasks
        .filter(task => (task.tags ?? []).some(tag => normalizeTag(tag) === from))
        .map(task =>
          updateTask(task.id!, { tags: replaceTag(task.tags ?? [], from, to) })
        ),
      ...memories
        .filter(memory => memory.tags.some(tag => normalizeTag(tag) === from))
        .map(memory =>
          updateMemory(memory.id, { tags: replaceTag(memory.tags, from, to) })
        ),
    ]);

    setEditingTag(null);
    setNewTag('');
  };

  const confirmDelete = (tag: string, count: number) => {
    Alert.alert(t('tags.deleteTitle'), t('tags.deleteMessage', { tag, count }), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('tags.deleteAction'),
        style: 'destructive',
        onPress: async () => {
          await Promise.all([
            ...tasks
              .filter(task => (task.tags ?? []).some(item => normalizeTag(item) === tag))
              .map(task =>
                updateTask(task.id!, { tags: removeTag(task.tags ?? [], tag) })
              ),
            ...memories
              .filter(memory => memory.tags.some(item => normalizeTag(item) === tag))
              .map(memory =>
                updateMemory(memory.id, { tags: removeTag(memory.tags, tag) })
              ),
          ]);
        },
      },
    ]);
  };

  return (
    <Screen>
      <ScreenHeader
        title={t('tags.managerTitle')}
        left={<IconButton icon={ChevronLeft} label={t('common.back')} onPress={() => router.back()} />}
      />

      <ScrollView
        className="flex-1 px-5"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ gap: 10, paddingBottom: 32 }}>
        {stats.length === 0 ? (
          <EmptyState
            icon={Tag}
            title={t('tags.empty')}
            description={t('tags.emptyDescription')}
          />
        ) : (
          stats.map(item => (
            <Card key={item.tag} className="rounded-2xl">
              <CardContent
                className={cn('flex-row items-center gap-3', compact ? 'p-3' : 'p-4')}>
                <View className="rounded-full bg-muted p-2.5">
                  <Icon as={Tag} size={16} className="text-muted-foreground" />
                </View>
                <View className="flex-1">
                  <Text className="text-base font-medium">#{item.tag}</Text>
                  <Text className="text-xs text-muted-foreground">
                    {t('tags.usage', { tasks: item.tasks, notes: item.notes })}
                  </Text>
                </View>
                <IconButton
                  icon={Pencil}
                  label={t('tags.renameA11y', { tag: item.tag })}
                  onPress={() => {
                    setEditingTag(item.tag);
                    setNewTag(item.tag);
                  }}
                />
                <IconButton
                  icon={Trash2}
                  label={t('tags.deleteA11y', { tag: item.tag })}
                  onPress={() => confirmDelete(item.tag, item.tasks + item.notes)}
                />
              </CardContent>
            </Card>
          ))
        )}
      </ScrollView>

      <Dialog
        open={editingTag !== null}
        onOpenChange={open => {
          if (!open) setEditingTag(null);
        }}>
        <DialogContent className="rounded-2xl">
          <DialogHeader>
            <DialogTitle>{t('tags.renameTitle')}</DialogTitle>
          </DialogHeader>
          <Text className="text-sm text-muted-foreground">
            {t('tags.renameDescription', { tag: editingTag ?? '' })}
          </Text>
          <Input
            value={newTag}
            onChangeText={setNewTag}
            placeholder={t('tags.namePlaceholder')}
            autoFocus
            autoCapitalize="none"
            returnKeyType="done"
            onSubmitEditing={applyRename}
          />
          <DialogFooter>
            <Button variant="outline" onPress={() => setEditingTag(null)}>
              <Text>{t('common.cancel')}</Text>
            </Button>
            <Button className="rounded-full" onPress={applyRename}>
              <Text>{t('tags.renameAction')}</Text>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Screen>
  );
}
