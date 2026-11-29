import jsPDF from 'jspdf';

export function downloadReport(report) {
  const doc = new jsPDF();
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
  addText(`Session: ${report.sessionMode.replaceAll('-', ' ')}`);
  if (report.scores?.overall != null) addText(`Overall score: ${report.scores.overall}/10`);
  addText(`Question: ${report.question}`);
  addText(`Answer: ${report.transcript}`);
  if (report.feedback) addText(`Feedback: ${report.feedback}`);
  if (report.strengths) addText(`Strengths: ${report.strengths}`);
  if (report.weaknesses) addText(`Areas to improve: ${report.weaknesses}`);
  if (report.detailedAnalysis) addText(`Detailed analysis: ${report.detailedAnalysis}`);
  doc.save('Interview_Practice_Report.pdf');
}
