import { FormEvent, useEffect, useState } from 'react';
import { AlertTriangle, Plus, UserPlus, X } from 'lucide-react';
import {
  AppUser,
  DelegatedPerson,
  TASK_STATUSES,
  TaskFormData,
  TaskItem,
  TaskStatus,
} from '../types/task';
import { getTodayISO } from '../utils/dates';

interface TaskFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: TaskFormData) => Promise<void>;
  initialTask?: TaskItem | null;
  users: AppUser[];
  currentUserEmail: string;
}

export function TaskFormModal({
  isOpen,
  onClose,
  onSave,
  initialTask,
  users,
  currentUserEmail,
}: TaskFormModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [requestedBy, setRequestedBy] = useState('');
  const [requestedAt, setRequestedAt] = useState(getTodayISO());
  const [delegatedTo, setDelegatedTo] = useState<DelegatedPerson[]>([]);
  const [status, setStatus] = useState<TaskStatus>('Pendiente');
  const [dueDate, setDueDate] = useState('');
  const [isUrgent, setIsUrgent] = useState(false);
  const [resolvedAt, setResolvedAt] = useState('');
  const [resolutionDescription, setResolutionDescription] = useState('');

  // Estado auxiliar para añadir delegados manualmente o desde selector
  const [selectedUserUid, setSelectedUserUid] = useState('');
  const [manualEmail, setManualEmail] = useState('');
  const [manualName, setManualName] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (initialTask) {
      setTitle(initialTask.title);
      setDescription(initialTask.description);
      setRequestedBy(initialTask.requestedBy);
      setRequestedAt(initialTask.requestedAt || getTodayISO());
      setDelegatedTo(initialTask.delegatedTo || []);
      setStatus(initialTask.status);
      setDueDate(initialTask.dueDate || '');
      setIsUrgent(Boolean(initialTask.isUrgent));
      setResolvedAt(initialTask.resolvedAt || '');
      setResolutionDescription(initialTask.resolutionDescription || '');
    } else {
      setTitle('');
      setDescription('');
      setRequestedBy('');
      setRequestedAt(getTodayISO());
      setDelegatedTo([]);
      setStatus('Pendiente');
      setDueDate('');
      setIsUrgent(false);
      setResolvedAt('');
      setResolutionDescription('');
    }
    setSelectedUserUid('');
    setManualEmail('');
    setManualName('');
  }, [isOpen, initialTask]);

  if (!isOpen) return null;

  const addDelegate = (person: DelegatedPerson) => {
    const cleanEmail = person.email.trim().toLowerCase();
    if (!cleanEmail) return;
    if (delegatedTo.some((p) => p.email.toLowerCase() === cleanEmail)) return;
    setDelegatedTo((prev) => [
      ...prev,
      { email: cleanEmail, name: person.name.trim() || cleanEmail.split('@')[0] },
    ]);
  };

  const handleSelectTeamUser = (uid: string) => {
    setSelectedUserUid(uid);
    const user = users.find((u) => u.uid === uid);
    if (user) {
      addDelegate({ email: user.email, name: user.displayName });
      setSelectedUserUid('');
    }
  };

  const handleAddManualDelegate = () => {
    if (!manualEmail.trim()) return;
    addDelegate({ email: manualEmail, name: manualName });
    setManualEmail('');
    setManualName('');
  };

  const removeDelegate = (emailToRemove: string) => {
    setDelegatedTo((prev) => prev.filter((p) => p.email.toLowerCase() !== emailToRemove.toLowerCase()));
  };

  const handleStatusChange = (newStatus: TaskStatus) => {
    setStatus(newStatus);
    if (newStatus === 'Respondido/Resuelto' && !resolvedAt) {
      setResolvedAt(getTodayISO());
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('El título de la tarea es obligatorio.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onSave({
        title: title.trim(),
        description: description.trim(),
        requestedBy: requestedBy.trim(),
        requestedAt: requestedAt || getTodayISO(),
        delegatedTo,
        delegatedEmails: delegatedTo.map((p) => p.email.toLowerCase()),
        status,
        dueDate: dueDate || null,
        isUrgent,
        resolvedAt: resolvedAt || null,
        resolutionDescription: resolutionDescription.trim(),
      });
      onClose();
    } catch (err) {
      console.error(err);
      setError('No se pudo guardar la tarea. Inténtalo de nuevo.');
    } finally {
      setSaving(false);
    }
  };

  const availableUsers = users.filter(
    (u) =>
      u.email.toLowerCase() !== currentUserEmail.toLowerCase() &&
      !delegatedTo.some((d) => d.email.toLowerCase() === u.email.toLowerCase()),
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-6 py-4">
          <h2 className="text-lg font-bold text-slate-900">
            {initialTask ? 'Editar tarea' : 'Nueva tarea'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {error}
            </div>
          )}

          {/* Título + Urgente */}
          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Título de la tarea *
              </label>
              <input
                type="text"
                required
                maxLength={200}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ej. Revisar presupuesto del proveedor"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100">
              <input
                type="checkbox"
                checked={isUrgent}
                onChange={(e) => setIsUrgent(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-rose-600 focus:ring-rose-500"
              />
              <AlertTriangle
                className={`h-4 w-4 ${isUrgent ? 'text-rose-600' : 'text-slate-400'}`}
              />
              <span>¿Es urgente?</span>
            </label>
          </div>

          {/* Descripción */}
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Descripción detallada
            </label>
            <textarea
              rows={3}
              maxLength={5000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Detalles, contexto o pasos necesarios para completar la tarea..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          {/* Quién lo pidió & Fecha petición */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                ¿Quién lo pidió?
              </label>
              <input
                type="text"
                maxLength={150}
                value={requestedBy}
                onChange={(e) => setRequestedBy(e.target.value)}
                placeholder="Nombre, cliente o departamento"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Fecha en que lo pidió
              </label>
              <input
                type="date"
                value={requestedAt}
                onChange={(e) => setRequestedAt(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          {/* Estado & Fecha objetivo */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Estado</label>
              <select
                value={status}
                onChange={(e) => handleStatusChange(e.target.value as TaskStatus)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                {TASK_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Fecha objetivo
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          {/* Delegar a varias personas */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <label className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-slate-800">
              <UserPlus className="h-4 w-4 text-indigo-600" />
              Delegar tarea (puedes añadir varias personas)
            </label>

            {delegatedTo.length > 0 && (
              <div className="mb-3 flex flex-wrap gap-2">
                {delegatedTo.map((person) => (
                  <span
                    key={person.email}
                    className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-800"
                  >
                    <span>{person.name}</span>
                    <span className="text-indigo-400">({person.email})</span>
                    <button
                      type="button"
                      onClick={() => removeDelegate(person.email)}
                      className="rounded-full p-0.5 text-indigo-500 hover:bg-indigo-200/60 hover:text-indigo-800"
                      title="Quitar persona"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            <div className="space-y-2.5">
              {availableUsers.length > 0 && (
                <select
                  value={selectedUserUid}
                  onChange={(e) => handleSelectTeamUser(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                >
                  <option value="">Seleccionar usuario registrado del equipo...</option>
                  {availableUsers.map((u) => (
                    <option key={u.uid} value={u.uid}>
                      {u.displayName} ({u.email})
                    </option>
                  ))}
                </select>
              )}

              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="email"
                  value={manualEmail}
                  onChange={(e) => setManualEmail(e.target.value)}
                  placeholder="Email de la persona..."
                  className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none"
                />
                <input
                  type="text"
                  value={manualName}
                  onChange={(e) => setManualName(e.target.value)}
                  placeholder="Nombre (opcional)"
                  className="sm:w-40 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddManualDelegate}
                  className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
                >
                  <Plus className="h-4 w-4" />
                  Añadir
                </button>
              </div>
              <p className="text-xs text-slate-500">
                Las personas añadidas por email verán esta tarea automáticamente cuando inicien
                sesión con ese correo.
              </p>
            </div>
          </div>

          {/* Resolución */}
          <div className="rounded-xl border border-slate-200 p-4 space-y-3">
            <h3 className="text-sm font-semibold text-slate-800">Resolución</h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Fecha de resolución
                </label>
                <input
                  type="date"
                  value={resolvedAt}
                  onChange={(e) => setResolvedAt(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Descripción de la resolución
              </label>
              <textarea
                rows={2}
                maxLength={5000}
                value={resolutionDescription}
                onChange={(e) => setResolutionDescription(e.target.value)}
                placeholder="Cómo se resolvió, respuesta recibida o acuerdos alcanzados..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
            >
              {saving ? 'Guardando...' : initialTask ? 'Guardar cambios' : 'Crear tarea'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
