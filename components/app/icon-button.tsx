import type { LucideIcon } from 'lucide-react-native';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { cn } from '@/lib/utils';

export function IconButton({
  icon,
  onPress,
  label,
  className,
  size = 20,
  variant = 'ghost',
}: {
  icon: LucideIcon;
  onPress: () => void;
  label: string;
  className?: string;
  size?: number;
  variant?: 'default' | 'outline' | 'secondary' | 'ghost' | 'destructive';
}) {
  return (
    <Button
      variant={variant}
      size="icon"
      onPress={onPress}
      accessibilityLabel={label}
      className={cn('rounded-full', className)}>
      <Icon as={icon} size={size} />
    </Button>
  );
}
