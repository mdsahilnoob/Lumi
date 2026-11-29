export type TodayWidgetProps = {
  updatedAt: string;
  tasks: { title: string; done: boolean }[];
  habits: { title: string; done: boolean }[];
  labels: {
    noTasks: string;
    openToAdd: string;
    quickAdd: string;
  };
};
