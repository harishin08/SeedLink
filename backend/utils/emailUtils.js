import nodemailer from 'nodemailer';

/**
 * Checks whether SMTP credentials have been configured in environment variables.
 */
export const isEmailConfigured = () => {
  return Boolean(
    process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS
  );
};

/**
 * Sends a password reset email when SMTP is configured.
 * If SMTP is not configured, skips sending without throwing or exposing tokens.
 */
export const sendPasswordResetEmail = async ({ to, fullName, resetUrl }) => {
  if (!isEmailConfigured()) {
    console.info(
      'SMTP credentials are not configured; skipping password reset email dispatch.'
    );
    return { sent: false };
  }

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  const from = process.env.EMAIL_FROM || process.env.SMTP_USER;

  await transporter.sendMail({
    from,
    to,
    subject: 'SeedLink – Password Reset Request',
    text: `Hello ${fullName},\n\nYou requested a password reset for your SeedLink account.\nReset your password using this link (valid for 15 minutes):\n${resetUrl}\n\nIf you did not request this, please ignore this email.`,
    html: `
      <p>Hello ${fullName},</p>
      <p>You requested a password reset for your <strong>SeedLink</strong> account.</p>
      <p>Click the link below to reset your password (valid for 15 minutes):</p>
      <p><a href="${resetUrl}">${resetUrl}</a></p>
      <p>If you did not request this, you can safely ignore this email.</p>
    `,
  });

  return { sent: true };
};
