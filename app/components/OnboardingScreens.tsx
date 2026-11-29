import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { ArrowRight, BookOpen, Flame, ListTodo, NotebookPen, Sparkles } from '@/lib/icons';
import { Screen } from '@/components/app/screen';
import { Card, CardContent } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Icon } from '@/components/ui/icon';
import { useUserStore } from '../store/userStore';
import { useTranslation, type TranslationKey } from '@/utils/i18n';

interface OnboardingScreensProps {
  onComplete: (username: string) => void;
}

const FEATURES = [
  { key: 'tasks' as const, icon: ListTodo },
  { key: 'notes' as const, icon: NotebookPen },
  { key: 'streaks' as const, icon: Flame },
  { key: 'reflections' as const, icon: BookOpen },
];

export const OnboardingScreens: React.FC<OnboardingScreensProps> = ({ onComplete }) => {
  const [currentScreen, setCurrentScreen] = React.useState(0);
  const [username, setUsername] = React.useState('');
  const { setOnboardingComplete } = useUserStore();
  const { t } = useTranslation();

  const handleUsernameSubmit = () => {
    if (username.trim()) {
      setCurrentScreen(1);
    }
  };

  const handleSkipTour = async () => {
    await setOnboardingComplete(username);
    onComplete(username);
  };

  const handleNext = () => {
    if (currentScreen < FEATURES.length) {
      setCurrentScreen(currentScreen + 1);
    } else {
      handleSkipTour();
    }
  };

  return (
    <Screen>
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 24, paddingVertical: 32 }}
          keyboardShouldPersistTaps="handled">
          {currentScreen === 0 ? (
            <View className="flex-1 justify-center gap-8">
              <View className="items-center gap-4">
                <View className="size-16 items-center justify-center rounded-2xl bg-primary">
                  <Icon as={Sparkles} size={30} className="text-primary-foreground" />
                </View>
                <View className="items-center gap-1">
                  <Text className="text-center text-3xl font-semibold tracking-tight">
                    {t('onboarding.welcome')}
                  </Text>
                  <Text className="text-center text-base text-muted-foreground">
                    {t('onboarding.subtitle')}
                  </Text>
                </View>
              </View>

              <View className="gap-3">
                <Input
                  value={username}
                  onChangeText={setUsername}
                  placeholder={t('onboarding.enterName')}
                  onSubmitEditing={handleUsernameSubmit}
                  returnKeyType="done"
                  autoFocus
                />
                <Button
                  size="lg"
                  className="rounded-full"
                  disabled={!username.trim()}
                  onPress={handleUsernameSubmit}>
                  <Text>{t('onboarding.continue')}</Text>
                  <Icon as={ArrowRight} size={18} />
                </Button>
              </View>

              <Text className="text-center text-sm text-muted-foreground">
                {t('onboarding.footer')}
              </Text>
            </View>
          ) : (
            <View className="flex-1 gap-8">
              <View className="flex-row items-center justify-between">
                <View className="flex-row gap-1.5">
                  {Array.from({ length: FEATURES.length }).map((_, index) => (
                    <View
                      key={index}
                      className={
                        currentScreen === index + 1
                          ? 'h-1.5 w-6 rounded-full bg-primary'
                          : 'h-1.5 w-1.5 rounded-full bg-muted'
                      }
                    />
                  ))}
                </View>
                <Button variant="ghost" size="sm" onPress={handleSkipTour}>
                  <Text>{t('onboarding.skip')}</Text>
                </Button>
              </View>

              <View className="flex-1 items-center justify-center gap-6">
                <Card className="w-full rounded-3xl border-dashed">
                  <CardContent className="items-center gap-4 p-8">
                    <View className="rounded-2xl bg-muted p-5">
                      <Icon as={FEATURES[currentScreen - 1].icon} size={40} />
                    </View>
                    <Text className="text-center text-2xl font-semibold">
                      {t(
                        `onboarding.${FEATURES[currentScreen - 1].key}.title` as TranslationKey
                      )}
                    </Text>
                    <Text className="text-center text-base leading-6 text-muted-foreground">
                      {t(
                        `onboarding.${FEATURES[currentScreen - 1].key}.description` as TranslationKey
                      )}
                    </Text>
                  </CardContent>
                </Card>

                <Button size="lg" className="w-full rounded-full" onPress={handleNext}>
                  <Text>
                    {currentScreen === FEATURES.length
                      ? t('onboarding.getStarted')
                      : t('onboarding.next')}
                  </Text>
                  <Icon as={ArrowRight} size={18} />
                </Button>
              </View>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
};
