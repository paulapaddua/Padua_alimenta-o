/**
 * Login local (sem servidor). Cada usuária tem seus próprios dados salvos
 * separadamente no navegador. Atenção: como o app roda só no navegador,
 * isso separa os perfis, mas não é uma proteção forte de segurança.
 */

export interface User {
  id: string;
  name: string;
  login: string;
  password: string;
  /** Chave do localStorage onde ficam os dados desta usuária. */
  storageKey: string;
}

export const USERS: User[] = [
  // Paula continua usando a chave antiga, então os dados já salvos são mantidos.
  { id: 'paula', name: 'Paula', login: 'paula', password: 'paula123', storageKey: 'meu-prato' },
  { id: 'larissa', name: 'Larissa', login: 'larissa', password: 'larissa123', storageKey: 'meu-prato:larissa' },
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

/** Retorna true se login e senha conferem. Recarrega o app para carregar os dados da usuária. */
export function login(loginName: string, password: string): boolean {
  const user = USERS.find((u) => u.login === loginName.trim().toLowerCase() && u.password === password);
  if (!user) return false;
  localStorage.setItem(SESSION_KEY, user.id);
  location.reload();
  return true;
}

export function logout() {
  localStorage.removeItem(SESSION_KEY);
  location.hash = '#/';
  location.reload();
}
