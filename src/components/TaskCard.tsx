import { useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Edit3,
  Trash2,
  User,
  Users,
} from 'lucide-react';
import { TASK_STATUSES, TaskFormData, TaskItem, TaskStatus } from '../types/task';
import { formatDateES, getTodayISO, isOverdue } from '../utils/dates';
import { AreaBadge, RecurrenceBadge, StatusBadge, UrgentBadge } from './StatusBadge';

interface TaskCardProps {
  task: TaskItem;
  canDelete: boolean;
  onEdit: (task: TaskItem) => void;
  onDelete: (taskId: string) => Promise<void>;
  onQuickStatusChange: (task: TaskItem, data: Partial<TaskFormData>) => Promise<void>;
}

export function TaskCard({
  task,
  canDelete,
  onEdit,
  onDelete,
  onQuickStatusChange,
}: TaskCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const overdue = isOverdue(task.dueDate, task.status);
  const isResolved = task.status === 'Respondido/Resuelto';

  const handleStatusSelect = async (newStatus: TaskStatus) => {
    const update: Partial<TaskFormData> = {
      status: newStatus,
      area: task.area || 'Profesional',
    };
    if (newStatus === 'Respondido/Resuelto' && !task.resolvedAt) {
      update.resolvedAt = getTodayISO();
    }
    await onQuickStatusChange(task, update);
  };

  return (
    <div
      className={`group rounded-2xl border bg-white p-5 shadow-xs transition-all duration-150 hover:shadow-md ${
        task.isUrgent && !isResolved
          ? 'border-l-4 border-l-rose-500 border-slate-200/90'
          : isResolved
            ? 'border-slate-200/80 bg-slate-50/40'
            : 'border-slate-200/90'
      }`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            {task.isUrgent && <UrgentBadge />}
            <AreaBadge area={task.area} />
            <StatusBadge status={task.status} />
            <RecurrenceBadge recurrence={task.recurrence} />
            {overdue && (
              <span className="rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                Objetivo vencido
              </span>
            )}
          </div>

          <h3
            onClick={() => onEdit(task)}
            className={`cursor-pointer text-base font-bold transition group-hover:text-indigo-600 ${
              isResolved ? 'text-slate-600' : 'text-slate-900'
            }`}
          >
            {task.title}
          </h3>

          {task.description && (
            <p
              className={`text-sm leading-relaxed text-slate-600 whitespace-pre-line ${
                expanded ? '' : 'line-clamp-2'
              }`}
            >
              {task.description}
            </p>
          )}
        </div>

        {/* Acciones rápidas */}
        <div className="flex shrink-0 items-center gap-2">
          <select
            aria-label="Cambiar estado"
            value={task.status}
            onChange={(e) => handleStatusSelect(e.target.value as TaskStatus)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 focus:border-indigo-500 focus:outline-none"
          >
            {TASK_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => onEdit(task)}
            className="rounded-xl border border-slate-200 bg-white p-2 text-slate-500 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-600"
            title="Abrir / editar tarea"
          >
            <Edit3 className="h-4 w-4" />
          </button>

          {canDelete &&
            (confirmDelete ? (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onDelete(task.id)}
                  className="rounded-xl bg-rose-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                >
                  Confirmar
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs text-slate-600 hover:bg-slate-100"
                >
                  No
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="rounded-xl border border-slate-200 bg-white p-2 text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                title="Eliminar tarea"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            ))}
        </div>
      </div>

      {/* Metadatos */}
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
        {task.requestedBy && (
          <span className="inline-flex items-center gap-1.5">
            <User className="h-3.5 w-3.5 text-slate-400" />
            <span>
              Pidió: <strong className="font-semibold text-slate-700">{task.requestedBy}</strong>
            </span>
          </span>
        )}

        <span className="inline-flex items-center gap-1.5">
          <Calendar className="h-3.5 w-3.5 text-slate-400" />
          <span>Pedido el {formatDateES(task.requestedAt)}</span>
        </span>

        {task.dueDate && (
          <span
            className={`inline-flex items-center gap-1.5 ${
              overdue ? 'font-semibold text-rose-600' : ''
            }`}
          >
            <Calendar className="h-3.5 w-3.5" />
            <span>Objetivo: {formatDateES(task.dueDate)}</span>
          </span>
        )}

        {task.resolvedAt && (
          <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>Resuelto: {formatDateES(task.resolvedAt)}</span>
          </span>
        )}

        {task.delegatedTo && task.delegatedTo.length > 0 && (
          <span className="inline-flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5 text-indigo-500" />
            <span>Delegado a:</span>
            <span className="flex flex-wrap gap-1">
              {task.delegatedTo.map((p) => (
                <span
                  key={p.email}
                  className="rounded-md bg-indigo-50 px-2 py-0.5 font-medium text-indigo-700"
                >
                  {p.name}
                </span>
              ))}
            </span>
          </span>
        )}
      </div>

      {/* Resolución y botón expandir */}
      {(task.resolutionDescription || (task.description && task.description.length > 140)) && (
        <div className="mt-2.5">
          {expanded && task.resolutionDescription && (
            <div className="mt-2 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs text-emerald-900">
              <p className="font-semibold text-emerald-800">Descripción de la resolución:</p>
              <p className="mt-1 whitespace-pre-line leading-relaxed">
                {task.resolutionDescription}
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={() => setExpanded(!expanded)}
            className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
          >
            {expanded ? (
              <>
                <ChevronUp className="h-3.5 w-3.5" /> Ver menos
              </>
            ) : (
              <>
                <ChevronDown className="h-3.5 w-3.5" />{' '}
                {task.resolutionDescription ? 'Ver resolución y detalles' : 'Ver descripción completa'}
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
