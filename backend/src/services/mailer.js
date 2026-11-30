/**
 * Envío de correos. SMTP desde variables de entorno (SMTP_HOST, SMTP_PORT,
 * SMTP_SECURE, SMTP_USER, SMTP_PASS, MAIL_FROM).
 * Sin SMTP_HOST (o en pruebas) los correos se guardan en memoria y se
 * imprimen en consola: útil en desarrollo.
 */
const nodemailer = require('nodemailer');
const env = require('../config/env');

const outbox = []; // solo dev/test

const transporter = env.SMTP_HOST && env.NODE_ENV !== 'test'
  ? nodemailer.createTransport({
    host: env.SMTP_HOST, port: env.SMTP_PORT, secure: env.SMTP_SECURE,
    auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
  })
  : nodemailer.createTransport({ jsonTransport: true });

const T = {
  es: {
    verify_email: { subject: 'Verifica tu correo · {dojo}', title: 'Confirma tu correo', body: 'Hola {name}, confirma tu correo para activar tu cuenta en {dojo}.', button: 'Verificar correo', note: 'El enlace vence en 24 horas.' },
    password_reset: { subject: 'Restablece tu contraseña · {dojo}', title: 'Restablecer contraseña', body: 'Hola {name}, recibimos una solicitud para cambiar tu contraseña.', button: 'Crear nueva contraseña', note: 'El enlace vence en 1 hora. Si no fuiste tú, ignora este correo.' },
    account_access: { subject: 'Tu acceso a {dojo}', title: 'Bienvenido a {dojo}', body: 'Hola {name}, ya tienes cuenta en {dojo}. Crea tu contraseña para entrar a la app y ver tus clases, pagos y grados.', button: 'Crear mi contraseña', note: 'El enlace vence en 7 días.' },
    password_changed: { subject: 'Tu contraseña cambió · {dojo}', title: 'Contraseña actualizada', body: 'Hola {name}, tu contraseña se cambió correctamente. Si no fuiste tú, contacta a tu dojo de inmediato.', button: 'Iniciar sesión', note: '' },
    notification: { subject: '{title} · {dojo}', title: '{title}', body: '{body}', button: 'Abrir BudoDesk', note: '' },
    support_new: { subject: '[Soporte #{num}] {subject}', title: 'Nuevo caso de soporte #{num}', body: '{name} de {dojo_name} abrió un caso: «{subject}». {body}', button: 'Abrir el caso', note: '' },
    support_reply_dojo: { subject: 'Re: [Soporte #{num}] {subject}', title: 'Respuesta en el caso #{num}', body: '{name} de {dojo_name} respondió: {body}', button: 'Abrir el caso', note: '' },
    support_reply: { subject: 'Re: [Soporte #{num}] {subject}', title: 'Te respondimos en tu caso #{num}', body: 'Hola {name}, el equipo de BudoDesk respondió a tu caso «{subject}»: {body}', button: 'Ver y responder', note: 'Responde desde la app para que tu mensaje quede en el caso.' },
    support_resolved: { subject: '[Soporte #{num}] Caso resuelto: {subject}', title: 'Caso #{num} resuelto', body: 'Hola {name}, marcamos como resuelto tu caso «{subject}». {body}', button: 'Ver el caso', note: 'Si algo sigue sin funcionar, responde en el caso y lo reabrimos.' },
    platform_alert: { subject: '[BudoDesk] {title}', title: '{title}', body: '{detail}', button: 'Abrir el panel', note: 'Alerta del monitoreo de BudoDesk. Los correos que la reciben se configuran en Plataforma → Monitoreo.' },
    signup_received: { subject: 'Recibimos tu solicitud · BudoDesk', title: 'Gracias por registrar {dojo_name}', body: 'Hola {name}, recibimos tu solicitud para usar BudoDesk en {dojo_name}. La revisaremos y te escribiremos a este correo en cuanto tu dojo esté listo.', button: '', note: '' },
    signup_new: { subject: 'Nueva solicitud de dojo: {dojo_name}', title: 'Nueva solicitud de registro', body: '{name} ({email}) quiere registrar {dojo_name} con la dirección «{slug}».', button: 'Revisar solicitudes', note: '' },
    signup_approved_new: { subject: '{dojo_name} ya está en BudoDesk', title: '¡Tu dojo está listo!', body: 'Hola {name}, aprobamos {dojo_name}. Tienes {days} días de prueba gratis, hasta el {ends}. Crea tu contraseña para entrar. La dirección de tu dojo es {address}', button: 'Crear mi contraseña', note: 'El enlace vence en 7 días. Si vence, usa «¿Olvidaste tu contraseña?» en la pantalla de entrada.' },
    signup_approved: { subject: '{dojo_name} ya está en BudoDesk', title: '¡Tu dojo está listo!', body: 'Hola {name}, aprobamos {dojo_name}. Tienes {days} días de prueba gratis, hasta el {ends}. Entra con tu cuenta de BudoDesk de siempre. La dirección de tu dojo es {address}', button: 'Entrar a mi dojo', note: '' },
    signup_rejected: { subject: 'Tu solicitud en BudoDesk', title: 'Sobre tu solicitud', body: 'Hola {name}, por ahora no podemos activar {dojo_name} en BudoDesk. Gracias por tu interés.', button: '', note: '' },
    signup_rejected_reason: { subject: 'Tu solicitud en BudoDesk', title: 'Sobre tu solicitud', body: 'Hola {name}, por ahora no podemos activar {dojo_name} en BudoDesk. Motivo: {reason}', button: '', note: '' },
    trial_ending: { subject: 'Tu prueba termina pronto · {dojo}', title: 'Te quedan {days} días de prueba', body: 'Hola {name}, la prueba gratis de BudoDesk para {dojo} termina el {ends}. Para contratar un plan escríbenos a {contact}. Si la prueba termina, tu información se conserva, pero el dojo queda en solo lectura hasta activarlo.', button: 'Abrir BudoDesk', note: '' },
    trial_last_day: { subject: 'Hoy termina tu prueba · {dojo}', title: 'Hoy es el último día de tu prueba', body: 'Hola {name}, la prueba gratis de BudoDesk para {dojo} termina hoy. Para seguir sin interrupción escríbenos a {contact}. Tu información se conserva, pero a partir de mañana el dojo queda en solo lectura hasta activarlo.', button: 'Abrir BudoDesk', note: '' },
    trial_expired: { subject: 'Terminó tu prueba · {dojo}', title: 'Terminó tu prueba gratis', body: 'Hola {name}, la prueba de BudoDesk para {dojo} terminó. Tu información está a salvo y puedes consultarla, pero no hacer cambios hasta contratar un plan. Escríbenos a {contact} para activarlo.', button: 'Abrir BudoDesk', note: '' },
    footer: 'Correo automático de BudoDesk. No respondas a este mensaje.',
  },
  en: {
    verify_email: { subject: 'Verify your email · {dojo}', title: 'Confirm your email', body: 'Hi {name}, please confirm your email to activate your account at {dojo}.', button: 'Verify email', note: 'This link expires in 24 hours.' },
    password_reset: { subject: 'Reset your password · {dojo}', title: 'Reset password', body: 'Hi {name}, we received a request to change your password.', button: 'Choose a new password', note: "This link expires in 1 hour. If it wasn't you, ignore this email." },
    account_access: { subject: 'Your access to {dojo}', title: 'Welcome to {dojo}', body: 'Hi {name}, you now have an account at {dojo}. Create your password to see your classes, payments and ranks.', button: 'Create my password', note: 'This link expires in 7 days.' },
    password_changed: { subject: 'Your password changed · {dojo}', title: 'Password updated', body: "Hi {name}, your password was changed. If it wasn't you, contact your dojo right away.", button: 'Sign in', note: '' },
    notification: { subject: '{title} · {dojo}', title: '{title}', body: '{body}', button: 'Open BudoDesk', note: '' },
    support_new: { subject: '[Support #{num}] {subject}', title: 'New support case #{num}', body: '{name} from {dojo_name} opened a case: «{subject}». {body}', button: 'Open the case', note: '' },
    support_reply_dojo: { subject: 'Re: [Support #{num}] {subject}', title: 'Reply on case #{num}', body: '{name} from {dojo_name} replied: {body}', button: 'Open the case', note: '' },
    support_reply: { subject: 'Re: [Support #{num}] {subject}', title: 'We replied to your case #{num}', body: 'Hi {name}, the BudoDesk team replied to your case «{subject}»: {body}', button: 'View and reply', note: 'Reply from the app so your message stays in the case.' },
    support_resolved: { subject: '[Support #{num}] Case resolved: {subject}', title: 'Case #{num} resolved', body: 'Hi {name}, we marked your case «{subject}» as resolved. {body}', button: 'View the case', note: 'If something still does not work, reply in the case and we will reopen it.' },
    platform_alert: { subject: '[BudoDesk] {title}', title: '{title}', body: '{detail}', button: 'Open the panel', note: 'BudoDesk monitoring alert. Recipients are set in Platform → Monitoring.' },
    signup_received: { subject: 'We received your request · BudoDesk', title: 'Thanks for registering {dojo_name}', body: "Hi {name}, we received your request to use BudoDesk at {dojo_name}. We'll review it and email you as soon as your dojo is ready.", button: '', note: '' },
    signup_new: { subject: 'New dojo request: {dojo_name}', title: 'New sign-up request', body: '{name} ({email}) wants to register {dojo_name} at «{slug}».', button: 'Review requests', note: '' },
    signup_approved_new: { subject: '{dojo_name} is now on BudoDesk', title: 'Your dojo is ready!', body: 'Hi {name}, we approved {dojo_name}. You have a {days}-day free trial, until {ends}. Create your password to sign in. Your dojo address is {address}', button: 'Create my password', note: 'This link expires in 7 days. If it does, use "Forgot your password?" on the sign-in screen.' },
    signup_approved: { subject: '{dojo_name} is now on BudoDesk', title: 'Your dojo is ready!', body: 'Hi {name}, we approved {dojo_name}. You have a {days}-day free trial, until {ends}. Sign in with your usual BudoDesk account. Your dojo address is {address}', button: 'Go to my dojo', note: '' },
    signup_rejected: { subject: 'Your BudoDesk request', title: 'About your request', body: "Hi {name}, we can't activate {dojo_name} on BudoDesk right now. Thanks for your interest.", button: '', note: '' },
    signup_rejected_reason: { subject: 'Your BudoDesk request', title: 'About your request', body: "Hi {name}, we can't activate {dojo_name} on BudoDesk right now. Reason: {reason}", button: '', note: '' },
    trial_ending: { subject: 'Your trial ends soon · {dojo}', title: '{days} days left in your trial', body: 'Hi {name}, the BudoDesk free trial for {dojo} ends on {ends}. To choose a plan, write to {contact}. When the trial ends your data is kept, but the dojo becomes read-only until it is activated.', button: 'Open BudoDesk', note: '' },
    trial_last_day: { subject: 'Your trial ends today · {dojo}', title: 'Today is the last day of your trial', body: 'Hi {name}, the BudoDesk free trial for {dojo} ends today. To keep going without interruption, write to {contact}. Your data is kept, but from tomorrow the dojo is read-only until it is activated.', button: 'Open BudoDesk', note: '' },
    trial_expired: { subject: 'Your trial ended · {dojo}', title: 'Your free trial ended', body: 'Hi {name}, the BudoDesk trial for {dojo} has ended. Your data is safe and you can still view it, but not change it until you choose a plan. Write to {contact} to activate it.', button: 'Open BudoDesk', note: '' },
    footer: 'Automated email from BudoDesk. Please do not reply.',
  },
};

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fill = (s, vars) => s.replace(/\{(\w+)\}/g, (_, k) => esc(vars[k] ?? ''));

