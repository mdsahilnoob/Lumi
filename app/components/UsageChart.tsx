import React from 'react';
import { View } from 'react-native';
import { BarChart3, ShieldAlert } from '@/lib/icons';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Icon } from '@/components/ui/icon';

interface AppUsage {
  appName: string;
  totalTimeInForeground: number;
}

interface UsageChartProps {
  usageData: AppUsage[];
  hasPermission?: boolean;
  onRequestPermission?: () => void;
}

const formatAppName = (name: string) => {
  const parts = name.split('.').filter(part => part !== 'com' && part !== 'android');
  const last = parts[parts.length - 1] || name;
  return last.charAt(0).toUpperCase() + last.slice(1);
};

const formatMinutes = (milliseconds: number) => {
  const minutes = Math.round(milliseconds / 60000);
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours}h ${rest}m` : `${hours}h`;
};

const UsagePermissionRequest = ({ onRequestPermission }: { onRequestPermission: () => void }) => (
  <Card className="items-center gap-4 rounded-2xl border-dashed p-6">
    <View className="rounded-full bg-muted p-4">
      <Icon as={ShieldAlert} size={26} className="text-muted-foreground" />
    </View>
    <View className="items-center gap-1">
      <CardTitle className="text-center">App Usage Insights</CardTitle>
      <CardDescription className="text-center">
        Allow usage access to see where your screen time goes.
      </CardDescription>
    </View>
    <Button onPress={onRequestPermission} className="rounded-full px-6">
      <Text>Allow Access</Text>
    </Button>
  </Card>
);

export const UsageChart: React.FC<UsageChartProps> = ({
  usageData,
  hasPermission = true,
  onRequestPermission,
}) => {
  if (hasPermission === false && onRequestPermission) {
    return <UsagePermissionRequest onRequestPermission={onRequestPermission} />;
  }

  if (!hasPermission || usageData.length === 0) {
    return null;
  }

  const totalTime = usageData.reduce((sum, app) => sum + app.totalTimeInForeground, 0);

  return (
    <Card className="rounded-2xl">
      <CardHeader className="gap-1 pb-3">
        <View className="flex-row items-center justify-between">
          <CardTitle>App Usage Insights</CardTitle>
          <Icon as={BarChart3} size={18} className="text-muted-foreground" />
        </View>
        <CardDescription>Total screen time: {formatMinutes(totalTime)}</CardDescription>
      </CardHeader>
      <CardContent className="gap-4">
        {usageData.map((app, index) => {
          const percentage =
            totalTime > 0 ? Math.round((app.totalTimeInForeground / totalTime) * 100) : 0;

          return (
            <View key={`${app.appName}-${index}`} className="gap-1.5">
              <View className="flex-row items-center justify-between">
                <Text className="text-sm font-medium">{formatAppName(app.appName)}</Text>
                <Text className="text-xs text-muted-foreground">
                  {formatMinutes(app.totalTimeInForeground)}
                </Text>
              </View>
              <Progress value={percentage} className="h-2" />
            </View>
          );
        })}
      </CardContent>
    </Card>
  );
};
