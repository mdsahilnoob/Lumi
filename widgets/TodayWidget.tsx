import { Column, Text } from '@expo/ui/jetpack-compose';
import {
  background,
  cornerRadius,
  fillMaxWidth,
  paddingAll,
} from '@expo/ui/jetpack-compose/modifiers';
import { createWidget } from 'expo-widgets';
import type { TodayWidgetProps } from './types';

/**
 * Android home-screen widget. The `'widget'` directive compiles this function
 * into an isolated bundle; it may only use Expo UI components.
 */
const TodayWidget = (props: TodayWidgetProps) => {
  'widget';

  const tasks = props.tasks.slice(0, 3);
  const habits = props.habits.slice(0, 3);

  return (
    <Column
      modifiers={[
        background('#ffffff'),
        paddingAll(14),
        fillMaxWidth(),
        cornerRadius(20),
      ]}>
      <Text>{`Lumi  ·  ${props.updatedAt}`}</Text>

      {tasks.length > 0 ? (
        <Column modifiers={[paddingAll(4)]}>
          {tasks.map(task => (
            <Text key={task.title}>{`${task.done ? '✓' : '○'} ${task.title}`}</Text>
          ))}
        </Column>
      ) : (
        <Text>{props.labels.noTasks}</Text>
      )}

      {habits.length > 0 ? (
        <Column modifiers={[paddingAll(4)]}>
          {habits.map(habit => (
            <Text key={habit.title}>{`${habit.done ? '●' : '○'} ${habit.title}`}</Text>
          ))}
        </Column>
      ) : null}

      <Text>{props.labels.openToAdd}</Text>
    </Column>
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
