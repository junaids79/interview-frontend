import { siteName } from './brand';

export async function downloadReport(report) {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF();
  doc.setProperties({ creator: siteName });
  const pageBottom = doc.internal.pageSize.getHeight() - 20;
  const textWidth = doc.internal.pageSize.getWidth() - 40;
  let y = 20;

  function addText(text, size = 11) {
    doc.setFontSize(size);
    for (const line of doc.splitTextToSize(text, textWidth)) {
      if (y > pageBottom) {
        doc.addPage();
        y = 20;
      }
      doc.text(line, 20, y);
      y += size * 0.47;
    }
    y += 3;
  }

  addText('Interview Practice Report', 20);
  if (report.rubricFeedback?.provider === 'demo') addText('Demo report with sample answers and scores.');
  addText(`Session: ${report.sessionMode.replaceAll('-', ' ')}`);
  if (report.scores?.overall != null) addText(`Overall score: ${report.scores.overall}/10`);
  addText(`Question: ${report.question}`);
  addText(`Answer: ${report.transcript}`);
  if (report.feedback) addText(`Feedback: ${report.feedback}`);
  if (report.rubricFeedback) {
    for (const { label, score, explanation, evidence } of report.rubricFeedback.criteria) {
      addText(`${label} (${score}/4): ${explanation}`);
      if (evidence) addText(`Evidence: ${evidence}`);
    }
    addText(`Next step: ${report.rubricFeedback.nextStep}`);
  }
  if (report.strengths?.length) addText(`Strengths: ${[].concat(report.strengths).join('; ')}`);
  if (report.weaknesses?.length) addText(`Areas to improve: ${[].concat(report.weaknesses).join('; ')}`);
  if (report.detailedAnalysis) addText(`Detailed analysis: ${report.detailedAnalysis}`);
  doc.save('Interview_Practice_Report.pdf');
}
