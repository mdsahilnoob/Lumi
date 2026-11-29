import React from 'react';
import { Pressable, View } from 'react-native';
import { RefreshCw } from '@/lib/icons';
import { Text } from '@/components/ui/text';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { useTranslation } from '@/utils/i18n';

const PROMPTS = [
  'What was the most enjoyable activity you did today and why did it stand out?',
  'Tell me about one small interaction today that lifted your mood',
  'What was the best part of your morning/afternoon/evening today?',
  'Describe a moment of connection you had with someone today',
  'What made you laugh out loud today?',
  'What was the most satisfying task you completed today?',
  'Tell me about a moment today when you felt loved or cared for',
  'What unexpected good thing happened to you today?',
  'What did you spend most of your time doing today?',
  'Describe the first thing you remember from when you woke up',
  'What did you learn about yourself today?',
  'What would you do differently if you could replay today?',
  'What part of today felt empty or meaningless?',
  'Tell me about something that triggered sadness or grief today',
  'What made you feel lonely today?',
];

interface ReflectionPromptProps {
  onPromptSelect: (prompt: string) => void;
  selectedPrompt?: string;
}

export const ReflectionPrompt: React.FC<ReflectionPromptProps> = ({
  onPromptSelect,
  selectedPrompt,
}) => {
  const [currentPrompt, setCurrentPrompt] = React.useState(
    () => PROMPTS[Math.floor(Math.random() * PROMPTS.length)]
  );
  const { t } = useTranslation();

  const getNewPrompt = () => {
    let newPrompt = currentPrompt;
    while (newPrompt === currentPrompt) {
      newPrompt = PROMPTS[Math.floor(Math.random() * PROMPTS.length)];
    }
    setCurrentPrompt(newPrompt);
  };

  return (
    <View className="gap-2 rounded-2xl border border-border bg-muted/40 p-4">
      <View className="flex-row items-center justify-between">
        <Text className="text-xs font-medium text-muted-foreground">
          {selectedPrompt ? t('prompt.selected') : t('prompt.tap')}
        </Text>
        <Button
          testID="reflection-prompt-refresh"
          variant="ghost"
          size="icon"
          className="size-8 rounded-full"
          accessibilityLabel={t('prompt.new')}
          onPress={getNewPrompt}>
          <Icon as={RefreshCw} size={14} className="text-muted-foreground" />
        </Button>
      </View>

      <Pressable testID="reflection-prompt" onPress={() => onPromptSelect(currentPrompt)}>
        <Text
          className={
            selectedPrompt
              ? 'text-base font-medium text-foreground'
              : 'text-base text-foreground'
          }>
          {currentPrompt}
        </Text>
      </Pressable>
    </View>
  );
};
