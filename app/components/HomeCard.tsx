import React from 'react';
import { Pressable, View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { Card, CardContent } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { Icon } from '@/components/ui/icon';
import { cn } from '@/lib/utils';

type HomeCardProps = {
  title: string;
  icon: LucideIcon;
  onPress: () => void;
  disabled?: boolean;
  subtitle?: string;
};

const getSubtitle = (title: string) => {
  if (title === 'Tasks') return 'Todos and reminders';
  if (title === 'Notes') return 'Capture ideas';
  if (title === 'Habits' || title === 'Streaks') return 'Build routines';
  if (title === 'Reflections') return 'Daily check-in';
  return undefined;
};

export default function HomeCard({ title, icon, onPress, disabled, subtitle }: HomeCardProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      className={cn('flex-1', disabled && 'opacity-50')}>
      <Card className="min-h-32 gap-3 rounded-2xl border-border bg-card p-4">
        <CardContent className="gap-2 p-0">
          <View className="size-10 items-center justify-center rounded-xl bg-muted">
            <Icon as={icon} size={20} className="text-foreground" />
          </View>
          <Text className="text-base font-semibold text-card-foreground">{title}</Text>
          <Text className="text-xs text-muted-foreground">{subtitle ?? getSubtitle(title)}</Text>
        </CardContent>
      </Card>
    </Pressable>
  );
}

