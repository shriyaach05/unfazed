const PDFDocument = require('pdfkit');

// PDFKit's built-in fonts have no ₹ glyph, so we print "Rs."
const money = (paise) => `Rs. ${(paise / 100).toFixed(2)}`;

function streamInvoice(res, { payment, therapist, client }) {
  const doc = new PDFDocument({ margin: 50 });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `inline; filename="${payment.invoiceNumber}.pdf"`);
  doc.pipe(res);

  doc.fontSize(22).text('TAX INVOICE', { align: 'right' });
  doc.fontSize(10).fillColor('#555')
    .text(`Invoice no: ${payment.invoiceNumber}`, { align: 'right' })
    .text(`Date: ${payment.paidAt.toISOString().slice(0, 10)}`, { align: 'right' });

  doc.moveDown(2).fillColor('#000').fontSize(12).text('From', { underline: true });
  doc.fontSize(11).text(therapist.name).text(`unfazed.in/${therapist.slug}`);
  doc.moveDown().fontSize(12).text('Billed to', { underline: true });
  doc.fontSize(11).text(client.name).text(client.email);

  doc.moveDown(2);
  const y = doc.y;
  doc.fontSize(11).text('Description', 50, y).text('Amount', 400, y, { width: 145, align: 'right' });
  doc.moveTo(50, y + 16).lineTo(545, y + 16).stroke();

  const row = y + 26;
  doc.text(payment.description, 50, row, { width: 340 }).text(money(payment.subtotal), 400, row, { width: 145, align: 'right' });
  doc.text(`GST (${payment.gstPercent}%)`, 50, row + 24).text(money(payment.gstAmount), 400, row + 24, { width: 145, align: 'right' });
  doc.moveTo(50, row + 44).lineTo(545, row + 44).stroke();
  doc.fontSize(12).text('Total paid', 50, row + 54).text(money(payment.amount), 400, row + 54, { width: 145, align: 'right' });

  doc.fontSize(9).fillColor('#555').text(`Payment reference: ${payment.gatewayTransactionId}`, 50, row + 100);
  doc.end();
}

module.exports = { streamInvoice };