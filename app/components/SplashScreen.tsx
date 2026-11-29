import React from 'react';
import { View } from 'react-native';
import { Sparkles } from '@/lib/icons';
import { Text } from '@/components/ui/text';
import { Icon } from '@/components/ui/icon';
import { useTranslation } from '@/utils/i18n';

export const SplashScreen = () => {
  const { t } = useTranslation();
  return (
  <View className="flex-1 items-center justify-center gap-4 bg-background">
    <View className="size-20 items-center justify-center rounded-3xl bg-primary">
      <Icon as={Sparkles} size={36} className="text-primary-foreground" />
    </View>
    <Text className="text-2xl font-semibold tracking-tight">Lumi</Text>
    <Text className="text-sm text-muted-foreground">{t('splash.tagline')}</Text>
  </View>
  );
};
