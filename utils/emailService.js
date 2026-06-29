const nodemailer = require("nodemailer");

const isConfigured = () =>
  !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

const createTransporter = () =>
  nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT || "587"),
    secure: process.env.SMTP_PORT === "465",
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

const sendVerificationEmail = async (email, name, token) => {
  if (!isConfigured()) {
    console.warn("[Email] SMTP not configured — skipping verification email for:", email);
    return;
  }

  const verifyUrl = `${process.env.CLIENT_URL}/verify-email?token=${token}`;

  await createTransporter().sendMail({
    from: `"${process.env.SMTP_FROM_NAME || "Shop"}" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`,
    to: email,
    subject: "Verify your email address",
    html: `
      <div style="font-family:sans-serif;max-width:480px;margin:auto;padding:24px">
        <h2 style="margin-bottom:8px">Hi ${name},</h2>
        <p>Thanks for signing up. Please verify your email address to complete registration.</p>
        <a href="${verifyUrl}"
           style="display:inline-block;margin:16px 0;padding:12px 28px;background:#111;color:#fff;text-decoration:none;border-radius:6px;font-weight:600">
          Verify Email
        </a>
        <p style="color:#666;font-size:13px">This link expires in 24 hours.</p>
        <p style="color:#999;font-size:12px">
          If you didn't create an account, you can safely ignore this email.
        </p>
      </div>
    `,
  });
};

const sendPasswordResetEmail = async (email, name, token, resetUrl) => {
  if (!isConfigured()) {
    console.warn("[Email] SMTP not configured — skipping password reset email for:", email);
    return;
  }

  await createTransporter().sendMail({
    from: `"${process.env.SMTP_FROM_NAME || "Shop"}" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`,
    to: email,
    subject: "Reset your password",
    html: `
      <div style="font-family:sans-serif;max-width:480px;margin:auto;padding:24px">
        <h2 style="margin-bottom:8px">Hi ${name},</h2>
        <p>We received a request to reset your password. Click the button below to choose a new one.</p>
        <a href="${resetUrl}"
           style="display:inline-block;margin:16px 0;padding:12px 28px;background:#111;color:#fff;text-decoration:none;border-radius:6px;font-weight:600">
          Reset Password
        </a>
        <p style="color:#666;font-size:13px">This link expires in 1 hour.</p>
        <p style="color:#999;font-size:12px">
          If you didn't request a password reset, you can safely ignore this email.
          Your password will not change.
        </p>
      </div>
    `,
  });
};

module.exports = { sendVerificationEmail, sendPasswordResetEmail };
