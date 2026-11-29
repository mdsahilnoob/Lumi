import { HStack, Link, Text, VStack } from '@expo/ui/swift-ui';
import { containerBackground, font, foregroundStyle, padding } from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';
import type { TodayWidgetProps } from './types';

const TodayWidget = (props: TodayWidgetProps, environment: WidgetEnvironment) => {
  'widget';

  const dark = environment.colorScheme === 'dark';
  const background = dark ? '#09090b' : '#ffffff';
  const foreground = dark ? '#fafafa' : '#09090b';

  return (
    <VStack
      spacing={4}
      modifiers={[padding({ all: 12 }), containerBackground(background, 'widget')]}>
      <HStack spacing={6}>
        <Text modifiers={[font({ size: 14, weight: 'semibold' }), foregroundStyle(foreground)]}>
          Lumi
        </Text>
        <Text modifiers={[foregroundStyle(foreground)]}>{props.updatedAt}</Text>
      </HStack>

      {props.tasks.slice(0, 3).map(task => (
        <Text key={task.title} modifiers={[foregroundStyle(foreground)]}>
          {`${task.done ? '✓' : '○'} ${task.title}`}
        </Text>
      ))}

      {props.habits.slice(0, 2).map(habit => (
        <Text key={habit.title} modifiers={[foregroundStyle(foreground)]}>
          {`${habit.done ? '●' : '○'} ${habit.title}`}
        </Text>
      ))}

      <Link label={props.labels.quickAdd} destination="myapp://quick-capture" />
    </VStack>
  );
};

export default createWidget<TodayWidgetProps>('TodayWidget', TodayWidget, {
  updatedAt: '',
  tasks: [],
  habits: [],
  labels: {
    noTasks: 'No tasks for today',
    openToAdd: 'Open Lumi to add',
    quickAdd: '+ Quick add',
  },
});
