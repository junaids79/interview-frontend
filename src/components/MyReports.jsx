import React, { useEffect, useState } from 'react';
import { requestApi } from '../api';
import { downloadReport } from '../downloadReport';
import InterviewHistory from './InterviewHistory';
import InterviewProgress from './InterviewProgress';
import './MyReports.css';

const modeLabels = {
  technical: 'Technical',
  behavioral: 'Behavioral',
  'system-design': 'System Design',
};

export default function MyReports({ token, onSignOut, latestReportId }) {
  const [view, setView] = useState(() => {
    const [section, id] = window.location.hash.split('/');
    if (section === '#interview-history') return { type: 'history', id: id || null };
    return { type: section === '#interview-progress' ? 'progress' : 'practice' };
  });

  const openHistory = (id = null) => {
    window.history.replaceState(null, '', id ? `#interview-history/${id}` : '#interview-history');
    setView({ type: 'history', id });
  };
  const openPracticeReports = () => {
    if (view.type === 'practice') return;
    window.history.replaceState(null, '', '#reports');
    setView({ type: 'practice' });
  };
  const openProgress = () => {
    window.history.replaceState(null, '', '#interview-progress');
    setView({ type: 'progress' });
  };

  return (
    <main className="my-reports page-width page-content">
      <header className="page-heading">
        <h1>My Reports</h1>
        <p>Review saved answers, revisit completed interviews, and track your progress.</p>
      </header>
      <nav className="report-views" aria-label="Report views">
        <button type="button" aria-pressed={view.type === 'practice'} onClick={openPracticeReports}>Practice Reports</button>
        <button type="button" aria-pressed={view.type === 'history'} onClick={() => openHistory()}>Interview History</button>
        <button type="button" aria-pressed={view.type === 'progress'} onClick={openProgress}>Progress</button>
      </nav>
      {view.type === 'history' && <InterviewHistory interviewId={view.id} token={token} onSignOut={onSignOut} onOpen={openHistory} />}
      {view.type === 'progress' && <InterviewProgress token={token} onSignOut={onSignOut} onOpen={openHistory} />}
      {view.type === 'practice' && <PracticeReports token={token} onSignOut={onSignOut} latestReportId={latestReportId} />}
    </main>
  );
}

function PracticeReports({ token, onSignOut, latestReportId }) {
  const [reportId, setReportId] = useState(null);
  const [page, setPage] = useState(null);
  const [retry, setRetry] = useState(0);
  const version = reportId ? reportId : latestReportId;

  useEffect(() => {
    const controller = new AbortController();
    const path = reportId ? `/reports/${encodeURIComponent(reportId)}` : '/reports';

    requestApi(path, { token, signal: controller.signal })
      .then(data => {
        if (!controller.signal.aborted) setPage({ version, data });
      })
      .catch(error => {
        if (controller.signal.aborted) return;
        if (error.status === 401) {
          onSignOut();
          return;
        }
        setPage({
          version,
          error: error.status === 404 ? 'This report is unavailable.' : 'Could not load reports. Please try again.',
        });
      });

    return () => controller.abort();
  }, [reportId, version, retry, token, onSignOut]);

  const openReport = id => {
    setPage(null);
    setReportId(id);
  };

  const currentPage = page?.version === version ? page : null;
  const report = reportId ? currentPage?.data : null;
  const reports = reportId ? null : currentPage?.data;

  return (
    <>
      {reportId && (
        <>
          <button type="button" onClick={() => openReport(null)}>← Practice Reports</button>
          <h2>Interview Report</h2>
        </>
      )}
      {!currentPage && <p role="status">{reportId ? 'Loading report…' : 'Loading reports…'}</p>}
      {currentPage?.error && (
        <div className="panel report-panel">
          <p role="alert">{currentPage.error}</p>
          <button type="button" onClick={() => { setPage(null); setRetry(count => count + 1); }}>Try again</button>
        </div>
      )}
      {reports?.length === 0 && <p className="panel empty-state">Finish a voice practice answer to see your first report here.</p>}
      {reports?.length > 0 && (
        <ul className="reports-list">
          {reports.map(item => (
            <li key={item._id} className="report-row">
              <div>
                <h2 id={`report-title-${item._id}`}>{item.question}</h2>
                <div className="report-meta">
                  <span>{modeLabels[item.sessionMode]}</span>
                  <time dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleDateString(undefined, { dateStyle: 'medium' })}</time>
                  {item.scores?.overall != null && <span>Score {item.scores.overall}/10</span>}
                </div>
              </div>
              <button type="button" aria-describedby={`report-title-${item._id}`} onClick={() => openReport(item._id)}>Open report</button>
            </li>
          ))}
        </ul>
      )}
      {report && (
        <article className="panel report-panel">
          <div className="report-meta">
            <span>{modeLabels[report.sessionMode]}</span>
            <time dateTime={report.createdAt}>{new Date(report.createdAt).toLocaleString()}</time>
          </div>
          <h3>{report.question}</h3>
          <dl className="report-scores">
            {[
              ['Overall', report.scores?.overall],
              ['Confidence', report.scores?.confidence],
              ['Clarity', report.scores?.clarity],
              ['Technical', report.scores?.technical],
            ].filter(([, score]) => score != null).map(([label, score]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{score}/10</dd>
              </div>
            ))}
          </dl>
          {[
            ['Your answer', report.transcript],
            ['Feedback', report.feedback],
            ['Strengths', report.strengths],
            ['Areas to improve', report.weaknesses],
            ['Detailed analysis', report.detailedAnalysis],
          ].filter(([, text]) => text).map(([label, text]) => (
            <section className="report-section" key={label}>
              <h3>{label}</h3>
              <p>{text}</p>
            </section>
          ))}
          <button type="button" onClick={() => downloadReport(report)}>Download PDF</button>
        </article>
      )}
    </>
  );
}
