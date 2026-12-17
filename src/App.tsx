import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckSquare,
  Filter,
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
import { TASK_STATUSES, TaskItem, TaskStatus } from './types/task';

type ScopeFilter = 'all' | 'mine' | 'delegated';

export function App() {
  const { appUser, loading, authError, setAuthError, login, register, logout } = useAuth();
  const { tasks, users, loadingTasks, error, createTask, updateTask, deleteTask, updateUserRole } =
    useTasks(appUser);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<TaskStatus | 'all'>('all');
  const [urgentOnly, setUrgentOnly] = useState(false);
  const [scopeFilter, setScopeFilter] = useState<ScopeFilter>('all');

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);

  const filteredTasks = useMemo(() => {
    if (!appUser) return [];
    const q = search.trim().toLowerCase();

    return tasks.filter((t) => {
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
  }, [tasks, appUser, search, statusFilter, urgentOnly, scopeFilter]);

  const stats = useMemo(() => {
    const total = tasks.length;
    const pending = tasks.filter((t) => t.status !== 'Respondido/Resuelto').length;
    const urgent = tasks.filter((t) => t.isUrgent && t.status !== 'Respondido/Resuelto').length;
    const resolved = tasks.filter((t) => t.status === 'Respondido/Resuelto').length;
    return { total, pending, urgent, resolved };
  }, [tasks]);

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

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-xs">
              <CheckSquare className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold text-slate-900 sm:text-lg">Gestor de Tareas</h1>
              <p className="text-xs text-slate-500">
                {appUser.displayName} ·{' '}
                <span className="font-medium text-indigo-600">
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
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <ShieldCheck className="h-4 w-4 text-indigo-600" />
                <span className="hidden sm:inline">Usuarios</span>
              </button>
            )}

            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 sm:text-sm"
            >
              <Plus className="h-4 w-4" />
              <span>Nueva tarea</span>
            </button>

            <button
              type="button"
              onClick={logout}
              title="Cerrar sesión"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
        {/* Resumen */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-medium text-slate-500">Total visibles</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{stats.total}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-medium text-slate-500">Abiertas</p>
            <p className="mt-1 text-2xl font-bold text-amber-600">{stats.pending}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-medium text-slate-500">Urgentes abiertas</p>
            <p className="mt-1 text-2xl font-bold text-rose-600">{stats.urgent}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-medium text-slate-500">Resueltas</p>
            <p className="mt-1 text-2xl font-bold text-emerald-600">{stats.resolved}</p>
          </div>
        </div>

        {/* Barra de filtros */}
        <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por título, descripción, solicitante o delegado..."
              className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 text-xs text-slate-500">
              <Filter className="h-3.5 w-3.5" />
            </div>

            <select
              value={scopeFilter}
              onChange={(e) => setScopeFilter(e.target.value as ScopeFilter)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-medium text-slate-700"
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
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-medium text-slate-700"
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
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition ${
                urgentOnly
                  ? 'border-rose-300 bg-rose-50 text-rose-700'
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
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
            {error}
          </div>
        )}

        {loadingTasks ? (
          <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
            Cargando tareas...
          </div>
        ) : filteredTasks.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <Users className="mx-auto h-8 w-8 text-slate-300" />
            <h3 className="mt-2 text-sm font-semibold text-slate-800">No hay tareas que mostrar</h3>
            <p className="mt-1 text-xs text-slate-500">
              {tasks.length === 0
                ? 'Crea tu primera tarea pulsando en "Nueva tarea".'
                : 'Prueba a cambiar los filtros o el texto de búsqueda.'}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredTasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                canDelete={appUser.role === 'admin' || task.createdByUid === appUser.uid}
                onEdit={openEditModal}
                onDelete={deleteTask}
                onQuickStatusChange={updateTask}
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
          } else {
            await createTask(data);
          }
        }}
        initialTask={editingTask}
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
