import React from 'react';
import { Alert, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronLeft, Download, Upload, Archive, CircleAlert, Lock } from '@/lib/icons';
import { Screen, ScreenHeader, SectionTitle } from '@/components/app/screen';
import { Card, CardContent } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Icon } from '@/components/ui/icon';
import { IconButton } from '@/components/app/icon-button';
import { useTaskStore } from './store/taskStore';
import { useMemoryStore } from './store/memoryStore';
import { useHabitStore } from './store/habitStore';
import { useReflectionStore } from './store/reflectionStore';
import { updateTodayWidget } from '@/utils/widgetData';
import { useTranslation } from '@/utils/i18n';
import {
  exportCsvFiles,
  exportEncryptedBackup,
  exportJsonBackup,
  importJsonBackup,
} from '@/utils/exportImport';

export default function BackupScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const [busy, setBusy] = React.useState<'json' | 'csv' | 'import' | 'encrypted' | null>(null);
  const [message, setMessage] = React.useState<string | null>(null);
  const [password, setPassword] = React.useState('');
  const [importPassword, setImportPassword] = React.useState('');

  const run = async (
    kind: 'json' | 'csv' | 'import' | 'encrypted',
    action: () => Promise<string>
  ) => {
    setBusy(kind);
    setMessage(null);
    try {
      const result = await action();
      setMessage(result);
    } catch (error: any) {
      Alert.alert('Something went wrong', error?.message ?? 'Please try again.');
    } finally {
      setBusy(null);
    }
  };

  const handleImport = () => {
    Alert.alert(
      'Restore a backup?',
      'This replaces all current tasks, notes, habits, reflections and recurring reminders on this device.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Restore',
          style: 'destructive',
          onPress: () =>
            run('import', async () => {
              const result = await importJsonBackup(importPassword || undefined);
              if (result.canceled || !result.counts) return 'Import cancelled.';
              const { counts } = result;
              await Promise.all([
                useTaskStore.getState().refreshTasks(),
                useMemoryStore.getState().refreshMemories(),
                useHabitStore.getState().refreshHabits(),
                useHabitStore.getState().refreshArchivedHabits(),
                useReflectionStore.getState().refreshReflections(),
              ]);
              await updateTodayWidget();
              return `Restored ${counts.tasks} tasks, ${counts.memories} notes, ${counts.habits} habits and ${counts.reflections} reflections.`;
            }),
        },
      ]
    );
  };

  return (
    <Screen>
      <ScreenHeader
        title={t('nav.backup')}
        subtitle={t('backup.subtitle')}
        left={
          <IconButton
            icon={ChevronLeft}
            label="Back"
            onPress={() => router.back()}
          />
        }
      />

      <View className="flex-1 gap-4 px-5">
        <Card className="rounded-2xl">
          <CardContent className="gap-4 p-4">
            <View className="flex-row items-center gap-3">
              <View className="rounded-xl bg-muted p-2.5">
                <Icon as={Archive} size={18} />
              </View>
              <View className="flex-1">
                <Text className="text-base font-medium">{t('backup.fullJson')}</Text>
                <Text className="text-xs text-muted-foreground">
                  {t('backup.fullJsonHint')}
                </Text>
              </View>
            </View>
            <Button
              className="rounded-full"
              disabled={busy !== null}
              onPress={() =>
                run('json', async () => {
                  await exportJsonBackup();
                  return 'Backup ready — choose where to save it.';
                })
              }>
              <Icon as={Download} size={16} />
              <Text>{busy === 'json' ? 'Preparing…' : t('backup.exportJson')}</Text>
            </Button>
          </CardContent>
        </Card>

        <Card className="rounded-2xl">
          <CardContent className="gap-4 p-4">
            <View className="flex-row items-center gap-3">
              <View className="rounded-xl bg-muted p-2.5">
                <Icon as={Lock} size={18} />
              </View>
              <View className="flex-1">
                <Text className="text-base font-medium">{t('backup.encrypted')}</Text>
                <Text className="text-xs text-muted-foreground">
                  {t('backup.encryptedHint')}
                </Text>
              </View>
            </View>
            <Input
              value={password}
              onChangeText={setPassword}
              placeholder="Password (min 6 characters)"
              secureTextEntry
              autoCapitalize="none"
            />
            <Button
              variant="outline"
              className="rounded-full"
              disabled={password.length < 6 || busy !== null}
              onPress={() =>
                run('encrypted', async () => {
                  await exportEncryptedBackup(password);
                  return 'Encrypted backup ready — choose where to save it.';
                })
              }>
              <Icon as={Lock} size={16} />
              <Text>{busy === 'encrypted' ? 'Encrypting…' : t('backup.exportEncrypted')}</Text>
            </Button>
          </CardContent>
        </Card>

        <Card className="rounded-2xl">
          <CardContent className="gap-4 p-4">
            <View className="flex-row items-center gap-3">
              <View className="rounded-xl bg-muted p-2.5">
                <Icon as={Download} size={18} />
              </View>
              <View className="flex-1">
                <Text className="text-base font-medium">{t('backup.spreadsheet')}</Text>
                <Text className="text-xs text-muted-foreground">
                  {t('backup.spreadsheetHint')}
                </Text>
              </View>
            </View>
            <Button
              variant="outline"
              className="rounded-full"
              disabled={busy !== null}
              onPress={() =>
                run('csv', async () => {
                  await exportCsvFiles();
                  return 'CSV files ready — choose where to save them.';
                })
              }>
              <Icon as={Upload} size={16} />
              <Text>{busy === 'csv' ? 'Preparing…' : t('backup.exportCsv')}</Text>
            </Button>
          </CardContent>
        </Card>

        <SectionTitle>{t('backup.restore')}</SectionTitle>
        <Card className="rounded-2xl">
          <CardContent className="gap-4 p-4">
            <View className="flex-row items-center gap-3">
              <View className="rounded-xl bg-muted p-2.5">
                <Icon as={Upload} size={18} />
              </View>
              <View className="flex-1">
                <Text className="text-base font-medium">{t('backup.importJson')}</Text>
                <Text className="text-xs text-muted-foreground">
                  {t('backup.importHint')}
                </Text>
              </View>
            </View>
            <Button
              variant="destructive"
              className="rounded-full"
              disabled={busy !== null}
              onPress={handleImport}>
              <Icon as={Upload} size={16} />
              <Text>{busy === 'import' ? 'Restoring…' : t('backup.import')}</Text>
            </Button>
            <Input
              value={importPassword}
              onChangeText={setImportPassword}
              placeholder="Password (only for encrypted backups)"
              secureTextEntry
              autoCapitalize="none"
            />
          </CardContent>
        </Card>

        {message ? (
          <Card className="rounded-2xl border-primary/40 bg-muted/40">
            <CardContent className="flex-row items-center gap-2 p-3">
              <Icon as={CircleAlert} size={16} className="text-muted-foreground" />
              <Text className="flex-1 text-xs text-muted-foreground">{message}</Text>
            </CardContent>
          </Card>
        ) : null}
      </View>
    </Screen>
  );
}
