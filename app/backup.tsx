import React from 'react';
import { Alert, ScrollView, View } from 'react-native';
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
import { useTranslation, type TranslationKey } from '@/utils/i18n';
import { backupAgeDays, getLastBackupAt, isBackupDue, markBackupCompleted } from '@/utils/backupHealth';
import { cn } from '@/lib/utils';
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
  const [lastBackupAt, setLastBackupAt] = React.useState<string | null>(null);

  React.useEffect(() => {
    getLastBackupAt().then(setLastBackupAt);
  }, []);

  const backupAge = backupAgeDays(lastBackupAt);
  const backupDue = isBackupDue(lastBackupAt);
  const lastBackupLabel =
    backupAge === null
      ? t('backup.never')
      : backupAge === 0
        ? t('backup.lastToday')
        : backupAge === 1
          ? t('backup.lastYesterday')
          : t('backup.lastDays', { count: backupAge });

  const run = async (
    kind: 'json' | 'csv' | 'import' | 'encrypted',
    action: () => Promise<string>
  ) => {
    setBusy(kind);
    setMessage(null);
    try {
      const result = await action();
      setMessage(result);
      if (kind !== 'import') {
        const at = new Date().toISOString();
        await markBackupCompleted(at);
        setLastBackupAt(at);
      }
    } catch (error: any) {
      const knownErrors: Record<string, TranslationKey> = {
        'Use a password with at least 6 characters.': 'backup.errorShortPassword',
        'This file is not a valid Lumi backup.': 'backup.errorInvalidFile',
        'This backup is encrypted. Enter its password and try again.':
          'backup.errorEncryptedFile',
      };
      const knownKey = knownErrors[error?.message];
      Alert.alert(
        t('backup.errorTitle'),
        knownKey ? t(knownKey) : (error?.message ?? t('backup.tryAgain'))
      );
    } finally {
      setBusy(null);
    }
  };

  const handleImport = () => {
    Alert.alert(
      t('backup.restoreTitle'),
      t('backup.restoreMessage'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('backup.restoreAction'),
          style: 'destructive',
          onPress: () =>
            run('import', async () => {
              const result = await importJsonBackup(importPassword || undefined);
              if (result.canceled || !result.counts) return t('backup.importCancelled');
              const { counts } = result;
              await Promise.all([
                useTaskStore.getState().refreshTasks(),
                useMemoryStore.getState().refreshMemories(),
                useHabitStore.getState().refreshHabits(),
                useHabitStore.getState().refreshArchivedHabits(),
                useReflectionStore.getState().refreshReflections(),
              ]);
              await updateTodayWidget();
              return t('backup.restoredCounts', counts);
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
            label={t('common.back')}
            onPress={() => router.back()}
          />
        }
      />

      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ gap: 16, paddingHorizontal: 20, paddingBottom: 32 }}>
        <Card
          className={cn(
            'rounded-2xl',
            backupDue ? 'border-destructive/40 bg-destructive/5' : 'border-primary/30'
          )}>
          <CardContent className="flex-row items-center gap-3 p-4">
            <View className={cn('rounded-xl p-2.5', backupDue ? 'bg-destructive/10' : 'bg-muted')}>
              <Icon
                as={CircleAlert}
                size={18}
                className={backupDue ? 'text-destructive' : 'text-muted-foreground'}
              />
            </View>
            <View className="flex-1">
              <Text className="text-base font-medium">{t('backup.healthTitle')}</Text>
              <Text className="text-xs text-muted-foreground">{lastBackupLabel}</Text>
              <Text
                className={cn(
                  'text-xs',
                  backupDue ? 'text-destructive' : 'text-muted-foreground'
                )}>
                {backupDue ? t('backup.due') : t('backup.safe')}
              </Text>
            </View>
          </CardContent>
        </Card>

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
                  return t('backup.jsonReady');
                })
              }>
              <Icon as={Download} size={16} />
              <Text>{busy === 'json' ? t('backup.preparing') : t('backup.exportJson')}</Text>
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
              placeholder={t('backup.passwordPlaceholder')}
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
                  return t('backup.encryptedReady');
                })
              }>
              <Icon as={Lock} size={16} />
              <Text>{busy === 'encrypted' ? t('backup.encrypting') : t('backup.exportEncrypted')}</Text>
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
                  return t('backup.csvReady');
                })
              }>
              <Icon as={Upload} size={16} />
              <Text>{busy === 'csv' ? t('backup.preparing') : t('backup.exportCsv')}</Text>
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
              <Text>{busy === 'import' ? t('backup.restoring') : t('backup.import')}</Text>
            </Button>
            <Input
              value={importPassword}
              onChangeText={setImportPassword}
              placeholder={t('backup.importPasswordPlaceholder')}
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
      </ScrollView>
    </Screen>
  );
}
