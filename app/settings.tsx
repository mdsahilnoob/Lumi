import React, { useState } from 'react';
import { Alert, Linking, Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  Archive,
  Bell,
  ChevronDown,
  ChevronRight,
  Coffee,
  Heart,
  Moon,
  Pencil,
  Sun,
  User,
} from '@/lib/icons';
import { Screen, ScreenHeader, SectionTitle } from '@/components/app/screen';
import { Card, CardContent } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { Icon } from '@/components/ui/icon';
import { IconButton } from '@/components/app/icon-button';
import type { ThemeMode } from './store/themeStore';
import { useThemeStore } from './store/themeStore';
import { useAccentStore, ACCENTS, type Accent } from './store/accentStore';
import { useLanguageStore } from './store/languageStore';
import { useTranslation } from '@/utils/i18n';
import { useUserStore } from './store/userStore';
import { ReflectionReminderService } from '@/utils/reflectionReminder';

const THEME_OPTIONS: { value: ThemeMode; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' },
];

export default function SettingsPage() {
  const router = useRouter();
  const { mode, setTheme } = useThemeStore();
  const { accent, setAccent } = useAccentStore();
  const { language, setLanguage } = useLanguageStore();
  const { t } = useTranslation();
  const {
    username,
    updateUsername,
    reflectionRemindersEnabled,
    setReflectionRemindersEnabled,
  } = useUserStore();
  const [newUsername, setNewUsername] = useState(username);
  const [isEditingUsername, setIsEditingUsername] = useState(false);
  const [supportExpanded, setSupportExpanded] = useState(false);

  const handleUsernameUpdate = async () => {
    if (newUsername.trim() === '') {
      Alert.alert('Error', 'Username cannot be empty');
      return;
    }

    try {
      await updateUsername(newUsername.trim());
      setIsEditingUsername(false);
    } catch {
      Alert.alert('Error', 'Failed to update username');
    }
  };

  const handleSupportMe = () => {
    Linking.openURL('https://coff.ee/taratdev').catch(() => {
      Alert.alert('Error', 'Could not open link');
    });
  };

  return (
    <Screen>
      <ScreenHeader
        title={t('settings.title')}
        left={
          <IconButton
            icon={ChevronRight}
            label="Back"
            className="rotate-180"
            onPress={() => router.back()}
          />
        }
      />

      <View className="flex-1 px-5">
        <SectionTitle>{t('settings.profile')}</SectionTitle>
        <Card className="rounded-2xl">
          <CardContent className="p-4">
            {isEditingUsername ? (
              <View className="gap-3">
                <Input
                  value={newUsername}
                  onChangeText={setNewUsername}
                  placeholder="Enter your username"
                  autoFocus
                />
                <View className="flex-row justify-end gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onPress={() => {
                      setNewUsername(username);
                      setIsEditingUsername(false);
                    }}>
                    <Text>Cancel</Text>
                  </Button>
                  <Button size="sm" onPress={handleUsernameUpdate}>
                    <Text>Save</Text>
                  </Button>
                </View>
              </View>
            ) : (
              <View className="flex-row items-center justify-between">
                <View className="flex-row items-center gap-3">
                  <View className="rounded-full bg-muted p-2.5">
                    <Icon as={User} size={18} />
                  </View>
                  <Text className="text-base font-medium">{username || 'Add your name'}</Text>
                </View>
                <IconButton
                  icon={Pencil}
                  label="Edit username"
                  onPress={() => setIsEditingUsername(true)}
                />
              </View>
            )}
          </CardContent>
        </Card>

        <SectionTitle>{t('settings.appearance')}</SectionTitle>
        <Card className="rounded-2xl">
          <CardContent className="gap-4 p-4">
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-3">
                <Icon as={mode === 'dark' ? Moon : Sun} size={18} />
                <Text className="text-base">{t('settings.theme')}</Text>
              </View>
              <Text className="text-sm capitalize text-muted-foreground">{mode}</Text>
            </View>
            <View className="flex-row gap-2">
              {THEME_OPTIONS.map(option => (
                <Button
                  key={option.value}
                  size="sm"
                  variant={mode === option.value ? 'default' : 'outline'}
                  className="flex-1 rounded-full"
                  onPress={() => setTheme(option.value)}>
                  <Text>{t(`settings.${option.value}` as any)}</Text>
                </Button>
              ))}
            </View>

            <View className="gap-2">
              <Text className="text-sm text-muted-foreground">{t('settings.accent')}</Text>
              <View className="flex-row gap-3">
                {(Object.keys(ACCENTS) as Accent[]).map(key => (
                  <Pressable
                    key={key}
                    accessibilityLabel={`${ACCENTS[key].label} accent`}
                    onPress={() => setAccent(key)}
                    className={
                      accent === key
                        ? 'size-8 items-center justify-center rounded-full border-2 border-foreground'
                        : 'size-8 items-center justify-center rounded-full border-2 border-transparent'
                    }>
                    <View
                      className="size-6 rounded-full"
                      style={{ backgroundColor: ACCENTS[key].preview }}
                    />
                  </Pressable>
                ))}
              </View>
            </View>
          </CardContent>
        </Card>

        <SectionTitle>{t('settings.language')}</SectionTitle>
        <Card className="rounded-2xl">
          <CardContent className="flex-row gap-2 p-4">
            <Button
              variant={language === 'en' ? 'default' : 'outline'}
              className="flex-1 rounded-full"
              onPress={() => setLanguage('en')}>
              <Text>English</Text>
            </Button>
            <Button
              variant={language === 'hi' ? 'default' : 'outline'}
              className="flex-1 rounded-full"
              onPress={() => setLanguage('hi')}>
              <Text>हिन्दी</Text>
            </Button>
          </CardContent>
        </Card>

        <SectionTitle>{t('settings.reminders')}</SectionTitle>
        <Card className="rounded-2xl">
          <CardContent className="flex-row items-center justify-between p-4">
            <View className="flex-1 flex-row items-center gap-3">
              <Icon as={Bell} size={18} />
              <View className="flex-1">
                <Text className="text-base">{t('settings.dailyReflection')}</Text>
                <Text className="text-xs text-muted-foreground">
                  {t('settings.reminderHint')}
                </Text>
              </View>
            </View>
            <Switch
              checked={reflectionRemindersEnabled}
              onCheckedChange={async value => {
                try {
                  await setReflectionRemindersEnabled(value);
                  if (value) {
                    await ReflectionReminderService.checkAndScheduleReminder();
                  } else {
                    await ReflectionReminderService.onReflectionAdded();
                  }
                } catch {
                  Alert.alert('Error', 'Failed to update reminder setting');
                }
              }}
            />
          </CardContent>
        </Card>

        <SectionTitle>{t('settings.data')}</SectionTitle>
        <Card className="rounded-2xl">
          <CardContent className="flex-row items-center justify-between p-4">
            <View className="flex-1 flex-row items-center gap-3">
              <Icon as={Archive} size={18} />
              <View className="flex-1">
                <Text className="text-base">{t('settings.backupRestore')}</Text>
                <Text className="text-xs text-muted-foreground">
                  {t('settings.backupHint')}
                </Text>
              </View>
            </View>
            <Button
              variant="outline"
              size="sm"
              className="rounded-full"
              onPress={() => router.push('/backup')}>
              <Text>{t('settings.open')}</Text>
            </Button>
          </CardContent>
        </Card>

        <SectionTitle>{t('settings.support')}</SectionTitle>
        <Card className="rounded-2xl">
          <CardContent className="p-0">
            <Button
              variant="ghost"
              className="h-auto flex-row items-center justify-between rounded-2xl p-4"
              onPress={() => setSupportExpanded(prev => !prev)}>
              <View className="flex-row items-center gap-3">
                <Icon as={Heart} size={18} />
                <Text className="text-base">Support Lumi</Text>
              </View>
              <Icon as={supportExpanded ? ChevronDown : ChevronRight} size={18} />
            </Button>
            {supportExpanded ? (
              <>
                <Separator />
                <View className="gap-3 p-4">
                  <Text className="text-sm leading-6 text-muted-foreground">
                    Hi! I'm Tarat, a solo developer building Lumi. If the app helps you, you can
                    buy me a coffee — thank you!
                  </Text>
                  <Button onPress={handleSupportMe} className="rounded-full">
                    <Icon as={Coffee} size={16} />
                    <Text>Buy me a coffee</Text>
                  </Button>
                </View>
              </>
            ) : null}
          </CardContent>
        </Card>

        <View className="items-center py-8">
          <Text className="text-xs text-muted-foreground">Lumi 1.10.1</Text>
        </View>
      </View>
    </Screen>
  );
}
