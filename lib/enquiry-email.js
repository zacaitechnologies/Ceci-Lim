// Branded enquiry email (HTML + plain text). Table layout and inline styles only, because
// email apps ignore stylesheets, web fonts and SVG. The CL monogram is drawn with text so
// it shows even when the reader's email app blocks images.

const INK = '#0c1720';
const GOLD = '#c8982a';
const GOLD_DEEP = '#a87620';
const CREAM = '#f6f2ea';
const LINE = '#e6dfd1';
const SOFT = '#6b7178';
const SERIF = "'Cormorant Garamond', Georgia, 'Times New Roman', serif";
const SANS = "'Jost', 'Helvetica Neue', Helvetica, Arial, sans-serif";

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function row(label, valueHtml) {
  return `<tr>
  <td style="padding:14px 0;border-bottom:1px solid ${LINE};font-family:${SANS};font-size:11px;letter-spacing:2px;text-transform:uppercase;color:${GOLD_DEEP};width:120px;vertical-align:top;">${label}</td>
  <td style="padding:14px 0;border-bottom:1px solid ${LINE};font-family:${SANS};font-size:15px;line-height:1.5;color:${INK};vertical-align:top;">${valueHtml}</td>
</tr>`;
}

export function buildEnquiryEmail({ name, email, phone, interest, message, receivedAt }) {
  const e = escapeHtml;
  const when = receivedAt || new Date().toLocaleString('en-MY', {
    timeZone: 'Asia/Kuala_Lumpur', dateStyle: 'medium', timeStyle: 'short',
  });
  const firstName = String(name).trim().split(/\s+/)[0] || 'them';
  const telHref = String(phone || '').replace(/[^\d+]/g, '');
  const waHref = telHref.replace(/^\+/, '');
  const messageHtml = e(message).replace(/\r?\n/g, '<br>');

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light only">
<title>New enquiry from ${e(name)}</title>
</head>
<body style="margin:0;padding:0;background:${CREAM};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${e(interest || 'General enquiry')} — ${e(String(message).slice(0, 110))}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${CREAM};">
<tr><td align="center" style="padding:32px 14px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background:#ffffff;border:1px solid ${LINE};">

  <!-- Header: monogram + name -->
  <tr><td align="center" style="background:${INK};padding:38px 24px 30px;">
    <div style="font-family:${SERIF};font-size:46px;line-height:1;color:${GOLD};letter-spacing:-4px;font-weight:300;">C<span style="position:relative;top:12px;">L</span></div>
    <div style="font-family:${SERIF};font-size:22px;letter-spacing:7px;color:#ffffff;padding-top:22px;">CECI LIM</div>
    <div style="font-family:${SANS};font-size:10px;letter-spacing:4px;color:${GOLD};padding-top:8px;">GROUP LEADER &nbsp;·&nbsp; PROPNEX REALTY KLCC</div>
  </td></tr>
  <tr><td style="height:3px;line-height:3px;font-size:0;background:${GOLD};">&nbsp;</td></tr>

  <!-- Title -->
  <tr><td style="padding:36px 40px 8px;">
    <div style="font-family:${SANS};font-size:11px;letter-spacing:4px;text-transform:uppercase;color:${GOLD_DEEP};">Website Enquiry</div>
    <div style="font-family:${SERIF};font-size:30px;line-height:1.2;color:${INK};padding-top:10px;">A new message from <em style="color:${GOLD_DEEP};">${e(name)}</em></div>
    <div style="font-family:${SANS};font-size:13px;color:${SOFT};padding-top:8px;">Received ${e(when)} (Kuala Lumpur)</div>
  </td></tr>

  <!-- Details -->
  <tr><td style="padding:18px 40px 4px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
      ${row('Name', e(name))}
      ${row('Email', `<a href="mailto:${e(email)}" style="color:${INK};text-decoration:underline;">${e(email)}</a>`)}
      ${phone ? row('Phone', `<a href="tel:${e(telHref)}" style="color:${INK};text-decoration:underline;">${e(phone)}</a>`) : ''}
      ${row('Interest', e(interest || 'Not specified'))}
    </table>
  </td></tr>

  <!-- Message -->
  <tr><td style="padding:24px 40px 8px;">
    <div style="font-family:${SANS};font-size:11px;letter-spacing:2px;text-transform:uppercase;color:${GOLD_DEEP};padding-bottom:10px;">Message</div>
    <div style="background:${CREAM};border-left:3px solid ${GOLD};padding:18px 22px;font-family:${SANS};font-size:15px;line-height:1.7;color:${INK};">${messageHtml}</div>
  </td></tr>

  <!-- Actions -->
  <tr><td style="padding:24px 40px 40px;">
    <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
      <td style="background:${INK};"><a href="mailto:${e(email)}?subject=${encodeURIComponent('Re: Your enquiry to Ceci Lim')}" style="display:inline-block;padding:14px 26px;font-family:${SANS};font-size:12px;letter-spacing:3px;text-transform:uppercase;color:#ffffff;text-decoration:none;">Reply to ${e(firstName)}</a></td>
      ${waHref.length >= 8 ? `<td style="width:12px;">&nbsp;</td>
      <td style="border:1px solid ${GOLD};"><a href="https://wa.me/${e(waHref)}" style="display:inline-block;padding:13px 24px;font-family:${SANS};font-size:12px;letter-spacing:3px;text-transform:uppercase;color:${GOLD_DEEP};text-decoration:none;">WhatsApp</a></td>` : ''}
    </tr></table>
  </td></tr>

  <!-- Footer -->
  <tr><td align="center" style="background:${INK};padding:30px 28px 32px;">
    <div style="font-family:${SERIF};font-size:17px;letter-spacing:5px;color:#ffffff;">CECI LIM</div>
    <div style="font-family:${SANS};font-size:12px;line-height:1.9;color:#b9bec4;padding-top:12px;">
      <a href="tel:+60123023448" style="color:#b9bec4;text-decoration:none;">+6012-302 3448</a> &nbsp;·&nbsp;
      <a href="mailto:cecilim@homeklcc.com" style="color:#b9bec4;text-decoration:none;">cecilim@homeklcc.com</a><br>
      Kuala Lumpur, Malaysia
    </div>
    <div style="height:1px;line-height:1px;font-size:0;background:#26333f;margin:18px 0;">&nbsp;</div>
    <div style="font-family:${SANS};font-size:10px;line-height:1.8;letter-spacing:.5px;color:#7d858d;">
      REN 12935 · PropNex Realty Sdn. Bhd. E (1) 1800/1<br>
      Home KLCC Property Consultant Sdn. Bhd. 202001039349 (1395670-W)<br>
      Sent automatically from the enquiry form on Ceci Lim's website.
    </div>
  </td></tr>

</table>
</td></tr>
</table>
</body>
</html>`;

  const text = [
    `New website enquiry from ${name}`,
    `Received ${when} (Kuala Lumpur)`,
    '',
    `Name:     ${name}`,
    `Email:    ${email}`,
    phone ? `Phone:    ${phone}` : null,
    `Interest: ${interest || 'Not specified'}`,
    '',
    'Message:',
    message,
    '',
    '--',
    'Ceci Lim · Group Leader · PropNex Realty KLCC',
    'REN 12935 · PropNex Realty Sdn. Bhd. E (1) 1800/1',
  ].filter((l) => l !== null).join('\n');

  return { subject: `Website enquiry from ${name}`, html, text };
}
