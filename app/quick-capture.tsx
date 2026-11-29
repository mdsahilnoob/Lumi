import React from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';
import { useRouter } from 'expo-router';
import { DateTime } from 'luxon';
import { BookOpen, Check, ListTodo, NotebookPen } from '@/lib/icons';
import { Screen, ScreenHeader } from '@/components/app/screen';
import { Text } from '@/components/ui/text';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { IconButton } from '@/components/app/icon-button';
import { useTaskStore } from './store/taskStore';
import { useMemoryStore } from './store/memoryStore';
import { useReflectionStore } from './store/reflectionStore';
import { clientTools } from '@/utils/tools';
import { parseTaskInput } from '@/utils/taskParser';
import { useTranslation, type TranslationKey } from '@/utils/i18n';

type Kind = 'task' | 'note' | 'reflection';

const KINDS: { key: Kind; labelKey: TranslationKey; icon: typeof ListTodo }[] = [
  { key: 'task', labelKey: 'quick.task', icon: ListTodo },
  { key: 'note', labelKey: 'quick.note', icon: NotebookPen },
  { key: 'reflection', labelKey: 'quick.reflection', icon: BookOpen },
];

export default function QuickCaptureScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const [kind, setKind] = React.useState<Kind>('task');
  const [text, setText] = React.useState('');
  const [saving, setSaving] = React.useState(false);
  const [saved, setSaved] = React.useState(false);

  const save = async () => {
    if (!text.trim() || saving) return;
    setSaving(true);
    try {
      if (kind === 'task') {
        const parsed = parseTaskInput(text.trim());
        await clientTools.addTask(parsed as any);
        await useTaskStore.getState().refreshTasks();
      } else if (kind === 'note') {
        const title = text.trim().split(/\s+/).slice(0, 3).join(' ');
        await clientTools.addMemory({ title, content: text.trim(), tags: ['quick'] });
        await useMemoryStore.getState().refreshMemories();
      } else {
        await clientTools.addReflection({
          date: DateTime.now().toISODate() || '',
          content: text.trim(),
        });
        await useReflectionStore.getState().refreshReflections();
      }
      setSaved(true);
      setText('');
      setTimeout(() => {
        setSaved(false);
        router.back();
      }, 400);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen>
      <ScreenHeader
        title={t('nav.quickCapture')}
        subtitle={t('quick.subtitle')}
        right={<IconButton icon={Check} label="Save" onPress={save} />}
      />
      <KeyboardAvoidingView
        className="flex-1 px-5"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View className="flex-row gap-2">
          {KINDS.map(item => (
            <Button
              key={item.key}
              size="sm"
              variant={kind === item.key ? 'default' : 'outline'}
              className="flex-1 rounded-full"
              onPress={() => setKind(item.key)}>
              <Icon as={item.icon} size={14} />
              <Text>{t(item.labelKey)}</Text>
            </Button>
          ))}
        </View>

        <View className="mt-4 flex-1">
          <Input
            value={text}
            onChangeText={setText}
            placeholder={
              kind === 'task'
                ? t('quick.taskPlaceholder')
                : kind === 'note'
                  ? t('quick.notePlaceholder')
                  : t('quick.reflectionPlaceholder')
            }
            multiline
            className="min-h-40 rounded-2xl border border-input bg-card p-4"
            textAlignVertical="top"
            autoFocus
          />
        </View>

        <View className="pb-6">
          <Button
            size="lg"
            className="rounded-full"
            disabled={!text.trim() || saving}
            onPress={save}>
            <Icon as={Check} size={18} />
            <Text>{saved ? 'Saved' : saving ? 'Saving…' : t('quick.save')}</Text>
          </Button>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}
