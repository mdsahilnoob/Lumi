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

interface OnboardingScreensProps {
  onComplete: (username: string) => void;
}

const FEATURES = [
  {
    title: 'Smart Task Input',
    description: 'Type naturally — Lumi figures out what you need to do and when.',
    icon: ListTodo,
  },
  {
    title: 'Effortless Notes',
    description: 'Capture ideas with tags, then find them again in seconds.',
    icon: NotebookPen,
  },
  {
    title: 'Visual Streaks',
    description: 'Build habits and watch your progress fill in week after week.',
    icon: Flame,
  },
  {
    title: 'Daily Reflection',
    description: 'Guided prompts help you reflect and grow every single day.',
    icon: BookOpen,
  },
];

export const OnboardingScreens: React.FC<OnboardingScreensProps> = ({ onComplete }) => {
  const [currentScreen, setCurrentScreen] = React.useState(0);
  const [username, setUsername] = React.useState('');
  const { setOnboardingComplete } = useUserStore();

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
                    Welcome to Lumi
                  </Text>
                  <Text className="text-center text-base text-muted-foreground">
                    Your personal productivity companion
                  </Text>
                </View>
              </View>

              <View className="gap-3">
                <Input
                  value={username}
                  onChangeText={setUsername}
                  placeholder="Enter your name"
                  onSubmitEditing={handleUsernameSubmit}
                  returnKeyType="done"
                  autoFocus
                />
                <Button
                  size="lg"
                  className="rounded-full"
                  disabled={!username.trim()}
                  onPress={handleUsernameSubmit}>
                  <Text>Continue</Text>
                  <Icon as={ArrowRight} size={18} />
                </Button>
              </View>

              <Text className="text-center text-sm text-muted-foreground">
                Let's build better streaks together ✨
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
                  <Text>Skip</Text>
                </Button>
              </View>

              <View className="flex-1 items-center justify-center gap-6">
                <Card className="w-full rounded-3xl border-dashed">
                  <CardContent className="items-center gap-4 p-8">
                    <View className="rounded-2xl bg-muted p-5">
                      <Icon as={FEATURES[currentScreen - 1].icon} size={40} />
                    </View>
                    <Text className="text-center text-2xl font-semibold">
                      {FEATURES[currentScreen - 1].title}
                    </Text>
                    <Text className="text-center text-base leading-6 text-muted-foreground">
                      {FEATURES[currentScreen - 1].description}
                    </Text>
                  </CardContent>
                </Card>

                <Button size="lg" className="w-full rounded-full" onPress={handleNext}>
                  <Text>
                    {currentScreen === FEATURES.length ? 'Get started' : 'Next'}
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
