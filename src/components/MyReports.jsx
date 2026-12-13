import React, { useEffect, useState } from 'react';
import { requestApi } from '../api';
import DownloadReportButton from './DownloadReportButton';
import InterviewHistory from './InterviewHistory';
import InterviewProgress from './InterviewProgress';
import RubricFeedback from './RubricFeedback';
import { practiceModes } from '../practiceQuestions';
import './MyReports.css';

export default function MyReports({ onSignOut, latestReportId, hash, onNavigate, isDemo }) {
  const [section, id] = hash.split('/');
  const view = section === '#interview-history' ? 'history' : section === '#interview-progress' ? 'progress' : 'practice';
  const openHistory = (value = null) => onNavigate(value ? '#interview-history/' + value : '#interview-history');
  const openPracticeReports = () => onNavigate('#reports');
  const openProgress = () => onNavigate('#interview-progress');

  return (
    <main className="my-reports page-width page-content">
      <header className="page-heading">
        <h1>My Reports</h1>
        <p>{isDemo ? 'Open an interview to compare answers, or download a sample PDF from Practice Reports.' :
          'Review saved answers, revisit completed interviews, and track your progress.'}</p>
      </header>
      <nav className="report-views" aria-label="Report views">
        <button type="button" aria-pressed={view === 'practice'} onClick={openPracticeReports}>Practice Reports</button>
        <button type="button" aria-pressed={view === 'history'} onClick={() => openHistory()}>Interview History</button>
        <button type="button" aria-pressed={view === 'progress'} onClick={openProgress}>Progress</button>
      </nav>
      {view === 'history' && <InterviewHistory interviewId={id || null} onSignOut={onSignOut} onOpen={openHistory} />}
      {view === 'progress' && <InterviewProgress onSignOut={onSignOut} onOpen={openHistory} />}
      {view === 'practice' && id && <ReportDetail key={id} id={id} onSignOut={onSignOut} onBack={openPracticeReports} />}
      {view === 'practice' && !id && (
        <ReportList key={latestReportId} onSignOut={onSignOut} onOpen={value => onNavigate('#reports/' + value)} />
      )}
    </main>
  );
}

function ReportList({ onSignOut, onOpen }) {
  const [reports, setReports] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [next, setNext] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ limit: 12, ...(cursor && { cursor }) });
    requestApi('/reports?' + params, { signal: controller.signal })
      .then(data => {
        if (controller.signal.aborted) return;
        setReports(previous => cursor ? [...previous, ...data.items] : data.items);
        setNext(data.nextCursor);
      })
      .catch(error => {
        if (controller.signal.aborted) return;
        if (error.status === 401) onSignOut();
        else setError(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [cursor, onSignOut, retry]);

  return (
    <>
      {reports.length > 0 && (
        <ul className="reports-list">
          {reports.map(report => (
            <li key={report._id} className="report-row">
              <div>
                <h2 id={'report-title-' + report._id}>{report.question}</h2>
                <div className="report-meta">
                  <span>{practiceModes[report.sessionMode]?.label}</span>
                  <time dateTime={report.createdAt}>{new Date(report.createdAt).toLocaleDateString(undefined, { dateStyle: 'medium' })}</time>
                  {report.scores?.overall != null && <span>{report.rubricFeedback?.provider === 'demo' ?
                    'Sample score' : report.rubricFeedback ? 'AI score' : 'Legacy score'} {report.scores.overall}/10</span>}
                </div>
              </div>
              <button type="button" aria-describedby={'report-title-' + report._id} onClick={() => onOpen(report._id)}>Open report</button>
            </li>
          ))}
        </ul>
      )}
      {loading && <p role="status">{cursor ? 'Loading more reports…' : 'Loading reports…'}</p>}
      {!loading && !error && reports.length === 0 && <p className="panel empty-state">Finish a voice practice answer to see your first report here.</p>}
      {error && (
        <div className="history-actions">
          <p role="alert">Could not load reports. Try again.</p>
          <button type="button" onClick={() => { setError(false); setLoading(true); setRetry(value => value + 1); }}>Try again</button>
        </div>
      )}
      {next && !error && (
        <div className="history-actions">
          <button type="button" disabled={loading} onClick={() => { setLoading(true); setCursor(next); }}>Load more reports</button>
        </div>
      )}
    </>
  );
}

function ReportDetail({ id, onSignOut, onBack }) {
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    requestApi('/reports/' + encodeURIComponent(id), { signal: controller.signal })
      .then(data => { if (!controller.signal.aborted) setReport(data); })
      .catch(error => {
        if (controller.signal.aborted) return;
        if (error.status === 401) onSignOut();
        else setError(error.status === 404 ? 'This report is unavailable.' : 'Could not load the report.');
      });
    return () => controller.abort();
  }, [id, onSignOut, retry]);

  return (
    <>
      <div className="history-detail-bar">
        <button type="button" onClick={onBack}>← Practice Reports</button>
      </div>
      {!report && !error && <p role="status">Loading report…</p>}
      {error && (
        <div className="panel">
          <p role="alert">{error}</p>
          <button type="button" onClick={() => { setError(''); setRetry(value => value + 1); }}>Try again</button>
        </div>
      )}
      {report && (
        <article className="panel report-panel">
          <div className="report-meta">
            <span>{practiceModes[report.sessionMode]?.label}</span>
            <time dateTime={report.createdAt}>{new Date(report.createdAt).toLocaleString()}</time>
          </div>
          <h2>{report.question}</h2>
          {report.rubricFeedback ? <RubricFeedback feedback={report.rubricFeedback} /> : (
            <>
              <p>This legacy report has no saved rubric evidence.</p>
              <dl className="report-scores">
                {Object.entries(report.scores ?? {}).map(([label, value]) => value != null && (
                  <div key={label}><dt className="interview-level">{label}</dt><dd>{value}/10</dd></div>
                ))}
              </dl>
            </>
          )}
          <section className="report-section">
            <h3>Your answer</h3>
            <p>{report.transcript}</p>
          </section>
          {[['Feedback', report.feedback], ['Detailed analysis', report.detailedAnalysis]].map(([label, value]) => value && (
            <section className="report-section" key={label}><h3>{label}</h3><p>{value}</p></section>
          ))}
          {!report.rubricFeedback && [['Strengths', report.strengths], ['Areas to improve', report.weaknesses]].map(([label, items]) => items?.length > 0 && (
            <section className="report-section" key={label}>
              <h3>{label}</h3>
              <ul>{items.map((item, index) => <li key={index}>{item}</li>)}</ul>
            </section>
          ))}
          <DownloadReportButton report={report} />
        </article>
      )}
    </>
  );
}