function render(template, lang, vars) {
  const L = T[lang] || T.es;
  const t = L[template];
  const color = /^#[0-9a-f]{6}$/i.test(vars.color || '') ? vars.color : '#B91C1C';
  const html = `<!doctype html><html><body style="margin:0;background:#f4f4f5;font-family:Arial,Helvetica,sans-serif">
  <table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px">
  <table width="560" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:12px;overflow:hidden">
    <tr><td style="background:${color};color:#fff;padding:20px 28px;font-size:18px;font-weight:bold">${esc(vars.dojo)}</td></tr>
    <tr><td style="padding:28px">
      <h1 style="margin:0 0 12px;font-size:22px;color:#111">${fill(t.title, vars)}</h1>
      <p style="font-size:15px;line-height:1.5;color:#333">${fill(t.body, vars)}</p>
      ${vars.url ? `<p style="margin:24px 0"><a href="${esc(vars.url)}" style="background:${color};color:#fff;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:bold;display:inline-block">${fill(t.button, vars)}</a></p>
      <p style="font-size:12px;color:#666;word-break:break-all">${esc(vars.url)}</p>` : ''}
      ${t.note ? `<p style="font-size:13px;color:#666">${fill(t.note, vars)}</p>` : ''}
    </td></tr>
    <tr><td style="padding:16px 28px;background:#fafafa;font-size:12px;color:#888">${L.footer}</td></tr>
  </table></td></tr></table></body></html>`;
  return { subject: fill(t.subject, vars).replace(/&amp;/g, '&'), html };
}

