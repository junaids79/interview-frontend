import React, { useState } from 'react';
import { requestApi } from './api';
import { siteName } from './brand';
import PracticeIcon from './components/PracticeIcon';
import './auth.css';

export default function AuthPage({ onAuthSuccess }) {
  const [mode, setMode]         = useState('login');   // 'login' | 'register'
  const [name, setName]         = useState('');
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [pending, setPending]   = useState(null);
  const loading = pending !== null;
  const [error, setError]       = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setError('');

    if (!email || !password || (mode === 'register' && !name)) {
      setError('Please fill in all fields.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setPending(mode);
    try {
      const endpoint = mode === 'login' ? '/login' : '/register';
      const body     = mode === 'login'
        ? { email, password }
        : { name, email, password };

      const data = await requestApi(`/auth${endpoint}`, { body });

      // Guard: make sure we got a valid user object back
      if (!data.user) {
        setError('The server did not return your account. Try again.');
        return;
      }

      // Ensure name field exists (fallback to email prefix if missing)
      const safeUser = {
        ...data.user,
        name: data.user.name || data.user.email?.split('@')[0] || 'User',
      };

      onAuthSuccess(safeUser);
    } catch (err) {
      setError(err.status ? err.message : 'Cannot reach the server. Please try again.');
    } finally {
      setPending(null);
    }
  };

  async function openDemo() {
    if (loading) return;
    setError('');
    setPending('demo');
    try {
      const { user } = await requestApi('/auth/demo', { method: 'POST' });
      if (!user?.isDemo) throw new Error();
      window.history.replaceState(null, '', '#interview-progress');
      onAuthSuccess(user);
    } catch (err) {
      setError(err.status ? err.message : 'Could not open the demo. Please try again.');
    } finally {
      setPending(null);
    }
  }

  const selectMode = nextMode => {
    setMode(nextMode);
    setShowPass(false);
    setError('');
  };

  return (
    <main className="auth-layout">
      <header className="auth-header">
        <div className="page-width">
          <div className="brand-lockup">
            <span className="brand-mark" aria-hidden="true">AI</span>
            <span>{siteName}</span>
          </div>
        </div>
      </header>
      <div className="auth-workspace page-width">
        <aside className="auth-intro" aria-labelledby="auth-intro-title">
          <h2 id="auth-intro-title">Practice for your next interview</h2>
          <ul>
            <li><PracticeIcon name="voice" /> Answer a question aloud</li>
            <li><PracticeIcon name="face" /> Replay a practice recording</li>
            <li><PracticeIcon name="written" /> Compare written answers and retries</li>
          </ul>
        </aside>
        <section className="auth-card panel" aria-labelledby="auth-heading">
          <h1 id="auth-heading">{mode === 'login' ? 'Sign in' : 'Create your account'}</h1>
          <p>{mode === 'login' ? 'Open your saved interviews and practice reports.' : 'Save your mock interviews and practice reports.'}</p>
          <form className="auth-form" onSubmit={handleSubmit}>
            {mode === 'register' && (
              <div className="auth-field">
                <label htmlFor="auth-name">Full name</label>
                <input id="auth-name" type="text" autoComplete="name" value={name} onChange={event => setName(event.target.value)} required />
              </div>
            )}
            <div className="auth-field">
              <label htmlFor="auth-email">Email address</label>
              <input id="auth-email" type="email" autoComplete="username" value={email} onChange={event => setEmail(event.target.value)} required />
            </div>
            <div className="auth-field">
              <label htmlFor="auth-password">Password</label>
              <div className="auth-password">
                <input
                  id="auth-password"
                  type={showPass ? 'text' : 'password'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={event => setPassword(event.target.value)}
                  required
                />
                <button type="button" aria-label={showPass ? 'Hide password' : 'Show password'} onClick={() => setShowPass(visible => !visible)}>
                  {showPass ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>
            {error && <p className="auth-error" role="alert">{error}</p>}
            <button type="submit" className="button" disabled={loading}>
              {pending === mode
                ? mode === 'login' ? 'Signing in…' : 'Creating account…'
                : mode === 'login' ? 'Sign in' : 'Create account'}
            </button>
          </form>
          {mode === 'login' && (
            <div className="auth-demo">
              <button type="button" className="button button-secondary" onClick={openDemo} disabled={loading}
                aria-describedby="demo-description">
                {pending === 'demo' ? 'Opening demo…' : 'Explore demo'}
              </button>
              <p id="demo-description">Try a 30-minute session without signing up.</p>
            </div>
          )}
          <div className="auth-switch">
            <span>{mode === 'login' ? 'New here?' : 'Already have an account?'}</span>
            <button type="button" className="text-button" disabled={loading} onClick={() => selectMode(mode === 'login' ? 'register' : 'login')}>
              {mode === 'login' ? 'Create an account' : 'Sign in'}
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}
