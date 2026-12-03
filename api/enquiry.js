// POST /api/enquiry — emails a website enquiry to Ceci using the branded template.
//
// Sending goes through Amazon SES. Set these in Vercel → Project → Settings →
// Environment Variables (Vercel reserves the usual AWS_* names, hence the SES_ prefix):
//   SES_ACCESS_KEY_ID      (required)  access key of an IAM user allowed to ses:SendEmail
//   SES_SECRET_ACCESS_KEY  (required)  its secret key
//   SES_REGION             (required)  region where the sender is verified, e.g. ap-southeast-1
//   ENQUIRY_FROM           (required)  verified sender, e.g. "Ceci Lim Website <enquiries@yourdomain.com>"
//   ENQUIRY_TO             (optional)  comma-separated recipients; defaults to Ceci's two addresses
//
// Until all four required values are set this answers 503 and the page falls back to FormSubmit.

import { SESv2Client, SendEmailCommand } from '@aws-sdk/client-sesv2';
import { buildEnquiryEmail } from '../lib/enquiry-email.js';

const DEFAULT_TO = 'cecilim@homeklcc.com,cecilim.cl7@gmail.com';
const LIMITS = { name: 160, email: 160, phone: 40, interest: 80, message: 4000 };
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function clean(value, max) {
  return String(value ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, max);
}
// Header fields (subject, reply-to) must never contain line breaks.
function oneLine(value) {
  return value.replace(/[\r\n]+/g, ' ');
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ success: false, error: 'method_not_allowed' });
  }

  // Only accept posts made by the site's own pages.
  const origin = req.headers.origin;
  if (origin) {
    let originHost = '';
    try { originHost = new URL(origin).host; } catch { /* malformed */ }
    if (originHost !== req.headers.host) {
      return res.status(403).json({ success: false, error: 'forbidden' });
    }
  }

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = null; }
  }
  if (!body || typeof body !== 'object') {
    return res.status(400).json({ success: false, error: 'invalid_body' });
  }

  // Hidden field real visitors never fill in: pretend success so bots learn nothing.
  if (clean(body._honey, 200)) return res.status(200).json({ success: true });

  const data = {
    name: oneLine(clean(body.name, LIMITS.name)),
    email: oneLine(clean(body.email, LIMITS.email)),
    phone: oneLine(clean(body.phone, LIMITS.phone)),
    interest: oneLine(clean(body.interest, LIMITS.interest)),
    message: clean(body.message, LIMITS.message),
  };
  if (!data.name || !EMAIL_RE.test(data.email) || !data.message) {
    return res.status(400).json({ success: false, error: 'invalid_fields' });
  }

  const { SES_ACCESS_KEY_ID, SES_SECRET_ACCESS_KEY, SES_REGION, ENQUIRY_FROM } = process.env;
  if (!SES_ACCESS_KEY_ID || !SES_SECRET_ACCESS_KEY || !SES_REGION || !ENQUIRY_FROM) {
    return res.status(503).json({ success: false, error: 'not_configured' });
  }

  const to = (process.env.ENQUIRY_TO || DEFAULT_TO).split(',').map((s) => s.trim()).filter(Boolean);
  const mail = buildEnquiryEmail(data);
  const ses = new SESv2Client({
    region: SES_REGION,
    credentials: { accessKeyId: SES_ACCESS_KEY_ID, secretAccessKey: SES_SECRET_ACCESS_KEY },
    maxAttempts: 2,
  });

  try {
    await ses.send(new SendEmailCommand({
      FromEmailAddress: ENQUIRY_FROM,
      Destination: { ToAddresses: to },
      ReplyToAddresses: [data.email],
      Content: {
        Simple: {
          Subject: { Data: mail.subject, Charset: 'UTF-8' },
          Body: {
            Html: { Data: mail.html, Charset: 'UTF-8' },
            Text: { Data: mail.text, Charset: 'UTF-8' },
          },
        },
      },
    }), { abortSignal: AbortSignal.timeout(15000) });
    return res.status(200).json({ success: true });
  } catch (err) {
    console.error('enquiry: SES did not accept the message:', err?.name, err?.message);
    return res.status(502).json({ success: false, error: 'send_failed' });
  }
}
