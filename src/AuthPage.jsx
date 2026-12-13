import React, { useCallback, useEffect, useRef, useState } from 'react';
import { requestApi } from './api';
import { clearDraftCache } from './interviewDrafts';
import LandingPage from './components/LandingPage';
import './auth.css';

export default function AuthPage({ restoreOnLoad, onAuthSuccess }) {
  const active = useRef(null);
  const [mode, setMode] = useState(null);
  const [pending, setPending] = useState(null);
  const [notice, setNotice] = useState(null);

  // An explicit action takes priority over the background check. Never let a
  // late /me result replace a newer session or discard that user's drafts.
  const authenticate = useCallback(async (action, { body, page } = {}) => {
    active.current?.abort();
    const controller = new AbortController();
    active.current = controller;
    const { signal } = controller;
    const checking = action === 'me';
    const demo = action === 'demo';
    const target = page || action;
    const slow = setTimeout(() => {
      if (!signal.aborted) setNotice({ target, message: checking
        ? 'Checking your session. You can explore this page while the server starts.'
        : 'The server is taking a little longer. We’re still connecting.' });
    }, 4000);

    try {
      let data;
      try {
        data = await requestApi('/auth/' + action, {
          signal, body, method: checking ? 'GET' : 'POST', timeout: checking ? 25_000 : 45_000,
        });
        if (demo && !data.user?.isDemo) throw new Error();
      } catch (error) {
        // A visitor may click Demo while an existing cookie is still being checked.
        if (!demo || error.status !== 409 || signal.aborted) throw error;
        data = await requestApi('/auth/me', { signal, timeout: 25_000 });
      }
      if (signal.aborted) return;
      if (!data.user) throw new Error();
      if (demo && data.user.isDemo) window.history.replaceState(null, '', '#' + page);
      else if (['#practice-modes', '#sample', '#faq', '#top'].includes(window.location.hash)) {
        window.history.replaceState(null, '', '#home');
      }
      window.scrollTo(0, 0);
      onAuthSuccess(data.user);
    } catch (error) {
      if (signal.aborted) return;
      if (checking && error.status === 401) {
        clearDraftCache();
        setNotice(null);
      } else {
        const message = checking ? 'Couldn’t check your session. You can still view the sample.'
          : error.status ? error.message : 'Couldn’t connect. Please try again.';
        setNotice({ target, message, error: true });
      }
    } finally {
      clearTimeout(slow);
      if (!signal.aborted) {
        active.current = null;
        setPending(null);
      }
    }
  }, [onAuthSuccess]);

  useEffect(() => {
    try {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    } catch {
      // Cookie authentication also works when browser storage is disabled.
    }
    if (restoreOnLoad) authenticate('me');
    return () => active.current?.abort();
  }, [authenticate, restoreOnLoad]);

  function start(action, options) {
    if (pending) return;
    if (action === 'me') {
      setNotice({ target: 'me', message: 'Checking your session…' });
    } else {
      setNotice(null);
      setPending(options?.page || action);
    }
    authenticate(action, options);
  }

  function showAccount(next) {
    if (pending) return;
    setNotice(null);
    setMode(next);
  }

  return (
    <>
      <LandingPage onAccount={showAccount} onDemo={page => start('demo', { page })}
        notice={mode ? null : notice} pending={pending} onRetry={() => start('me')} />
      {mode && (
        <AccountDialog mode={mode} onMode={showAccount} busy={Boolean(pending)}
          notice={notice?.target === mode ? notice : null} onSubmit={body => start(mode, { body })} />
      )}
    </>
  );
}

function AccountDialog({ mode, onMode, busy, notice, onSubmit }) {
  const dialog = useRef(null);
  const [showPass, setShowPass] = useState(false);
  const login = mode === 'login';

  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  function submit(event) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const body = { email: values.get('email').trim(), password: values.get('password') };
    if (!login) body.name = values.get('name').trim();
    onSubmit(body);
  }

  return (
    <dialog className="account-dialog" ref={dialog} aria-labelledby="auth-heading"
      onCancel={event => { event.preventDefault(); onMode(null); }}>
      <h2 id="auth-heading">{login ? 'Sign in' : 'Create your account'}</h2>
      <p>{login ? 'Open your saved interviews and reports.' : 'Save your answers and track your progress.'}</p>
      <form className="auth-form" onSubmit={submit}>
        {!login && (
          <div className="auth-field">
            <label htmlFor="auth-name">Full name</label>
            <input id="auth-name" name="name" autoComplete="name" required maxLength={100} pattern=".*\S.*" />
          </div>
        )}
        <div className="auth-field">
          <label htmlFor="auth-email">Email address</label>
          <input id="auth-email" name="email" type="email" autoComplete="email" required maxLength={254} />
        </div>
        <div className="auth-field">
          <label htmlFor="auth-password">Password</label>
          <div className="auth-password">
            <input id="auth-password" name="password" type={showPass ? 'text' : 'password'} minLength={6}
              autoComplete={login ? 'current-password' : 'new-password'} required />
            <button type="button" aria-label={showPass ? 'Hide password' : 'Show password'}
              onClick={() => setShowPass(value => !value)}>{showPass ? 'Hide' : 'Show'}</button>
          </div>
          {!login && <small>Use at least 6 characters.</small>}
        </div>
        {notice && <p className="auth-message" role={notice.error ? 'alert' : 'status'}>{notice.message}</p>}
        <button type="submit" className="button" disabled={busy}>
          {busy ? (login ? 'Signing in…' : 'Creating account…') : (login ? 'Sign in' : 'Create account')}
        </button>
      </form>
      <div className="auth-switch">
        {login ? 'New here?' : 'Already have an account?'}
        <button type="button" className="text-button" disabled={busy}
          onClick={() => { setShowPass(false); onMode(login ? 'register' : 'login'); }}>
          {login ? 'Create an account' : 'Sign in'}
        </button>
      </div>
      <button className="account-close" type="button" aria-label="Close" disabled={busy} onClick={() => onMode(null)}>×</button>
    </dialog>
  );
}
