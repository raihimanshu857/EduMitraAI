import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { Button } from '../../../packages/ui/src/button.js';
import { api, base, useAuth } from './client.js';
export function Access() {
  const queries = useQueryClient();
  const location = useLocation(),
    navigate = useNavigate();
  const mode = location.pathname.slice(1) || 'login';
  const { register, handleSubmit, reset } = useForm<{
    email: string;
    password: string;
    name: string;
    role: 'STUDENT' | 'INSTRUCTOR';
  }>();
  const [message, setMessage] = useState(''),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    setMessage('');
    reset();
  }, [mode, reset]);
  const headings: Record<string, string> = {
    login: 'Welcome back',
    register: 'Create your account',
    forgot: 'Reset your password',
    reset: 'Choose a new password',
    verify: 'Verify your email',
  };
  const submit = handleSubmit(async (values) => {
    setBusy(true);
    setMessage('');
    try {
      if (mode === 'login') {
        const session = await api('login', {
          body: { email: values.email, password: values.password },
        });
        queries.clear();
        useAuth.setState({ session, loaded: true });
        const dest = new URLSearchParams(location.search).get('next');
        navigate(
          dest?.startsWith('/courses/') && /^\/courses\/[a-f\d]{24}$/i.test(dest) ? dest : '/app',
        );
      } else if (mode === 'register') {
        await api('register', { body: values });
        setMessage('Check your email for your verification link.');
      } else if (mode === 'forgot') {
        await api('forgot', { body: { email: values.email } });
        setMessage('If your account is eligible, a reset link will arrive by email.');
      } else {
        const token = location.hash.slice(1);
        if (mode === 'verify') await api('verify', { body: { token } });
        else await api('reset', { body: { token, password: values.password } });
        navigate('/login', { replace: true });
      }
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Request failed');
    } finally {
      setBusy(false);
    }
  });
  return (
    <main className="container section">
      <section className="auth-panel card">
        <div className="eyebrow">Account access</div>
        <h1>{headings[mode]}</h1>
        <form onSubmit={submit}>
          {mode === 'register' && (
            <label>
              Full name
              <input required {...register('name')} />
            </label>
          )}
          {['login', 'register', 'forgot'].includes(mode) && (
            <label>
              Email address
              <input type="email" autoComplete="email" required {...register('email')} />
            </label>
          )}
          {['login', 'register', 'reset'].includes(mode) && (
            <label>
              Password
              <input
                type="password"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                minLength={mode === 'login' ? 1 : 12}
                required
                {...register('password')}
              />
            </label>
          )}
          {mode === 'register' && (
            <label>
              Account type
              <select {...register('role')}>
                <option value="STUDENT">Student</option>
                <option value="INSTRUCTOR">Instructor</option>
              </select>
            </label>
          )}
          <Button disabled={busy}>
            {busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : headings[mode]}
          </Button>
        </form>
        <p role="status">{message}</p>
        {mode === 'login' && (
          <p className="links">
            <Link to="/forgot">Forgot password?</Link>
            <a href={base + '/api/v1/auth/google'}>Sign in with Google</a>
          </p>
        )}
        <Link to={mode === 'login' ? '/register' : '/login'}>
          {mode === 'login' ? 'Create an account' : 'Back to sign in'}
        </Link>
      </section>
    </main>
  );
}
