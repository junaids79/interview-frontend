import React, { useEffect, useState } from 'react';
import { requestApi } from '../api';
import { downloadReport } from '../downloadReport';
import './MyReports.css';

const modeLabels = {
  technical: 'Technical',
  behavioral: 'Behavioral',
  'system-design': 'System Design',
};

export default function MyReports({ token, onSignOut, latestReportId }) {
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
    <main className="my-reports">
      {reportId && <button type="button" onClick={() => openReport(null)}>← My Reports</button>}
      <h1>{reportId ? 'Interview Report' : 'My Reports'}</h1>
      {!currentPage && <p role="status">{reportId ? 'Loading report…' : 'Loading reports…'}</p>}
      {currentPage?.error && (
        <div className="report-panel">
          <p role="alert">{currentPage.error}</p>
          <button type="button" onClick={() => { setPage(null); setRetry(count => count + 1); }}>Try again</button>
        </div>
      )}
      {reports?.length === 0 && <p>Finish a practice answer to see your first report here.</p>}
      {reports?.length > 0 && (
        <ul className="reports-list">
          {reports.map(item => (
            <li key={item._id} className="report-panel">
              <div className="report-meta">
                <span>{modeLabels[item.sessionMode]}</span>
                <time dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleString()}</time>
              </div>
              <h2>{item.question}</h2>
              {item.scores?.overall != null && <p>Overall score <strong>{item.scores.overall}/10</strong></p>}
              <button type="button" onClick={() => openReport(item._id)}>Open report</button>
            </li>
          ))}
        </ul>
      )}
      {report && (
        <article className="report-panel">
          <div className="report-meta">
            <span>{modeLabels[report.sessionMode]}</span>
            <time dateTime={report.createdAt}>{new Date(report.createdAt).toLocaleString()}</time>
          </div>
          <h2>{report.question}</h2>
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
    </main>
  );
}
