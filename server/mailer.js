import nodemailer from 'nodemailer';

const RESEND_ENDPOINT = 'https://api.resend.com/emails';

export function isSmtpConfigured() {
  return Boolean(
    process.env.SMTP_USER?.trim() && process.env.SMTP_PASS?.trim(),
  );
}

export function isResendConfigured() {
  return Boolean(
    process.env.RESEND_API_KEY?.trim() &&
      process.env.RESEND_FROM_EMAIL?.trim(),
  );
}

export function isEmailConfigured() {
  return isSmtpConfigured() || isResendConfigured();
}

function buildOtpEmailContent(otpCode) {
  const html = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:480px;margin:0 auto;padding:28px;border:1px solid #e2e8f0;border-radius:18px;background:#ffffff;color:#172033;">
      <div style="text-align:center;margin-bottom:20px;">
        <div style="display:inline-block;padding:4px 12px;border-radius:999px;background:#eaf6ee;color:#087443;font-size:12px;font-weight:700;letter-spacing:0.4px;margin-bottom:8px;">
          All Calculations in One Place
        </div>
        <h2 style="margin:4px 0 0;color:#172033;font-size:22px;font-weight:800;">
          AI Calculator <span style="color:#ff8a24;">Y</span>
        </h2>
      </div>
      <p style="margin:0 0 16px;color:#475569;font-size:14px;line-height:1.6;">
        Use the 6-digit verification code below to verify your <strong>AI Calculator Y</strong> account:
      </p>
      <div style="background:#f5f7fa;border:1px solid #cbd5e1;border-radius:14px;padding:18px;text-align:center;letter-spacing:10px;font-size:30px;font-weight:800;color:#087443;font-family:monospace;">
        ${otpCode}
      </div>
      <p style="margin:18px 0 10px;color:#475569;font-size:13px;">
        This code expires in <strong>5 minutes</strong> and can only be used once.
      </p>
      <div style="background:#fff7ed;border:1px solid #fed7aa;border-radius:10px;padding:10px 12px;color:#c2410c;font-size:12px;line-height:1.5;">
        <strong>Security Warning:</strong> Never share this verification code with anyone.
      </div>
    </div>
  `;
  const text = `AI Calculator Y — Verification Code\n\nYour 6-digit verification code is: ${otpCode}\n\nThis code expires in 5 minutes and can only be used once.\nSecurity Warning: Never share this code with anyone.`;
  return { html, text, subject: 'Your AI Calculator Y Verification Code' };
}

export async function sendOtpEmail(toEmail, otpCode) {
  const { html, text, subject } = buildOtpEmailContent(otpCode);

  // 1. Prefer Gmail / SMTP when configured (delivers to ANY email address without a custom domain!)
  if (isSmtpConfigured()) {
    const host = process.env.SMTP_HOST?.trim() || 'smtp.gmail.com';
    const port = Number(process.env.SMTP_PORT || 465);
    const secure = process.env.SMTP_SECURE ? process.env.SMTP_SECURE === 'true' : port === 465;
    const user = process.env.SMTP_USER.trim();
    const pass = process.env.SMTP_PASS.trim();
    const from = process.env.SMTP_FROM?.trim() || `AI Calculator Y <${user}>`;

    const transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: { user, pass },
    });

    await transporter.sendMail({ from, to: toEmail, subject, text, html });
    return;
  }

  // 2. Otherwise use Resend API
  if (isResendConfigured()) {
    const apiKey = process.env.RESEND_API_KEY.trim();
    const rawFrom = process.env.RESEND_FROM_EMAIL.trim();
    const from = rawFrom.includes('<') ? rawFrom : `AI Calculator Y <${rawFrom}>`;

    const res = await fetch(RESEND_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from, to: [toEmail], subject, html, text }),
    });

    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      const msg = body?.message || `Resend API returned HTTP ${res.status}`;
      const err = new Error(msg);
      err.code = 'RESEND_ERROR';
      throw err;
    }
    return;
  }

  const err = new Error(
    'Email OTP delivery is not configured yet. Add either RESEND_API_KEY + verified RESEND_FROM_EMAIL, or Gmail SMTP_USER + SMTP_PASS to .env and restart the backend.',
  );
  err.code = 'EMAIL_NOT_CONFIGURED';
  throw err;
}
