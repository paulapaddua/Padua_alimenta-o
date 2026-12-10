/**
 * Login. Com o Supabase configurado, a senha é verificada na nuvem e os dados
 * ficam salvos lá (aparecem em qualquer aparelho). Sem ele, o login é só local.
 */
import { cloudEnabled, supabase } from './supabase';

export interface User {
  id: string;
  name: string;
  login: string;
  /** E-mail da conta no Supabase (Authentication → Users). */
  email: string;
  /** Senha usada apenas no modo local (sem Supabase). */
  password: string;
  /** Chave do localStorage onde fica a cópia local dos dados desta usuária. */
  storageKey: string;
}

export const USERS: User[] = [
  // Paula continua usando a chave antiga, então os dados já salvos são mantidos.
  { id: 'paula', name: 'Paula', login: 'paula', email: 'paula@meuprato.app', password: 'paula123', storageKey: 'meu-prato' },
  { id: 'larissa', name: 'Larissa', login: 'larissa', email: 'larissa@meuprato.app', password: 'larissa123', storageKey: 'meu-prato:larissa' },
];

const SESSION_KEY = 'meu-prato:session';

export function getCurrentUser(): User | null {
  try {
    const id = localStorage.getItem(SESSION_KEY);
    return USERS.find((u) => u.id === id) ?? null;
  } catch {
    return null;
  }
}

/** Retorna uma mensagem de erro, ou null se entrou. Recarrega o app para carregar os dados da usuária. */
export async function login(loginName: string, password: string): Promise<string | null> {
  const user = USERS.find((u) => u.login === loginName.trim().toLowerCase());
  if (!user) return 'Usuária não encontrada.';

  if (cloudEnabled) {
    const { error } = await supabase!.auth.signInWithPassword({ email: user.email, password });
    if (error) {
      if (/invalid login credentials/i.test(error.message)) return 'Senha incorreta.';
      if (/fetch|network/i.test(error.message)) return 'Sem conexão com a internet. Tente de novo.';
      return `Não foi possível entrar: ${error.message}`;
    }
  } else if (user.password !== password) {
    return 'Senha incorreta.';
  }

  localStorage.setItem(SESSION_KEY, user.id);
  location.reload();
  return null;
}

export async function logout() {
  if (cloudEnabled) {
    // Garante que a última alteração chegou na nuvem antes de sair.
    const { flushSync } = await import('./sync');
    await flushSync();
    await supabase!.auth.signOut().catch(() => {});
  }
  localStorage.removeItem(SESSION_KEY);
  location.hash = '#/';
  location.reload();
}
