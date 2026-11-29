import React from 'react';
import { KeyboardAvoidingView, Platform, Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { DateTime } from 'luxon';
import { ChevronRight, Sparkles } from '@/lib/icons';
import { useReflectionStore } from './store/reflectionStore';
import InputContainer from './components/inputContainer';
import { ReflectionPrompt } from './components/ReflectionPrompt';
import { Screen, ScreenHeader, EmptyState } from '@/components/app/screen';
import { Card, CardContent } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { Icon } from '@/components/ui/icon';
import { IconButton } from '@/components/app/icon-button';
import { useTranslation } from '@/utils/i18n';

const parseContent = (content: string) => {
  const lines = content.split('\n');
  const promptLineIndex = lines.findIndex(line => line.toLowerCase().startsWith('prompt:'));
  if (promptLineIndex === -1) return { prompt: '', response: content };

  const prompt = lines[promptLineIndex].substring(7).trim();
  const response = lines.slice(promptLineIndex + 1).join('\n').trim();
  return { prompt, response };
};

export default function Reflections() {
  const router = useRouter();
  const { t } = useTranslation();
  const [refreshing, setRefreshing] = React.useState(false);
  const [userResponse, setUserResponse] = React.useState('');
  const [selectedPrompt, setSelectedPrompt] = React.useState<string | undefined>();
  const [isRecording, setIsRecording] = React.useState(false);
  const { reflections, refreshReflections, addReflection } = useReflectionStore();

  React.useEffect(() => {
    refreshReflections();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshReflections();
    } finally {
      setRefreshing(false);
    }
  };

  const handleSubmit = async () => {
    if (!userResponse) return;

    let date = DateTime.now();
    let content = selectedPrompt ? `prompt: ${selectedPrompt}\n\n${userResponse}` : userResponse;

    const parts = userResponse.split(':');
    if (parts.length > 1) {
      const datePart = parts[0].trim();
      const responseContent = parts.slice(1).join(':').trim();
      const lastTwo = datePart.split(/\s+/).slice(-2);

      if (lastTwo.length === 2) {
        const formats = ['d MMMM', 'MMMM d', 'd MMM', 'MMM d'];
        const parsedDate = formats
          .map(format => DateTime.fromFormat(lastTwo.join(' '), format))
          .find(attempt => attempt.isValid);

        if (parsedDate?.isValid) {
          date = parsedDate.set({ year: DateTime.now().year });
          content = selectedPrompt
            ? `prompt: ${selectedPrompt}\n\n${responseContent}`
            : responseContent;
        }
      }
    }

    await addReflection(date.toISODate() || '', content);
    setUserResponse('');
    setSelectedPrompt(undefined);
    await refreshReflections();
  };

  const handlePromptSelect = (prompt: string) => {
    setSelectedPrompt(prev => (prev === prompt ? undefined : prompt));
  };

  return (
    <Screen>
      <ScreenHeader
        title={t('nav.reflections')}
        subtitle={t('reflections.subtitle')}
        right={
          <IconButton
            icon={Sparkles}
            label="Reflection wall"
            onPress={() => {
              if (reflections.length > 0) router.push('/reflection-wall');
            }}
          />
        }
      />

      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View className="flex-1 px-5">
          <ScrollView
            className="flex-1"
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#71717a" />
            }
            contentContainerStyle={{ gap: 12, paddingBottom: 12 }}>
            <ReflectionPrompt
              onPromptSelect={handlePromptSelect}
              selectedPrompt={selectedPrompt}
            />

            <View className="gap-2">
              <Text className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                {t('reflections.entries')}
              </Text>

              {reflections.length === 0 ? (
                <EmptyState
                  icon={Sparkles}
                  title={t('reflections.emptyTitle')}
                  description={t('reflections.emptyDescription')}
                />
              ) : (
                reflections.map(reflection => {
                  const { prompt, response } = parseContent(reflection.content);
                  return (
                    <Pressable
                      key={reflection.id}
                      onPress={() =>
                        router.push({
                          pathname: '/reflection/[id]',
                          params: { id: String(reflection.id) },
                        })
                      }>
                      <Card className="rounded-2xl">
                        <CardContent className="flex-row items-center gap-3 p-4">
                          <View className="flex-1 gap-1">
                            <Text className="text-xs font-medium text-muted-foreground">
                              {DateTime.fromISO(reflection.date).toFormat('MMMM d, yyyy')}
                            </Text>
                            {prompt ? (
                              <Text className="text-sm italic text-muted-foreground">
                                {prompt}
                              </Text>
                            ) : null}
                            <Text className="text-base" numberOfLines={2}>
                              {response}
                            </Text>
                          </View>
                          <Icon as={ChevronRight} size={18} className="text-muted-foreground" />
                        </CardContent>
                      </Card>
                    </Pressable>
                  );
                })
              )}
            </View>
          </ScrollView>

          <View className="pb-4">
            <InputContainer
              userResponse={userResponse}
              setUserResponse={setUserResponse}
              handleSubmit={handleSubmit}
              isRecording={isRecording}
              setIsRecording={setIsRecording}
              placeholder={t('reflections.placeholder')}
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}
