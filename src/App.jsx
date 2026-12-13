import React, { lazy, Suspense, useCallback, useState, useEffect } from 'react';
import AppNavigation from './components/AppNavigation';
import Footer from './components/Footer';
import AuthPage from './AuthPage';
import PracticeFormats from './components/PracticeFormats';
import { clearDraftCache } from './interviewDrafts';
import { requestApi } from './api';
import { isReportSection, pageFromHash } from './navigation';

const PracticeQuestionSet = lazy(() => import('./components/PracticeQuestionSet'));
const HowItWorksSection = lazy(() => import('./components/HowItWorksSection'));
const TipsSection = lazy(() => import('./components/TipsSection'));
const VideoAnalysis = lazy(() => import('./components/VideoAnalysis'));
const MyReports = lazy(() => import('./components/MyReports'));
const MockInterview = lazy(() => import('./components/MockInterview'));
const VoicePractice = lazy(() => import('./components/VoicePractice'));

export default function App() {
  const [user, setUser] = useState(null);
  const [restoreOnLoad, setRestoreOnLoad] = useState(true);
  const [logoutPending, setLogoutPending] = useState(false);
  const [logoutError, setLogoutError] = useState('');

  const clearSession = useCallback(() => {
    clearDraftCache();
    setRestoreOnLoad(false);
    setUser(null);
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    if (!user?.isDemo) return;
    const remaining = Date.parse(user.demoExpiresAt) - Date.now();
    const timer = setTimeout(() => {
      window.history.replaceState(null, '', '#home');
      clearSession();
    }, Math.max(0, remaining));
    return () => clearTimeout(timer);
  }, [user, clearSession]);

  async function signOut() {
    setLogoutPending(true);
    setLogoutError('');
    try {
      await requestApi('/auth/logout', { method: 'POST', timeout: 15_000 });
      if (user.isDemo) window.history.replaceState(null, '', '#home');
      clearSession();
    } catch {
      setLogoutError('Could not sign out. Check your connection and try again.');
    } finally {
      setLogoutPending(false);
    }
  }

  if (!user) return <AuthPage restoreOnLoad={restoreOnLoad} onAuthSuccess={setUser} />;

  return <InterviewApp user={user} onSignOut={signOut} onSessionExpired={clearSession}
    logoutPending={logoutPending} logoutError={logoutError} />;
}

function InterviewApp({ user, onSignOut, onSessionExpired, logoutPending, logoutError }) {
  const [location, setLocation] = useState(() => {
    const hash = window.location.hash;
    return { hash, voiceVisited: pageFromHash(hash) === 'voice-practice' };
  });
  const [latestReportId, setLatestReportId] = useState(null);
  const currentPage = pageFromHash(location.hash);
  const syncLocation = useCallback(() => {
    const hash = window.location.hash;
    setLocation(previous => ({ hash, voiceVisited: previous.voiceVisited || pageFromHash(hash) === 'voice-practice' }));
  }, []);

  useEffect(() => {
    window.addEventListener('popstate', syncLocation);
    window.addEventListener('hashchange', syncLocation);
    return () => {
      window.removeEventListener('popstate', syncLocation);
      window.removeEventListener('hashchange', syncLocation);
    };
  }, [syncLocation]);

  const navigateHash = hash => {
    if (hash !== window.location.hash) window.history.pushState(null, '', hash);
    syncLocation();
    window.scrollTo(0, 0);
  };

  const setCurrentPage = page => {
    if (page === 'reports' && isReportSection(location.hash.split('/')[0])) return;
    navigateHash('#' + page);
  };

  const renderPage = content => (
    <div className="app-shell">
      <AppNavigation currentPage={currentPage} user={user} onNavigate={setCurrentPage} onSignOut={onSignOut} logoutPending={logoutPending} />
      {user.isDemo && (
        <aside className="demo-banner" aria-label="Demo session">
          <div className="page-width">
            <p><strong>Demo account</strong> · Sample scores only. Live AI is off. Session ends at{' '}
              <time dateTime={user.demoExpiresAt}>{new Date(user.demoExpiresAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</time>.
            </p>
            <button type="button" className="text-button" onClick={onSignOut} disabled={logoutPending}>
              {logoutPending ? 'Exiting…' : 'Exit demo'}
            </button>
          </div>
        </aside>
      )}
      {logoutError && <p className="page-width" role="alert">{logoutError}</p>}
      <Suspense fallback={<main className="restore-session"><p role="status">Loading page…</p></main>}>
        {location.voiceVisited && <VoicePractice isDemo={user.isDemo} active={currentPage === 'voice-practice'} onSignOut={onSessionExpired}
          onNavigate={setCurrentPage} onReportSaved={setLatestReportId} />}
        {content}
      </Suspense>
      <Footer currentPage={currentPage} onNavigate={setCurrentPage} />
    </div>
  );

  if (currentPage === 'interview') {
    return renderPage(<MockInterview isDemo={user.isDemo} onSignOut={onSessionExpired} />);
  }

  if (currentPage === 'reports') {
    return renderPage(<MyReports isDemo={user.isDemo} onSignOut={onSessionExpired} latestReportId={latestReportId} hash={location.hash} onNavigate={navigateHash} />);
  }

  if (currentPage === 'voice-practice') return renderPage(null);

  if (currentPage === 'camera-practice') {
    return renderPage(<VideoAnalysis isDemo={user.isDemo} onSignOut={onSessionExpired} />);
  }

  if (currentPage === 'practice-set') {
    return renderPage(
      <main className="page-width page-content">
        <header className="page-heading">
          <h1>Practice Sets</h1>
          <p>Browse interview questions, check model answers, and track your progress.</p>
        </header>
        <PracticeQuestionSet />
      </main>
    );
  }

  if (currentPage === 'how-it-works') {
    return renderPage(
      <main className="page-width page-content">
        <header className="page-heading">
          <h1>How It Works</h1>
          <p>Follow a guided practice session from selecting a question to reviewing your answer.</p>
        </header>
        <HowItWorksSection onStart={() => setCurrentPage('voice-practice')} />
      </main>
    );
  }

  if (currentPage === 'tips') {
    return renderPage(
      <main className="page-width page-content">
        <header className="page-heading">
          <h1>Interview Tips</h1>
          <p>Prepare for the conversation, structure your answers, and follow up afterward.</p>
        </header>
        <TipsSection />
      </main>
    );
  }

  return renderPage(
    <main className="page-width page-content">
      <header className="page-heading overview-heading">
        <div>
          <h1>Interview practice</h1>
          <p>Choose a practice format to work on your answers, then review your progress in My Reports.</p>
        </div>
        <button type="button" className="button button-secondary" onClick={() => setCurrentPage('reports')}>View my reports</button>
      </header>
      <PracticeFormats onNavigate={setCurrentPage} />
    </main>
  );
}
