/**
 * Sincronização com a nuvem (Supabase).
 * - Ao abrir o app: baixa os dados da conta (ou envia os dados locais, na primeira vez).
 * - A cada alteração: salva uma cópia local na hora e envia para a nuvem logo depois.
 * - Sem internet: continua salvando no aparelho e envia quando a conexão voltar.
 */
import { useSyncExternalStore } from 'react';
import { exportSnapshot, useStore } from '../store/useStore';
import { getCurrentUser } from './auth';
import { DATA_TABLE, cloudEnabled, supabase } from './supabase';

export type SyncStatus = 'local' | 'carregando' | 'salvando' | 'salvo' | 'offline';

let status: SyncStatus = cloudEnabled ? 'carregando' : 'local';
const listeners = new Set<() => void>();
function setStatus(s: SyncStatus) {
  status = s;
  listeners.forEach((l) => l());
}
export function useSyncStatus() {
  return useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => status,
  );
}

interface Meta {
  /** Há alterações locais ainda não enviadas. */
  dirty: boolean;
  localChangedAt: number;
  /** updated_at da última versão baixada/enviada. */
  remoteUpdatedAt?: string;
}

const user = getCurrentUser();
const META_KEY = user ? `${user.storageKey}:sync` : '';

function readMeta(): Meta {
  try {
    return { dirty: false, localChangedAt: 0, ...JSON.parse(localStorage.getItem(META_KEY) ?? '{}') };
  } catch {
    return { dirty: false, localChangedAt: 0 };
  }
}
function writeMeta(m: Meta) {
  localStorage.setItem(META_KEY, JSON.stringify(m));
}

let userId: string | null = null;
let applyingRemote = false;
let timer: ReturnType<typeof setTimeout> | undefined;
let pushing: Promise<void> | null = null;
let changeCounter = 0;

async function push(): Promise<void> {
  if (!supabase || !userId) return;
  if (pushing) {
    await pushing;
    if (!readMeta().dirty) return;
  }
  const sentAt = changeCounter;
  setStatus('salvando');
  pushing = (async () => {
    const updatedAt = new Date().toISOString();
    const { error } = await supabase.from(DATA_TABLE).upsert({ user_id: userId, data: exportSnapshot(), updated_at: updatedAt });
    if (error) {
      setStatus('offline');
      return;
    }
    // Se mudou algo enquanto enviava, continua "sujo" e será enviado de novo.
    const stillDirty = changeCounter !== sentAt;
    writeMeta({ ...readMeta(), dirty: stillDirty, remoteUpdatedAt: updatedAt });
    setStatus(stillDirty ? 'salvando' : 'salvo');
    if (stillDirty) schedulePush();
  })();
  try {
    await pushing;
  } finally {
    pushing = null;
  }
}

function schedulePush(delay = 1200) {
  clearTimeout(timer);
  timer = setTimeout(() => void push(), delay);
}

async function pull(): Promise<void> {
  if (!supabase || !userId) return;
  const { data: row, error } = await supabase.from(DATA_TABLE).select('data, updated_at').eq('user_id', userId).maybeSingle();
  if (error) {
    setStatus('offline');
    return;
  }
  const meta = readMeta();
  if (!row) {
    // Primeira vez nesta conta: envia o que já está salvo no aparelho.
    await push();
    return;
  }
  const remoteTime = Date.parse(row.updated_at);
  if (meta.dirty && meta.localChangedAt > remoteTime) {
    await push();
    return;
  }
  if (row.updated_at !== meta.remoteUpdatedAt) {
    applyingRemote = true;
    try {
      useStore.getState().importData(row.data);
    } finally {
      applyingRemote = false;
    }
  }
  writeMeta({ dirty: false, localChangedAt: meta.localChangedAt, remoteUpdatedAt: row.updated_at });
  setStatus('salvo');
}

let started: Promise<void> | null = null;

/** Inicia a sincronização. Resolve quando os dados iniciais estão prontos (ou após alguns segundos sem internet). */
export function startSync(): Promise<void> {
  if (started) return started;
  started = (async () => {
    if (!supabase || !user) return;
    const { data } = await supabase.auth.getSession();
    if (!data.session) {
      // Sessão da nuvem expirou: volta para a tela de login.
      localStorage.removeItem('meu-prato:session');
      location.reload();
      return new Promise<void>(() => {});
    }
    userId = data.session.user.id;

    useStore.subscribe(() => {
      if (applyingRemote) return;
      changeCounter++;
      writeMeta({ ...readMeta(), dirty: true, localChangedAt: Date.now() });
      setStatus('salvando');
      schedulePush();
    });
    window.addEventListener('online', () => readMeta().dirty && void push());
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') void flushSync();
      else if (readMeta().dirty) void push();
      else void pull(); // traz o que foi feito em outro aparelho
    });

    setStatus('carregando');
    await Promise.race([pull(), new Promise((r) => setTimeout(r, 6000))]);
    if (status === 'carregando') setStatus('offline');
  })();
  return started;
}

/** Envia imediatamente o que estiver pendente. */
export async function flushSync() {
  clearTimeout(timer);
  if (readMeta().dirty) await push();
  else if (pushing) await pushing;
}
