import clsx from 'clsx';
import { ArrowLeft, LogIn } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { Logo } from '../components/Layout';
import { Button } from '../components/ui';
import { type User, USERS, login } from '../lib/auth';

const AVATAR_COLORS = ['bg-sage-100 text-sage-800', 'bg-butter-100 text-butter-700'];

export default function Login() {
  const [selected, setSelected] = useState<User | null>(null);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const [loading, setLoading] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selected || loading) return;
    setLoading(true);
    const err = await login(selected.login, password);
    if (err) {
      setError(err);
      setLoading(false);
    }
  };

  const back = () => {
    setSelected(null);
    setPassword('');
    setError('');
  };

  return (
    <div className="flex min-h-dvh items-center justify-center p-6">
      <div className="card w-full max-w-sm space-y-6 p-7">
        <Logo />

        {!selected ? (
          <>
            <div>
              <h1 className="font-display text-2xl font-semibold">Quem está aqui?</h1>
              <p className="mt-1 text-sm text-muted">Cada uma tem seu próprio cardápio, diário e progresso.</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {USERS.map((u, i) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => setSelected(u)}
                  className="flex flex-col items-center gap-3 rounded-3xl border border-line bg-white p-5 transition hover:border-sage-300 hover:bg-sage-50 active:scale-[0.97]"
                >
                  <span
                    className={clsx(
                      'flex h-16 w-16 items-center justify-center rounded-full font-display text-2xl font-semibold',
                      AVATAR_COLORS[i % AVATAR_COLORS.length],
                    )}
                  >
                    {u.name[0]}
                  </span>
                  <span className="text-sm font-semibold">{u.name}</span>
                </button>
              ))}
            </div>
          </>
        ) : (
          <form onSubmit={submit} className="space-y-5">
            <button
              type="button"
              onClick={back}
              className="flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-ink"
            >
              <ArrowLeft size={14} /> Trocar pessoa
            </button>
            <div>
              <h1 className="font-display text-2xl font-semibold">Oi, {selected.name}!</h1>
              <p className="mt-1 text-sm text-muted">Digite sua senha para entrar.</p>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="login-pass" className="label">Senha</label>
              <input
                id="login-pass"
                type="password"
                className="input"
                autoComplete="current-password"
                autoFocus
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError('');
                }}
              />
            </div>
            {error && (
              <p role="alert" className="text-sm font-medium text-blush-700">
                {error}
              </p>
            )}
            <Button type="submit" size="lg" className="w-full" icon={<LogIn size={18} />} disabled={loading || !password}>
              {loading ? 'Entrando…' : 'Entrar'}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
