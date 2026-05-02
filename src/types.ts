export interface Task {
  id: string;
  title: string;
  status: 'pending' | 'completed';
  dueDate: string;
}

export interface Meeting {
  id: string;
  title: string;
  time: string;
  date: string;
  participants: string[];
}

export interface Schedule {
  id: string;
  teacher: string;
  subject: string;
  class: string;
  day: string;
  startTime: string;
  endTime: string;
}

export interface SchoolConfig {
  name: string;
  logo: string;
}
