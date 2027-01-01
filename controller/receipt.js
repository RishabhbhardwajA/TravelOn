const PDFDocument = require('pdfkit');
const nodemailer = require('nodemailer');
const { iso } = require('./rates');
function receipt(b) {
  const pdf = new PDFDocument({ size: 'A4', margin: 48 });
  const chunks = [];
  const done = new Promise((resolve, reject) => {
    pdf.on('data', (c) => chunks.push(c));
    pdf.on('error', reject);
    pdf.on('end', () => resolve(Buffer.concat(chunks)));
  });
  const money = (n) => 'INR ' + n.toLocaleString('en-IN', { minimumFractionDigits: 2 });
  pdf.rect(0, 0, 600, 842).fill('#faf6ee').fillColor('#592f1c');
  pdf.font('Times-Bold').fontSize(30).text('TravelOn').moveDown();
  pdf.fontSize(22).text('Booking confirmation').moveDown(0.5);
  pdf
    .font('Helvetica')
    .fontSize(11)
    .text('Reference  ' + b._id)
    .moveDown();
  if (b.payment.mock || b.payment.razorpayPaymentId?.startsWith('mock_'))
    pdf.text('TEST RESERVATION   /   No payment collected').moveDown();
  if (process.env.RECEIPT_FONT) pdf.font(process.env.RECEIPT_FONT);
  pdf
    .fontSize(17)
    .text(b.stayTitle || b.listing?.title || 'Accommodation')
    .moveDown();
  pdf
    .fontSize(12)
    .text(iso(b.checkIn) + '   to   ' + iso(b.checkOut) + '     /     ' + b.nights + ' nights')
    .moveDown();
  pdf.text(b.guests.adults + ' adults, ' + b.guests.children + ' children').moveDown();
  if (b.subtotal != null)
    for (const [label, n] of [
      ['Accommodation', b.subtotal],
      ['Cleaning', b.cleaning],
      ['Discount', -b.discount],
      ['Tax', b.tax],
    ])
      pdf.text(label + '     ' + money(n)).moveDown(0.6);
  pdf
    .moveDown()
    .fontSize(18)
    .text('Total     ' + money(b.totalPrice));
  pdf.end();
  return done;
}
async function notify(user, b) {
  if (!process.env.SMTP_URL || !process.env.MAIL_FROM) return false;
  const mail = nodemailer.createTransport(process.env.SMTP_URL);
  await mail.sendMail({
    from: process.env.MAIL_FROM,
    to: { address: user.email },
    subject: (b.payment.mock ? '[Test] ' : '') + 'TravelOn booking ' + b._id,
    text:
      (b.payment.mock ? 'Test only. No money was charged. ' : '') +
      'Your stay is confirmed for ' +
      iso(b.checkIn) +
      ' to ' +
      iso(b.checkOut) +
      '. Find the details in My bookings.',
    attachments: [{ filename: 'TravelOn.pdf', content: await receipt(b) }],
  });
  return true;
}
module.exports = { receipt, notify };
