import { FormEvent, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Briefcase,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Home,
  Plus,
  Repeat,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import {
  AppUser,
  DelegatedPerson,
  RecurrenceConfig,
  RecurrenceFrequency,
  TASK_STATUSES,
  TaskArea,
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
  defaultArea?: TaskArea;
  users: AppUser[];
  currentUserEmail: string;
}

export function TaskFormModal({
  isOpen,
  onClose,
  onSave,
  initialTask,
  defaultArea = 'Profesional',
  users,
  currentUserEmail,
}: TaskFormModalProps) {
  const [area, setArea] = useState<TaskArea>(defaultArea);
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

  // Repetición
  const [recurrenceFreq, setRecurrenceFreq] = useState<RecurrenceFrequency>('none');
  const [intervalDays, setIntervalDays] = useState(2);
  const [weekdays, setWeekdays] = useState<number[]>([1]); // Lunes por defecto
  const [monthDay, setMonthDay] = useState(1);

  const [selectedUserUid, setSelectedUserUid] = useState('');
  const [manualEmail, setManualEmail] = useState('');
  const [manualName, setManualName] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (initialTask) {
      setArea(initialTask.area === 'Personal' ? 'Personal' : 'Profesional');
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
      const rec = initialTask.recurrence;
      setRecurrenceFreq(rec?.frequency || 'none');
      setIntervalDays(rec?.intervalDays || 2);
      setWeekdays(rec?.weekdays && rec.weekdays.length > 0 ? rec.weekdays : [1]);
      setMonthDay(rec?.monthDay || 1);
    } else {
      setArea(defaultArea);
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
      setRecurrenceFreq('none');
      setIntervalDays(2);
      setWeekdays([1]);
      setMonthDay(Number(getTodayISO().split('-')[2]) || 1);
    }
    setSelectedUserUid('');
    setManualEmail('');
    setManualName('');
  }, [isOpen, initialTask, defaultArea]);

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
    setDelegatedTo((prev) =>
      prev.filter((p) => p.email.toLowerCase() !== emailToRemove.toLowerCase()),
    );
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
      const recurrence: RecurrenceConfig = { frequency: recurrenceFreq };
      if (recurrenceFreq === 'interval_days') {
        recurrence.intervalDays = Math.min(365, Math.max(1, Math.round(intervalDays || 1)));
      } else if (recurrenceFreq === 'weekly') {
        recurrence.weekdays = weekdays.length > 0 ? weekdays : [1];
      } else if (recurrenceFreq === 'monthly') {
        recurrence.monthDay = Math.min(31, Math.max(1, Math.round(monthDay || 1)));
      }

      await onSave({
        area,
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
        recurrence,
      });
      onClose();
    } catch (err: unknown) {
      console.error(err);
      const fbErr = err as { code?: string; message?: string };
      if (fbErr?.code === 'permission-denied') {
        setError(
          'Permiso denegado en Firestore: publica el archivo firestore.rules actualizado en Firebase Console > Firestore Database > Reglas.',
        );
      } else {
        setError(`No se pudo guardar la tarea (${fbErr?.code || 'error'}). Inténtalo de nuevo.`);
      }
    } finally {
      setSaving(false);
    }
  };

  const toggleWeekday = (day: number) => {
    setWeekdays((prev) =>
      prev.includes(day) ? (prev.length > 1 ? prev.filter((d) => d !== day) : prev) : [...prev, day],
    );
  };

  const availableUsers = users.filter(
    (u) =>
      u.email.toLowerCase() !== currentUserEmail.toLowerCase() &&
      !delegatedTo.some((d) => d.email.toLowerCase() === u.email.toLowerCase()),
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-2 sm:p-4 lg:p-6 backdrop-blur-sm">
      <div className="flex h-[94vh] w-[96vw] max-w-6xl flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xl">
        {/* Cabecera fija */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-gradient-to-r from-indigo-50/70 via-white to-white px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <ClipboardList className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                {initialTask ? 'Editar tarea' : 'Nueva tarea'}
              </h2>
              <p className="text-xs text-slate-500">
                {initialTask
                  ? 'Actualiza el estado, la delegación o los detalles de resolución'
                  : 'Completa los detalles, asigna responsables y define la fecha objetivo'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            title="Cerrar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Cuerpo scrollable en 2 columnas amplias */}
        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 overflow-y-auto p-6">
            {error && (
              <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Columna izquierda: Qué hay que hacer + Resolución */}
              <div className="space-y-5 lg:col-span-7">
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-800">
                    Título de la tarea *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={200}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Ej. Revisar presupuesto del proveedor"
                    className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-base font-medium text-slate-900 shadow-xs transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-800">
                    Descripción detallada
                  </label>
                  <textarea
                    rows={6}
                    maxLength={5000}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Explica el contexto, requisitos, enlaces o pasos necesarios para completar la tarea..."
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm leading-relaxed text-slate-800 shadow-xs transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                {/* Bloque de resolución */}
                <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/40 p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="flex items-center gap-2 text-sm font-semibold text-emerald-900">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      Resolución de la tarea
                    </h3>
                    <div className="w-44">
                      <input
                        type="date"
                        aria-label="Fecha de resolución"
                        value={resolvedAt}
                        onChange={(e) => setResolvedAt(e.target.value)}
                        className="w-full rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-emerald-800">
                      Descripción de la resolución / respuesta obtenida
                    </label>
                    <textarea
                      rows={4}
                      maxLength={5000}
                      value={resolutionDescription}
                      onChange={(e) => setResolutionDescription(e.target.value)}
                      placeholder="Anota cómo se resolvió, la respuesta recibida o los acuerdos finales..."
                      className="w-full rounded-xl border border-emerald-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    />
                  </div>
                </div>
              </div>

              {/* Columna derecha: Estado, Urgencia, Fechas y Delegación */}
              <div className="space-y-5 lg:col-span-5">
                {/* Área, Estado y Urgencia */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Área
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setArea('Profesional')}
                        className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                          area === 'Profesional'
                            ? 'border-indigo-300 bg-indigo-600 text-white shadow-xs'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <Briefcase className="h-3.5 w-3.5" />
                        Profesional
                      </button>
                      <button
                        type="button"
                        onClick={() => setArea('Personal')}
                        className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                          area === 'Personal'
                            ? 'border-teal-300 bg-teal-600 text-white shadow-xs'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <Home className="h-3.5 w-3.5" />
                        Personal
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Estado actual
                    </label>
                    <select
                      value={status}
                      onChange={(e) => handleStatusChange(e.target.value as TaskStatus)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-800 shadow-xs focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    >
                      {TASK_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  <label
                    className={`flex cursor-pointer items-center justify-between rounded-xl border px-4 py-3 transition ${
                      isUrgent
                        ? 'border-rose-300 bg-rose-50 text-rose-800 shadow-xs'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 text-sm font-semibold">
                      <AlertTriangle
                        className={`h-4 w-4 ${isUrgent ? 'text-rose-600' : 'text-slate-400'}`}
                      />
                      Marcar como urgente
                    </span>
                    <input
                      type="checkbox"
                      checked={isUrgent}
                      onChange={(e) => setIsUrgent(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-rose-600 focus:ring-rose-500"
                    />
                  </label>
                </div>

                {/* Solicitante y Fechas */}
                <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3.5">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Origen y planificación
                  </h3>

                  <div>
                    <label className="mb-1 flex items-center gap-1.5 text-xs font-medium text-slate-700">
                      <User className="h-3.5 w-3.5 text-slate-400" />
                      ¿Quién lo pidió?
                    </label>
                    <input
                      type="text"
                      maxLength={150}
                      value={requestedBy}
                      onChange={(e) => setRequestedBy(e.target.value)}
                      placeholder="Nombre, cliente o departamento"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 flex items-center gap-1.5 text-xs font-medium text-slate-700">
                        <Calendar className="h-3.5 w-3.5 text-slate-400" />
                        Fecha petición
                      </label>
                      <input
                        type="date"
                        value={requestedAt}
                        onChange={(e) => setRequestedAt(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                      />
                    </div>

                    <div>
                      <label className="mb-1 flex items-center gap-1.5 text-xs font-medium text-slate-700">
                        <Calendar className="h-3.5 w-3.5 text-indigo-500" />
                        Fecha objetivo
                      </label>
                      <input
                        type="date"
                        value={dueDate}
                        onChange={(e) => setDueDate(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                      />
                    </div>
                  </div>
                </div>

                {/* Repetición */}
                <div className="rounded-2xl border border-cyan-100 bg-cyan-50/40 p-4 space-y-3">
                  <label className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                    <Repeat className="h-4 w-4 text-cyan-600" />
                    Repetición automática
                  </label>

                  <select
                    value={recurrenceFreq}
                    onChange={(e) => setRecurrenceFreq(e.target.value as RecurrenceFrequency)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
                  >
                    <option value="none">No se repite</option>
                    <option value="daily">Todos los días</option>
                    <option value="interval_days">Cada X días</option>
                    <option value="weekly">Días concretos de la semana</option>
                    <option value="monthly">Un día concreto del mes</option>
                  </select>

                  {recurrenceFreq === 'interval_days' && (
                    <div className="flex items-center gap-2 text-sm text-slate-700">
                      <span>Repetir cada</span>
                      <input
                        type="number"
                        min={1}
                        max={365}
                        value={intervalDays}
                        onChange={(e) => setIntervalDays(Number(e.target.value))}
                        className="w-20 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-center text-sm font-semibold focus:border-cyan-500 focus:outline-none"
                      />
                      <span>días</span>
                    </div>
                  )}

                  {recurrenceFreq === 'weekly' && (
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { d: 1, label: 'L' },
                        { d: 2, label: 'M' },
                        { d: 3, label: 'X' },
                        { d: 4, label: 'J' },
                        { d: 5, label: 'V' },
                        { d: 6, label: 'S' },
                        { d: 0, label: 'D' },
                      ].map((item) => {
                        const active = weekdays.includes(item.d);
                        return (
                          <button
                            key={item.d}
                            type="button"
                            onClick={() => toggleWeekday(item.d)}
                            className={`h-8 w-8 rounded-full text-xs font-bold transition ${
                              active
                                ? 'bg-cyan-600 text-white shadow-xs'
                                : 'border border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
                            }`}
                          >
                            {item.label}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {recurrenceFreq === 'monthly' && (
                    <div className="flex items-center gap-2 text-sm text-slate-700">
                      <span>El día</span>
                      <input
                        type="number"
                        min={1}
                        max={31}
                        value={monthDay}
                        onChange={(e) => setMonthDay(Number(e.target.value))}
                        className="w-20 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-center text-sm font-semibold focus:border-cyan-500 focus:outline-none"
                      />
                      <span>de cada mes</span>
                    </div>
                  )}

                  {recurrenceFreq !== 'none' && (
                    <p className="text-[11px] text-cyan-800">
                      Al marcar la tarea como <strong>Respondido/Resuelto</strong>, se creará
                      automáticamente la siguiente pendiente.
                    </p>
                  )}
                </div>

                {/* Delegar a varias personas */}
                <div className="rounded-2xl border border-indigo-100 bg-indigo-50/40 p-4 space-y-3">
                  <label className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                    <UserPlus className="h-4 w-4 text-indigo-600" />
                    Delegar tarea (múltiples personas)
                  </label>

                  {delegatedTo.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {delegatedTo.map((person) => (
                        <span
                          key={person.email}
                          className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-white px-3 py-1 text-xs font-medium text-indigo-900 shadow-2xs"
                        >
                          <span>{person.name}</span>
                          <span className="text-slate-400">({person.email})</span>
                          <button
                            type="button"
                            onClick={() => removeDelegate(person.email)}
                            className="rounded-full p-0.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            title="Quitar persona"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}

                  {availableUsers.length > 0 && (
                    <select
                      value={selectedUserUid}
                      onChange={(e) => handleSelectTeamUser(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    >
                      <option value="">Seleccionar usuario del equipo...</option>
                      {availableUsers.map((u) => (
                        <option key={u.uid} value={u.uid}>
                          {u.displayName} ({u.email})
                        </option>
                      ))}
                    </select>
                  )}

                  <div className="space-y-2">
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <input
                        type="email"
                        value={manualEmail}
                        onChange={(e) => setManualEmail(e.target.value)}
                        placeholder="Email de la persona..."
                        className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                      />
                      <input
                        type="text"
                        value={manualName}
                        onChange={(e) => setManualName(e.target.value)}
                        placeholder="Nombre"
                        className="sm:w-32 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleAddManualDelegate}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-white px-3 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-50"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Añadir persona por email
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Pie fijo */}
          <div className="flex items-center justify-end gap-3 border-t border-slate-100 bg-slate-50/80 px-6 py-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
            >
              {saving ? 'Guardando...' : initialTask ? 'Guardar cambios' : 'Crear tarea'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
