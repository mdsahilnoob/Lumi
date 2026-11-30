import React from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '@/components/ui/text';
import { Icon } from '@/components/ui/icon';
import type { LucideIcon } from 'lucide-react-native';
import { cn } from '@/lib/utils';
import { useAppearanceStore } from '@/app/store/appearanceStore';

export function Screen({
  children,
  className,
  edges = true,
}: {
  children: React.ReactNode;
  className?: string;
  edges?: boolean;
}) {
  const insets = useSafeAreaInsets();

  return (
    <View
      className={cn('flex-1 bg-background', className)}
      style={edges ? { paddingTop: insets.top } : undefined}>
      {children}
    </View>
  );
}

export function ScreenHeader({
  title,
  subtitle,
  left,
  right,
  className,
}: {
  title: string;
  subtitle?: string;
  left?: React.ReactNode;
  right?: React.ReactNode;
  className?: string;
}) {
  const compact = useAppearanceStore(state => state.compactMode);
  return (
    <View
      className={cn(
        'flex-row items-center justify-between gap-3 px-5 pb-4 pt-3',
        compact && 'pb-3 pt-2',
        className
      )}>
      <View className="flex-1 flex-row items-center gap-3">
        {left}
        <View className="flex-1">
          <Text className="text-2xl font-semibold tracking-tight text-foreground">{title}</Text>
          {subtitle ? (
            <Text className="mt-0.5 text-sm text-muted-foreground">{subtitle}</Text>
          ) : null}
        </View>
      </View>
      {right ? <View className="flex-row items-center gap-1">{right}</View> : null}
    </View>
  );
}

export function SectionTitle({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const compact = useAppearanceStore(state => state.compactMode);
  return (
    <Text
      className={cn(
        'mb-2 mt-6 px-1 text-xs font-semibold uppercase tracking-widest text-muted-foreground',
        compact && 'mt-4',
        className
      )}>
      {children}
    </Text>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <View className="flex-1 items-center justify-center gap-3 px-8 py-16">
      {icon ? (
        <View className="rounded-full bg-muted p-4">
          <Icon as={icon} size={28} className="text-muted-foreground" />
        </View>
      ) : null}
      <Text className="text-center text-lg font-semibold">{title}</Text>
      {description ? (
        <Text className="text-center text-sm text-muted-foreground">{description}</Text>
      ) : null}
      {action}
    </View>
  );
}
