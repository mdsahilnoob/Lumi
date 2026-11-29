import * as React from 'react';
import { useRef, useCallback } from 'react';
import { View, ScrollView, ActivityIndicator, Keyboard, TextInput } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, BookOpen, Trash2 } from '@/lib/icons';
import { useReflectionStore } from '../store/reflectionStore';
import { DateTime } from 'luxon';
import { Screen, ScreenHeader, EmptyState } from '@/components/app/screen';
import { IconButton } from '@/components/app/icon-button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

type InputRefProp = React.ComponentProps<typeof Input>['ref'];

const ReflectionDetails = () => {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const reflections = useReflectionStore(state => state.reflections);
  const { updateReflection, deleteReflection } = useReflectionStore();
  const reflection = reflections.find(r => r.id === Number(id));
  const [isLoading, setIsLoading] = React.useState(false);
  const [textContent, setTextContent] = React.useState(reflection?.content || '');
  const [isEditing, setIsEditing] = React.useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = React.useState(false);

  // Parse content to separate prompt and response
  const parseContent = (content: string) => {
    const lines = content.split('\n');
    const promptLineIndex = lines.findIndex(line => line.toLowerCase().startsWith('prompt:'));

    if (promptLineIndex === -1) {
      return { prompt: '', response: content };
    }

    const prompt = lines[promptLineIndex].substring(7).trim(); // Remove "prompt:" and trim
    const response = lines
      .slice(promptLineIndex + 1)
      .join('\n')
      .trim();

    return { prompt, response };
  };

  const { prompt, response } = parseContent(textContent);
  const [responseContent, setResponseContent] = React.useState(response);
  const scrollViewRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const saveTimeoutRef = useRef<NodeJS.Timeout | undefined>(undefined);
  const contentInputRef = React.useRef<React.ComponentRef<typeof TextInput>>(null);

  React.useEffect(() => {
    const keyboardDidShowListener = Keyboard.addListener('keyboardDidShow', () => {
      setIsEditing(true);
    });
    const keyboardDidHideListener = Keyboard.addListener('keyboardDidHide', () => {
      setIsEditing(false);
    });

    return () => {
      keyboardDidShowListener?.remove();
      keyboardDidHideListener?.remove();
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, []);

  const handleDelete = () => {
    setShowDeleteConfirm(true);
  };

  const handleConfirmDelete = async () => {
    if (reflection?.id) {
      await deleteReflection(reflection.id);
      setShowDeleteConfirm(false);
      router.back();
    }
  };

  const handleCancelDelete = () => {
    setShowDeleteConfirm(false);
  };

  const debouncedSave = useCallback(
    (newContent: string) => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }

      saveTimeoutRef.current = setTimeout(async () => {
        if (!reflection?.id) return;
        setIsLoading(true);
        try {
          await updateReflection(reflection.id, { content: newContent });
        } catch (error) {
          console.error('Error auto-saving reflection:', error);
        } finally {
          setIsLoading(false);
        }
      }, 500);
    },
    [reflection?.id, updateReflection]
  );

  const handleTextChange = (text: string) => {
    setResponseContent(text);
    // Reconstruct full content with prompt and response
    const fullContent = prompt ? `prompt: ${prompt}\n\n${text}` : text;
    setTextContent(fullContent);
    debouncedSave(fullContent);
  };

  if (!reflection) {
    return (
      <Screen>
        <ScreenHeader
          title="Reflection"
          left={<IconButton icon={ArrowLeft} label="Back" onPress={() => router.back()} />}
        />
        <EmptyState
          icon={BookOpen}
          title="Reflection not found"
          description="This entry may have been deleted."
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScreenHeader
        title={DateTime.fromISO(reflection.date).toFormat('MMMM d')}
        left={<IconButton icon={ArrowLeft} label="Back" onPress={() => router.back()} />}
        right={
          <>
            {isLoading ? <ActivityIndicator size="small" /> : null}
            <IconButton icon={Trash2} label="Delete reflection" onPress={handleDelete} />
          </>
        }
      />

      <ScrollView
        ref={scrollViewRef}
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40, paddingTop: 12 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled">
        {prompt ? (
          <Card className="mb-4 gap-2 rounded-2xl p-4">
            <Text className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
              Prompt
            </Text>
            <Text className="text-base leading-6 text-foreground">{prompt}</Text>
          </Card>
        ) : null}

        <Card className="rounded-2xl p-4">
          <Input
            ref={contentInputRef as InputRefProp}
            multiline={true}
            value={responseContent}
            onChangeText={handleTextChange}
            placeholder={prompt ? 'Your response...' : 'How was your day?'}
            textAlignVertical="top"
            scrollEnabled={false}
            className="h-auto min-h-[200px] border-0 bg-card px-0 py-0 text-base leading-6 shadow-none dark:bg-card"
          />
        </Card>

        {!isEditing ? <View className="h-4" /> : null}
      </ScrollView>

      <Dialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <DialogContent className="rounded-2xl">
          <DialogHeader>
            <DialogTitle>Delete reflection?</DialogTitle>
            <DialogDescription>
              This action cannot be undone. Are you sure you want to delete this reflection?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" className="rounded-full" onPress={handleCancelDelete}>
              <Text>Cancel</Text>
            </Button>
            <Button variant="destructive" className="rounded-full" onPress={handleConfirmDelete}>
              <Text>Delete</Text>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Screen>
  );
};

export default ReflectionDetails;
