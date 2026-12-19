import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Briefcase,
  CheckCircle2,
  Clock,
  FileDown,
  Filter,
  Home,
  Layers,
  ListTodo,
  LogOut,
  Plus,
  Search,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { AdminUsersModal } from './components/AdminUsersModal';
import { AuthScreen } from './components/AuthScreen';
import { TaskCard } from './components/TaskCard';
import { TaskFormModal } from './components/TaskFormModal';
import { useAuth } from './hooks/useAuth';
import { useTasks } from './hooks/useTasks';
import { TASK_STATUSES, TaskArea, TaskFormData, TaskItem, TaskStatus } from './types/task';
import { formatDateES, getNextDueDate, getTodayISO } from './utils/dates';
import { exportPendingTasksToPdf } from './utils/exportPdf';

type ScopeFilter = 'all' | 'mine' | 'delegated';
type AreaFilter = 'all' | TaskArea;

export function App() {
  const { appUser, loading, authError, setAuthError, login, register, logout } = useAuth();
  const { tasks, users, loadingTasks, error, createTask, updateTask, deleteTask, updateUserRole } =
    useTasks(appUser);

  const [search, setSearch] = useState('');
  const [areaFilter, setAreaFilter] = useState<AreaFilter>('all');
  const [statusFilter, setStatusFilter] = useState<TaskStatus | 'all'>('all');
  const [urgentOnly, setUrgentOnly] = useState(false);
  const [scopeFilter, setScopeFilter] = useState<ScopeFilter>('all');

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const areaTasks = useMemo(() => {
    if (areaFilter === 'all') return tasks;
    return tasks.filter((t) => (t.area || 'Profesional') === areaFilter);
  }, [tasks, areaFilter]);

  const areaCounts = useMemo(() => {
    const pro = tasks.filter((t) => (t.area || 'Profesional') === 'Profesional').length;
    const per = tasks.filter((t) => t.area === 'Personal').length;
    return { all: tasks.length, Profesional: pro, Personal: per };
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    if (!appUser) return [];
    const q = search.trim().toLowerCase();

    return areaTasks.filter((t) => {
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      if (urgentOnly && !t.isUrgent) return false;
      if (scopeFilter === 'mine' && t.createdByUid !== appUser.uid) return false;
      if (
        scopeFilter === 'delegated' &&
        !t.delegatedEmails?.includes(appUser.email.toLowerCase())
      ) {
        return false;
      }

      if (q) {
        const hay = [
          t.title,
          t.description,
          t.requestedBy,
          t.resolutionDescription,
          ...(t.delegatedTo || []).map((p) => `${p.name} ${p.email}`),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [areaTasks, appUser, search, statusFilter, urgentOnly, scopeFilter]);

  const stats = useMemo(() => {
    const total = areaTasks.length;
    const pending = areaTasks.filter((t) => t.status !== 'Respondido/Resuelto').length;
    const urgent = areaTasks.filter((t) => t.isUrgent && t.status !== 'Respondido/Resuelto').length;
    const resolved = areaTasks.filter((t) => t.status === 'Respondido/Resuelto').length;
    return { total, pending, urgent, resolved };
  }, [areaTasks]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="text-sm font-medium text-slate-500">Cargando sesión...</div>
      </div>
    );
  }

  if (!appUser) {
    return (
      <AuthScreen
        onLogin={login}
        onRegister={register}
        authError={authError}
        clearError={() => setAuthError(null)}
      />
    );
  }

  const openCreateModal = () => {
    setEditingTask(null);
    setIsFormOpen(true);
  };

  const openEditModal = (task: TaskItem) => {
    setEditingTask(task);
    setIsFormOpen(true);
  };

  const handleExportPdf = () => {
    exportPendingTasksToPdf(tasks, appUser.displayName, areaFilter);
  };

  const spawnNextRecurrenceIfNeeded = async (
    baseData: TaskFormData,
    previousStatus: TaskStatus | null,
  ) => {
    const rec = baseData.recurrence;
    if (!rec || rec.frequency === 'none') return;
    if (baseData.status !== 'Respondido/Resuelto' || previousStatus === 'Respondido/Resuelto') {
      return;
    }

    const nextDue = getNextDueDate(baseData.dueDate, rec);
    await createTask({
      area: baseData.area,
      title: baseData.title,
      description: baseData.description,
      requestedBy: baseData.requestedBy,
      requestedAt: getTodayISO(),
      delegatedTo: baseData.delegatedTo,
      delegatedEmails: baseData.delegatedEmails,
      status: 'Pendiente',
      dueDate: nextDue,
      isUrgent: baseData.isUrgent,
      resolvedAt: null,
      resolutionDescription: '',
      recurrence: rec,
    });

    setToastMessage(
      nextDue
        ? `Tarea resuelta. Se ha programado la siguiente repetición para el ${formatDateES(nextDue)}.`
        : 'Tarea resuelta. Se ha creado la siguiente repetición pendiente.',
    );
    setTimeout(() => setToastMessage(null), 6000);
  };

  const handleQuickStatusChange = async (task: TaskItem, data: Partial<TaskFormData>) => {
    await updateTask(task.id, data);
    if (data.status === 'Respondido/Resuelto' && task.recurrence?.frequency && task.recurrence.frequency !== 'none') {
      await spawnNextRecurrenceIfNeeded(
        {
          area: task.area || 'Profesional',
          title: task.title,
          description: task.description,
          requestedBy: task.requestedBy,
          requestedAt: task.requestedAt,
          delegatedTo: task.delegatedTo || [],
          delegatedEmails: task.delegatedEmails || [],
          status: 'Respondido/Resuelto',
          dueDate: task.dueDate,
          isUrgent: task.isUrgent,
          resolvedAt: data.resolvedAt || task.resolvedAt,
          resolutionDescription: task.resolutionDescription,
          recurrence: task.recurrence,
        },
        task.status,
      );
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-indigo-50/25 to-slate-100/70">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <img
              src="./icon.svg"
              alt="Gestor de Tareas"
              className="h-10 w-10 rounded-xl shadow-sm"
            />
            <div>
              <h1 className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
                Gestor de Tareas
              </h1>
              <p className="text-xs text-slate-500">
                {appUser.displayName} ·{' '}
                <span className="font-semibold text-indigo-600">
                  {appUser.role === 'admin' ? 'Administrador' : 'Usuario'}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {appUser.role === 'admin' && (
              <button
                type="button"
                onClick={() => setIsAdminModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <ShieldCheck className="h-4 w-4 text-indigo-600" />
                <span className="hidden sm:inline">Usuarios</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleExportPdf}
              title="Descargar PDF con las tareas pendientes"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition hover:border-indigo-200 hover:bg-indigo-50/60 hover:text-indigo-700 sm:text-sm"
            >
              <FileDown className="h-4 w-4 text-indigo-600" />
              <span className="hidden sm:inline">PDF pendientes</span>
              <span className="rounded-full bg-indigo-100 px-1.5 py-0.5 text-[11px] font-bold text-indigo-700">
                {stats.pending}
              </span>
            </button>

            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:from-indigo-700 hover:to-violet-700 sm:text-sm"
            >
              <Plus className="h-4 w-4" />
              <span>Nueva tarea</span>
            </button>

            <button
              type="button"
              onClick={logout}
              title="Cerrar sesión"
              className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-7 sm:px-6">
        {toastMessage && (
          <div className="flex items-center justify-between rounded-2xl border border-cyan-200 bg-cyan-50 px-4 py-3 text-sm font-medium text-cyan-900 shadow-xs">
            <span>{toastMessage}</span>
            <button
              type="button"
              onClick={() => setToastMessage(null)}
              className="ml-4 text-xs font-bold text-cyan-700 hover:text-cyan-900"
            >
              Cerrar
            </button>
          </div>
        )}

        {/* Selector de Área (Todas / Profesional / Personal) */}
        <div className="inline-flex flex-wrap items-center gap-1.5 rounded-2xl border border-slate-200/80 bg-white p-1.5 shadow-xs">
          <button
            type="button"
            onClick={() => setAreaFilter('all')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition sm:text-sm ${
              areaFilter === 'all'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Layers className="h-4 w-4" />
            <span>Todas</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                areaFilter === 'all' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
              }`}
            >
              {areaCounts.all}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setAreaFilter('Profesional')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition sm:text-sm ${
              areaFilter === 'Profesional'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-indigo-50 hover:text-indigo-700'
            }`}
          >
            <Briefcase className="h-4 w-4" />
            <span>Área Profesional</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                areaFilter === 'Profesional'
                  ? 'bg-white/20 text-white'
                  : 'bg-indigo-50 text-indigo-700'
              }`}
            >
              {areaCounts.Profesional}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setAreaFilter('Personal')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition sm:text-sm ${
              areaFilter === 'Personal'
                ? 'bg-teal-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-teal-50 hover:text-teal-700'
            }`}
          >
            <Home className="h-4 w-4" />
            <span>Área Personal</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                areaFilter === 'Personal' ? 'bg-white/20 text-white' : 'bg-teal-50 text-teal-700'
              }`}
            >
              {areaCounts.Personal}
            </span>
          </button>
        </div>

        {/* Resumen KPI */}
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs transition hover:shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-slate-500">Total visibles</p>
              <div className="rounded-lg bg-slate-100 p-1.5 text-slate-600">
                <ListTodo className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">{stats.total}</p>
          </div>

          <div className="rounded-2xl border border-amber-200/70 bg-white p-4 shadow-xs transition hover:shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-slate-500">Pendientes</p>
              <div className="rounded-lg bg-amber-50 p-1.5 text-amber-600">
                <Clock className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-2 text-2xl font-bold text-amber-600">{stats.pending}</p>
          </div>

          <div className="rounded-2xl border border-rose-200/70 bg-white p-4 shadow-xs transition hover:shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-slate-500">Urgentes abiertas</p>
              <div className="rounded-lg bg-rose-50 p-1.5 text-rose-600">
                <AlertTriangle className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-2 text-2xl font-bold text-rose-600">{stats.urgent}</p>
          </div>

          <div className="rounded-2xl border border-emerald-200/70 bg-white p-4 shadow-xs transition hover:shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-slate-500">Resueltas</p>
              <div className="rounded-lg bg-emerald-50 p-1.5 text-emerald-600">
                <CheckCircle2 className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-2 text-2xl font-bold text-emerald-600">{stats.resolved}</p>
          </div>
        </div>

        {/* Barra de filtros */}
        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por título, descripción, solicitante o delegado..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-10 pr-3 text-sm transition focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 text-xs text-slate-400">
              <Filter className="h-3.5 w-3.5" />
            </div>

            <select
              value={scopeFilter}
              onChange={(e) => setScopeFilter(e.target.value as ScopeFilter)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 focus:border-indigo-500 focus:outline-none"
            >
              <option value="all">
                {appUser.role === 'admin' ? 'Todas las tareas' : 'Mis tareas y delegadas'}
              </option>
              <option value="mine">Creadas por mí</option>
              <option value="delegated">Delegadas en mí</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as TaskStatus | 'all')}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 focus:border-indigo-500 focus:outline-none"
            >
              <option value="all">Todos los estados</option>
              {TASK_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setUrgentOnly(!urgentOnly)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                urgentOnly
                  ? 'border-rose-300 bg-rose-50 text-rose-700 shadow-2xs'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              Solo urgentes
            </button>
          </div>
        </div>

        {/* Lista de tareas */}
        {error && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
            {error}
          </div>
        )}

        {loadingTasks ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
            Cargando tareas...
          </div>
        ) : filteredTasks.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white/80 p-14 text-center">
            <Users className="mx-auto h-10 w-10 text-slate-300" />
            <h3 className="mt-3 text-sm font-semibold text-slate-800">No hay tareas que mostrar</h3>
            <p className="mt-1 text-xs text-slate-500">
              {tasks.length === 0
                ? 'Crea tu primera tarea pulsando en "Nueva tarea".'
                : 'Prueba a cambiar los filtros o el texto de búsqueda.'}
            </p>
          </div>
        ) : (
          <div className="space-y-3.5">
            {filteredTasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                canDelete={appUser.role === 'admin' || task.createdByUid === appUser.uid}
                onEdit={openEditModal}
                onDelete={deleteTask}
                onQuickStatusChange={handleQuickStatusChange}
              />
            ))}
          </div>
        )}
      </main>

      <TaskFormModal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        onSave={async (data) => {
          if (editingTask) {
            await updateTask(editingTask.id, data);
            await spawnNextRecurrenceIfNeeded(data, editingTask.status);
          } else {
            await createTask(data);
          }
        }}
        initialTask={editingTask}
        defaultArea={areaFilter === 'Personal' ? 'Personal' : 'Profesional'}
        users={users}
        currentUserEmail={appUser.email}
      />

      {appUser.role === 'admin' && (
        <AdminUsersModal
          isOpen={isAdminModalOpen}
          onClose={() => setIsAdminModalOpen(false)}
          users={users}
          currentUid={appUser.uid}
          onChangeRole={updateUserRole}
        />
      )}
    </div>
  );
}

export default App;
