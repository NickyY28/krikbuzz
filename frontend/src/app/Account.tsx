import { UserRound, X, LogOut } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { AuthResponse } from '@krikbuzz/contracts/auth';
import { api } from './useLiveMatch';
export type User = AuthResponse['user'];
const endpoint = api.replace('/matches/demo', '/auth');
export function Account({
  user,
  onChange,
}: {
  user?: User;
  onChange: (user?: User) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [signup, setSignup] = useState(false);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    const logout = () => {
      sessionStorage.removeItem('token');
      onChange();
    };
    const token = sessionStorage.getItem('token');
    if (token)
      fetch(endpoint + '/me', {
        headers: { Authorization: 'Bearer ' + token },
        signal: controller.signal,
      })
        .then(async (r) => {
          if (r.ok) onChange(await r.json());
          else if (r.status === 401) logout();
        })
        .catch(() => {});
    const open = () => dialog.current?.showModal();
    window.addEventListener('signed-out', logout);
    window.addEventListener('login-required', open);
    return () => {
      controller.abort();
      window.removeEventListener('signed-out', logout);
      window.removeEventListener('login-required', open);
    };
  }, [onChange]);
  return (
    <>
      <button
        className="account"
        onClick={() =>
          user
            ? window.dispatchEvent(new Event('signed-out'))
            : dialog.current?.showModal()
        }
      >
        {user ? <LogOut size={16} /> : <UserRound size={16} />}
        {user ? 'Sign out' : 'Sign in'}
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="auth-title"
        onClose={() => setError('')}
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const form = e.currentTarget;
            setPending(true);
            setError('');
            try {
              const r = await fetch(
                endpoint + (signup ? '/signup' : '/login'),
                {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify(Object.fromEntries(new FormData(form))),
                },
              );
              if (!r.ok) {
                setError(r.status < 500 ? await r.text() : 'Please try again.');
                return;
              }
              const data: AuthResponse = await r.json();
              sessionStorage.setItem('token', data.token);
              onChange(data.user);
              form.reset();
              dialog.current?.close();
            } catch {
              setError('Could not connect. Try again.');
            } finally {
              setPending(false);
            }
          }}
        >
          <div className="flex items-center justify-between">
            <h2 id="auth-title">{signup ? 'Create account' : 'Sign in'}</h2>
            <button
              type="button"
              aria-label="Close"
              onClick={() => dialog.current?.close()}
            >
              <X size={19} />
            </button>
          </div>
          {signup && (
            <input
              name="name"
              autoComplete="name"
              aria-label="Display name"
              placeholder="Display name"
              required
              maxLength={40}
            />
          )}
          <input
            name="email"
            type="email"
            aria-label="Email"
            placeholder="Email"
            autoComplete="email"
            required
          />
          <input
            name="password"
            type="password"
            autoComplete={signup ? 'new-password' : 'current-password'}
            aria-label="Password"
            placeholder="Password (8+ characters)"
            required
            minLength={8}
          />
          {error && <p role="alert">{error}</p>}
          <button type="submit" disabled={pending}>
            {pending ? 'Please wait…' : signup ? 'Create account' : 'Sign in'}
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              setSignup(!signup);
              setError('');
            }}
          >
            {signup ? 'Already registered? Sign in' : 'Create an account'}
          </button>
        </form>
      </dialog>
    </>
  );
}
