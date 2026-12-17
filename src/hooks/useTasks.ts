import { useEffect, useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { AppUser, TaskFormData, TaskItem, UserRole } from '../types/task';

export function useTasks(appUser: AppUser | null) {
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [users, setUsers] = useState<AppUser[]>([]);
  const [loadingTasks, setLoadingTasks] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Cargar directorio de usuarios para poder delegar tareas y gestionar roles (admin)
  useEffect(() => {
    if (!appUser) {
      setUsers([]);
      return;
    }

    const q = query(collection(db, 'users'), orderBy('displayName', 'asc'));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setUsers(snap.docs.map((d) => d.data() as AppUser));
      },
      (err) => {
        console.error('Error cargando usuarios:', err);
      },
    );

    return () => unsub();
  }, [appUser]);

  // Suscripción en tiempo real a tareas según visibilidad del usuario
  useEffect(() => {
    if (!appUser) {
      setTasks([]);
      setLoadingTasks(false);
      return;
    }

    setLoadingTasks(true);
    setError(null);

    if (appUser.role === 'admin') {
      const q = query(collection(db, 'tasks'), orderBy('createdAt', 'desc'));
      const unsub = onSnapshot(
        q,
        (snap) => {
          const list = snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<TaskItem, 'id'>),
          }));
          setTasks(list);
          setLoadingTasks(false);
        },
        (err) => {
          console.error(err);
          setError('No se pudieron cargar las tareas. Revisa las reglas de Firestore.');
          setLoadingTasks(false);
        },
      );
      return () => unsub();
    }

    // Para usuarios estándar: tareas creadas por ellos O delegadas a su email
    const createdMap = new Map<string, TaskItem>();
    const delegatedMap = new Map<string, TaskItem>();
    let loadedCreated = false;
    let loadedDelegated = false;

    const syncMerged = () => {
      if (!loadedCreated || !loadedDelegated) return;
      const merged = new Map<string, TaskItem>([...createdMap, ...delegatedMap]);
      const sorted = Array.from(merged.values()).sort((a, b) => {
        if (a.requestedAt !== b.requestedAt) {
          return b.requestedAt.localeCompare(a.requestedAt);
        }
        return a.title.localeCompare(b.title);
      });
      setTasks(sorted);
      setLoadingTasks(false);
    };

    const qCreated = query(collection(db, 'tasks'), where('createdByUid', '==', appUser.uid));
    const qDelegated = query(
      collection(db, 'tasks'),
      where('delegatedEmails', 'array-contains', appUser.email.toLowerCase()),
    );

    const unsubCreated = onSnapshot(
      qCreated,
      (snap) => {
        createdMap.clear();
        snap.docs.forEach((d) => {
          createdMap.set(d.id, { id: d.id, ...(d.data() as Omit<TaskItem, 'id'>) });
        });
        loadedCreated = true;
        syncMerged();
      },
      (err) => {
        console.error(err);
        setError('No se pudieron cargar tus tareas.');
        setLoadingTasks(false);
      },
    );

    const unsubDelegated = onSnapshot(
      qDelegated,
      (snap) => {
        delegatedMap.clear();
        snap.docs.forEach((d) => {
          delegatedMap.set(d.id, { id: d.id, ...(d.data() as Omit<TaskItem, 'id'>) });
        });
        loadedDelegated = true;
        syncMerged();
      },
      (err) => {
        console.error(err);
        setError('No se pudieron cargar las tareas delegadas.');
        setLoadingTasks(false);
      },
    );

    return () => {
      unsubCreated();
      unsubDelegated();
    };
  }, [appUser]);

  const createTask = async (data: TaskFormData) => {
    if (!appUser) throw new Error('No autenticado');
    const cleanEmails = Array.from(
      new Set(data.delegatedTo.map((p) => p.email.trim().toLowerCase()).filter(Boolean)),
    );
    await addDoc(collection(db, 'tasks'), {
      ...data,
      delegatedEmails: cleanEmails,
      createdByUid: appUser.uid,
      createdByEmail: appUser.email.toLowerCase(),
      createdByName: appUser.displayName,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  };

  const updateTask = async (taskId: string, data: Partial<TaskFormData>) => {
    const payload: Record<string, unknown> = {
      ...data,
      updatedAt: serverTimestamp(),
    };
    if (data.delegatedTo) {
      payload.delegatedEmails = Array.from(
        new Set(data.delegatedTo.map((p) => p.email.trim().toLowerCase()).filter(Boolean)),
      );
    }
    await updateDoc(doc(db, 'tasks', taskId), payload);
  };

  const deleteTask = async (taskId: string) => {
    await deleteDoc(doc(db, 'tasks', taskId));
  };

  const updateUserRole = async (uid: string, role: UserRole) => {
    await updateDoc(doc(db, 'users', uid), { role });
  };

  return {
    tasks,
    users,
    loadingTasks,
    error,
    createTask,
    updateTask,
    deleteTask,
    updateUserRole,
  };
}