/**
 * sendMail('password_reset', { to, lang, vars: { name, dojo, url, color } })
 * Nunca lanza: un fallo de correo no debe tumbar la operación principal.
 */
// Monitoreo: se le avisa cuando un envío falla, y una vez cuando vuelve a funcionar
let failureHook = null;
let failing = false;
function setFailureHook(fn) { failureHook = fn; }
/** Solo pruebas: simula que el SMTP falla */
let forceError = null;
function _setForceError(msg) { forceError = msg; }

async function sendMail(template, { to, lang = 'es', vars }) {
  if (!to) return { skipped: true };
  try {
    const { subject, html } = render(template, lang, vars);
    if (forceError) throw new Error(forceError);
    const info = await transporter.sendMail({ from: env.MAIL_FROM, to, subject, html });
    if (!env.SMTP_HOST || env.NODE_ENV === 'test') {
      outbox.push({ template, to, subject, vars });
      if (env.NODE_ENV === 'development') console.log(`[mail:${template}] → ${to} ${vars.url || ''}`);
    }
    if (failing && template !== 'platform_alert') {
      failing = false;
      try { failureHook?.({ template, to, ok: true }); } catch { /* sin efecto */ }
    }
    return { sent: true, id: info.messageId };
  } catch (err) {
    console.error(`[mail:${template}] error enviando a ${to}:`, err.message);
    if (template !== 'platform_alert') failing = true;
    try { failureHook?.({ template, to, error: err.message, ok: false }); } catch { /* sin efecto */ }
    return { sent: false, error: err.message };
  }
}

module.exports = { sendMail, outbox, setFailureHook, _setForceError };
