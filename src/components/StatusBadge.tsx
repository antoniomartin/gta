import {
  AlertTriangle,
  Briefcase,
  CheckCircle2,
  Clock,
  HelpCircle,
  Home,
  MessageCircle,
  Repeat,
} from 'lucide-react';
import { RecurrenceConfig, TaskArea, TaskStatus } from '../types/task';
import { formatRecurrenceLabel } from '../utils/dates';

const STATUS_STYLES: Record<
  TaskStatus,
  { bg: string; text: string; border: string; icon: typeof Clock }
> = {
  Pendiente: {
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    border: 'border-amber-200',
    icon: Clock,
  },
  'Pendiente información': {
    bg: 'bg-purple-50',
    text: 'text-purple-700',
    border: 'border-purple-200',
    icon: HelpCircle,
  },
  Consultado: {
    bg: 'bg-sky-50',
    text: 'text-sky-700',
    border: 'border-sky-200',
    icon: MessageCircle,
  },
  'Respondido/Resuelto': {
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    border: 'border-emerald-200',
    icon: CheckCircle2,
  },
};

export function StatusBadge({ status }: { status: TaskStatus }) {
  const style = STATUS_STYLES[status] || STATUS_STYLES['Pendiente'];
  const Icon = style.icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${style.bg} ${style.text} ${style.border}`}
    >
      <Icon className="h-3.5 w-3.5" />
      {status}
    </span>
  );
}

export function AreaBadge({ area }: { area?: TaskArea }) {
  const resolvedArea: TaskArea = area === 'Personal' ? 'Personal' : 'Profesional';
  const isPersonal = resolvedArea === 'Personal';
  const Icon = isPersonal ? Home : Briefcase;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
        isPersonal
          ? 'border-teal-200 bg-teal-50 text-teal-700'
          : 'border-indigo-200 bg-indigo-50 text-indigo-700'
      }`}
    >
      <Icon className="h-3 w-3" />
      {resolvedArea}
    </span>
  );
}

export function UrgentBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-xs font-semibold text-rose-700">
      <AlertTriangle className="h-3 w-3" />
      Urgente
    </span>
  );
}

export function RecurrenceBadge({ recurrence }: { recurrence?: RecurrenceConfig }) {
  const label = formatRecurrenceLabel(recurrence);
  if (!label) return null;

  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-cyan-200 bg-cyan-50 px-2.5 py-0.5 text-xs font-medium text-cyan-700">
      <Repeat className="h-3 w-3" />
      {label}
    </span>
  );
}
