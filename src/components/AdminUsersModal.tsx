import { Shield, ShieldCheck, X } from 'lucide-react';
import { AppUser, UserRole } from '../types/task';

interface AdminUsersModalProps {
  isOpen: boolean;
  onClose: () => void;
  users: AppUser[];
  currentUid: string;
  onChangeRole: (uid: string, role: UserRole) => Promise<void>;
}

export function AdminUsersModal({
  isOpen,
  onClose,
  users,
  currentUid,
  onChangeRole,
}: AdminUsersModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-indigo-600" />
            <h2 className="text-lg font-bold text-slate-900">Gestión de usuarios (Admin)</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="max-h-[65vh] divide-y divide-slate-100 overflow-y-auto p-6">
          {users.map((u) => {
            const isSelf = u.uid === currentUid;
            return (
              <div key={u.uid} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900">
                    {u.displayName} {isSelf && <span className="text-xs text-slate-400">(Tú)</span>}
                  </p>
                  <p className="truncate text-xs text-slate-500">{u.email}</p>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    disabled={isSelf}
                    value={u.role}
                    onChange={(e) => onChangeRole(u.uid, e.target.value as UserRole)}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 disabled:bg-slate-100 disabled:text-slate-400"
                  >
                    <option value="user">Usuario</option>
                    <option value="admin">Admin</option>
                  </select>
                  {u.role === 'admin' && <Shield className="h-4 w-4 text-indigo-600" />}
                </div>
              </div>
            );
          })}
        </div>

        <div className="border-t border-slate-100 bg-slate-50 px-6 py-3 text-xs text-slate-500 rounded-b-2xl">
          Los usuarios con rol <strong>Admin</strong> pueden ver, editar y eliminar todas las tareas
          del equipo.
        </div>
      </div>
    </div>
  );
}
