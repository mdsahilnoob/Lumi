import * as React from 'react';
import { useRef, useCallback } from 'react';
import {
  View,
  ScrollView,
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Dimensions,
  TextInput,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Archive, ArchiveRestore, ArrowLeft, Copy, Pin, PinOff, Trash2 } from '@/lib/icons';
import { useMemoryStore } from './store/memoryStore';
import { Screen, ScreenHeader } from '@/components/app/screen';
import { IconButton } from '@/components/app/icon-button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { Text } from '@/components/ui/text';
import { useTranslation } from '@/utils/i18n';

type InputRefProp = React.ComponentProps<typeof Input>['ref'];

const DetailsPage = () => {
  const router = useRouter();
  const { t } = useTranslation();
  const { item: itemString } = useLocalSearchParams();
  const item = JSON.parse(itemString as string);
  const [isLoading, setIsLoading] = React.useState<boolean>(false);
  const { updateMemory, deleteMemory, duplicateMemory } = useMemoryStore();
  const [title, setTitle] = React.useState<string>(item.title);
  const [textContent, setTextContent] = React.useState<string>(item.content);
  const [tags, setTags] = React.useState<string>(item.tags?.join(', ') || '');
  const [pinned, setPinned] = React.useState<boolean>(Boolean(item.pinned));
  const [archived, setArchived] = React.useState<boolean>(Boolean(item.archived));
  const [isEditing, setIsEditing] = React.useState<boolean>(false);
  const scrollViewRef = React.useRef<React.ComponentRef<typeof ScrollView>>(null);
  const saveTimeoutRef = useRef<NodeJS.Timeout | undefined>(undefined);
  const titleInputRef = React.useRef<React.ComponentRef<typeof TextInput>>(null);
  const tagsInputRef = React.useRef<React.ComponentRef<typeof TextInput>>(null);
  const contentInputRef = React.useRef<React.ComponentRef<typeof TextInput>>(null);

  React.useEffect(() => {
    const keyboardDidShowListener = Keyboard.addListener('keyboardDidShow', () => {
      setIsEditing(true);
    });
    const keyboardDidHideListener = Keyboard.addListener('keyboardDidHide', () => {
      setIsEditing(false);
    });

    // Clean up timeout on unmount
    return () => {
      keyboardDidShowListener?.remove();
      keyboardDidHideListener?.remove();
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, []);

  const handleDelete = async () => {
    await deleteMemory(item.id);
    router.back();
  };

  const handleTogglePinned = async () => {
    const next = !pinned;
    setPinned(next);
    await updateMemory(item.id, { pinned: next });
  };

  const handleToggleArchived = async () => {
    const next = !archived;
    setArchived(next);
    await updateMemory(item.id, { archived: next });
  };

  const handleDuplicate = async () => {
    await duplicateMemory(item.id);
    router.back();
  };

  // Debounced auto-save function
  const debouncedSave = useCallback(
    (newTitle: string, newContent: string, newTags: string) => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }

      saveTimeoutRef.current = setTimeout(async () => {
        setIsLoading(true);
        try {
          // Convert tags string to array
          const tagsArray = newTags
            .split(',')
            .map(tag => tag.trim())
            .filter(tag => tag.length > 0);

          await updateMemory(item.id, {
            content: newContent,
            title: newTitle,
            tags: tagsArray,
          });
        } catch (error) {
          console.error('Error auto-saving memory:', error);
        } finally {
          setIsLoading(false);
        }
      }, 500);
    },
    [item.id, updateMemory]
  );

  const handleTitleChange = (text: string) => {
    setTitle(text);
    debouncedSave(text, textContent, tags);
  };

  const handleTagsChange = (text: string) => {
    setTags(text);
    debouncedSave(title, textContent, text);
  };

  const handleTextChange = (text: string) => {
    setTextContent(text);
    debouncedSave(title, text, tags);
  };

  return (
    <Screen>
      <ScreenHeader
        title={t('nav.note')}
        left={<IconButton icon={ArrowLeft} label={t('common.back')} onPress={() => router.back()} />}
        right={
          <>
            {isLoading ? <ActivityIndicator size="small" /> : null}
            <IconButton
              icon={pinned ? PinOff : Pin}
              label={
                pinned
                  ? t('notes.unpin', { title })
                  : t('notes.pin', { title })
              }
              onPress={handleTogglePinned}
            />
            <IconButton
              icon={archived ? ArchiveRestore : Archive}
              label={
                archived
                  ? t('notes.unarchive', { title })
                  : t('notes.archive', { title })
              }
              onPress={handleToggleArchived}
            />
            <IconButton
              icon={Copy}
              label={t('notes.duplicate')}
              onPress={handleDuplicate}
            />
            <IconButton icon={Trash2} label="Delete note" onPress={handleDelete} />
          </>
        }
      />

      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
        style={isEditing ? { maxHeight: Dimensions.get('window').height - 120 } : undefined}>
        <ScrollView
          ref={scrollViewRef}
          className="flex-1"
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 120 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive">
          <Card className="mt-1 gap-1 rounded-2xl p-4">
            <Text className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
              Title
            </Text>
            <Input
              ref={titleInputRef as InputRefProp}
              value={title}
              onChangeText={handleTitleChange}
              placeholder="Title"
              multiline={true}
              returnKeyType="next"
              onSubmitEditing={() => tagsInputRef.current?.focus()}
              blurOnSubmit={false}
              className="h-auto border-0 bg-card px-0 py-2 text-2xl font-semibold leading-7 shadow-none dark:bg-card"
            />

            <Separator className="my-3" />

            <Text className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
              {t('tags.label')}
            </Text>
            <Input
              ref={tagsInputRef as InputRefProp}
              value={tags}
              onChangeText={handleTagsChange}
              placeholder={t('tags.placeholder')}
              multiline={false}
              returnKeyType="next"
              onSubmitEditing={() => contentInputRef.current?.focus()}
              blurOnSubmit={false}
              className="h-auto border-0 bg-card px-0 py-2 text-sm shadow-none dark:bg-card"
            />

            <Separator className="my-3" />

            <Text className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
              Note
            </Text>
            <Input
              ref={contentInputRef as InputRefProp}
              multiline={true}
              value={textContent}
              onChangeText={handleTextChange}
              placeholder="Note"
              textAlignVertical="top"
              scrollEnabled={false}
              className="h-auto min-h-[200px] border-0 bg-card px-0 py-2 text-base leading-6 shadow-none dark:bg-card"
            />
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>

      <View className="items-center border-t border-border px-5 py-3">
        <Text className="text-xs text-muted-foreground">
          Edited{' '}
          {item.created_at
            ? new Date(item.created_at).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
                hour12: true,
              })
            : 'just now'}
        </Text>
      </View>
    </Screen>
  );
};

export default DetailsPage;
