import React, { useState } from 'react';
import { downloadReport } from '../downloadReport';

export default function DownloadReportButton({ report, label = 'Download PDF' }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);

  async function download() {
    setPending(true);
    setError(false);
    try {
      await downloadReport(report);
    } catch {
      setError(true);
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <button type="button" className="button" disabled={pending} onClick={download}>
        {pending ? 'Preparing PDF…' : label}
      </button>
      {error && <p role="alert">Could not prepare the PDF. Try again.</p>}
    </>
  );
}
