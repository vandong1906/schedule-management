export type Priority = 'LOW' | 'MEDIUM' | 'HIGH';
export type Status = 'TODO' | 'DOING' | 'DONE';

export interface User {
  id: string;
  email: string;
  name: string;
}

export interface Task {
  id: string;
  title: string;
  description: string | null;
  color: string;
  priority: Priority;
  status: Status;
  labels: string[];
  startAt: string | null;
  endAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Body for creating a task; every field except `title` is optional. Also used (partial) for patches. */
export interface TaskInput {
  title: string;
  description?: string | null;
  color?: string;
  priority?: Priority;
  status?: Status;
  labels?: string[];
  startAt?: string | null;
  endAt?: string | null;
}
