export type TaskStatus =
  | 'Pendiente'
  | 'Pendiente información'
  | 'Consultado'
  | 'Respondido/Resuelto';

export const TASK_STATUSES: TaskStatus[] = [
  'Pendiente',
  'Pendiente información',
  'Consultado',
  'Respondido/Resuelto',
];

export type TaskArea = 'Profesional' | 'Personal';

export const TASK_AREAS: TaskArea[] = ['Profesional', 'Personal'];

export interface DelegatedPerson {
  email: string;
  name: string;
}

export interface TaskItem {
  id: string;
  area?: TaskArea; // Opcional para compatibilidad con tareas antiguas (por defecto 'Profesional')
  title: string;
  description: string;
  requestedBy: string;
  requestedAt: string; // YYYY-MM-DD
  delegatedTo: DelegatedPerson[];
  delegatedEmails: string[]; // lowercased emails for Firestore queries & security rules
  status: TaskStatus;
  dueDate: string | null; // YYYY-MM-DD or null
  isUrgent: boolean;
  resolvedAt: string | null; // YYYY-MM-DD or null
  resolutionDescription: string;
  createdByUid: string;
  createdByEmail: string;
  createdByName: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type TaskFormData = Omit<
  TaskItem,
  'id' | 'createdByUid' | 'createdByEmail' | 'createdByName' | 'createdAt' | 'updatedAt'
> & {
  area: TaskArea;
};

export type UserRole = 'user' | 'admin';

export interface AppUser {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  createdAt?: unknown;
}
