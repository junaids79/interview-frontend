import React, { useCallback, useState, useEffect } from 'react';
import AppNavigation from './components/AppNavigation';
import PracticeQuestionSet from './components/PracticeQuestionSet';
import Footer from './components/Footer';
import HowItWorksSection from './components/HowItWorksSection';
import TipsSection from './components/TipsSection';
import AuthPage from './AuthPage';
import VideoAnalysis from './components/VideoAnalysis';
import MyReports from './components/MyReports';
import MockInterview from './components/MockInterview';
import PracticeFormats from './components/PracticeFormats';
import VoicePractice from './components/VoicePractice';
import { clearDraftCache } from './interviewDrafts';
import { requestApi } from './api';
import { isReportSection, pageFromHash } from './navigation';

export default function App() {
  const [session, setSession] = useState(null);
  const [isRestoring, setIsRestoring] = useState(true);
  const [restoreError, setRestoreError] = useState(false);
  const [restoreAttempt, setRestoreAttempt] = useState(0);

  const signOut = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    clearDraftCache();
    setSession(null);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const token = localStorage.getItem('token');

    async function restoreSession() {
      try {
        if (!token) return;
        const { user } = await requestApi('/auth/me', { token, signal: controller.signal });
        if (!controller.signal.aborted) setSession({ token, user });
      } catch (error) {
        if (controller.signal.aborted) return;
        if (error.status === 401 || error.status === 404) signOut();
        else setRestoreError(true);
      } finally {
        if (!controller.signal.aborted) setIsRestoring(false);
      }
    }

    restoreSession();
    return () => controller.abort();
  }, [restoreAttempt, signOut]);

  if (isRestoring) return <main className="restore-session"><p role="status">Checking your session…</p></main>;
  if (restoreError) {
    return (
      <main className="restore-session">
        <p role="alert">Could not check your session. Please try again.</p>
        <button type="button" className="button" onClick={() => {
          setRestoreError(false);
          setIsRestoring(true);
          setRestoreAttempt(count => count + 1);
        }}>Try again</button>
        <button type="button" className="button button-secondary" onClick={() => { signOut(); setRestoreError(false); }}>Sign out</button>
      </main>
    );
  }
  if (!session) {
    return <AuthPage onAuthSuccess={nextSession => {
      localStorage.setItem('token', nextSession.token);
      localStorage.removeItem('user');
      setSession(nextSession);
    }} />;
  }

  return <InterviewApp key={session.token} {...session} onSignOut={signOut} />;
}

function InterviewApp({ user, token, onSignOut }) {
  const [currentPage, setPage] = useState(() => pageFromHash(window.location.hash));
  const [latestReportId, setLatestReportId] = useState(null);

  const setCurrentPage = page => {
    const [section] = window.location.hash.split('/');
    if (page !== 'reports' || !isReportSection(section)) {
      const url = page === 'home' ? window.location.pathname + window.location.search : `#${page}`;
      window.history.replaceState(null, '', url);
    }
    window.scrollTo(0, 0);
    setPage(page);
  };

  const renderPage = content => (
    <div className="app-shell">
      <AppNavigation currentPage={currentPage} user={user} onNavigate={setCurrentPage} onSignOut={onSignOut} />
      <VoicePractice active={currentPage === 'voice-practice'} token={token} onSignOut={onSignOut}
        onNavigate={setCurrentPage} onReportSaved={setLatestReportId} />
      {content}
      <Footer currentPage={currentPage} onNavigate={setCurrentPage} />
    </div>
  );

  if (currentPage === 'interview') {
    return renderPage(<MockInterview token={token} onSignOut={onSignOut} />);
  }

  if (currentPage === 'reports') {
    return renderPage(<MyReports token={token} onSignOut={onSignOut} latestReportId={latestReportId} />);
  }

  if (currentPage === 'voice-practice') return renderPage(null);

  if (currentPage === 'camera-practice') {
    return renderPage(<VideoAnalysis token={token} onSignOut={onSignOut} />);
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
