// Letters go out from the site's own Gmail. The address and its app password live only in the server's environment.
import nodemailer from 'nodemailer';

const NAME = 'Sabaq-time';
/** What the teacher reads when their address itself is refused. */
export const BAD_ADDRESS = 'Бұл поштаға хат жетпейді. Email-ді қатесіз жазғаныңызды тексеріңіз.';
export const mailReady = env => Boolean(env.sendMail || (env.GMAIL_USER && env.GMAIL_APP_PASSWORD));
/** Returns an empty string when the letter has gone, or words about what went wrong. */
export async function send(env, to, subject, text) {
  try {
    if (env.sendMail) { await env.sendMail({ to, subject, text }); return '' }
    const user = env.GMAIL_USER.trim();
    // Google shows the app password in groups of four letters; the gaps are not a part of it.
    const box = nodemailer.createTransport({ host: 'smtp.gmail.com', port: 465, secure: true, auth: { user, pass: env.GMAIL_APP_PASSWORD.replace(/\s/g, '') }, connectionTimeout: 10_000, greetingTimeout: 10_000, socketTimeout: 15_000 });
    await box.sendMail({ from: { name: NAME, address: user }, to: { name: '', address: to }, subject, text });
    return '';
  } catch (e) {
    console.warn('Mail failed', e?.code || e?.name);
    if (e?.code === 'EENVELOPE') return BAD_ADDRESS;
    return e?.code === 'EAUTH' ? 'Gmail кілті қате: GMAIL_USER мен GMAIL_APP_PASSWORD мәндерін тексеріңіз.' : 'Хат жіберілмеді. Біраздан кейін қайталаңыз.';
  }
}
