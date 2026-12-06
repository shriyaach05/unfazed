const nodemailer = require('nodemailer');

const smtpConfigured = !!process.env.SMTP_HOST;

// No SMTP settings = "log mode": Nodemailer builds the email but nothing is sent
const transporter = smtpConfigured
  ? nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    })
  : nodemailer.createTransport({ jsonTransport: true });

exports.send = async ({ to, subject, body }) => {
  const cleanSubject = String(subject).replace(/[\r\n]+/g, ' '); // blocks header injection from user-supplied names
  await transporter.sendMail({
    from: process.env.EMAIL_FROM || 'Unfazed <no-reply@unfazed.local>',
    to,
    subject: cleanSubject,
    text: body,
  });
  if (!smtpConfigured) {
    console.log(`[email: log mode] to=${to} | ${cleanSubject}`);
    return { status: 'logged' };
  }
  return { status: 'sent' };
};