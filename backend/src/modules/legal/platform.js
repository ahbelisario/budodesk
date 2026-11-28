/**
 * Documentos legales de BudoDesk (la plataforma): aviso de privacidad, términos del servicio
 * y acuerdo de tratamiento de datos (DPA). Los acepta el dueño de un dojo al registrarlo.
 *
 * Son un punto de partida redactado con la estructura que piden la LFPDPPP (México, 2025),
 * el RGPD (UE) y las leyes estatales de EE. UU. + COPPA. NO son asesoría legal: deben
 * revisarse con un abogado antes de usarse en producción.
 *
 * Para publicar un cambio importante sube PLATFORM_LEGAL_VERSION: a los dueños se les
 * pedirá aceptarlo otra vez al entrar. Cambios de redacción menores no necesitan subirla.
 */
const env = require('../../config/env');

const PLATFORM_LEGAL_VERSION = '1.0';
const PLATFORM_LEGAL_DATE = '2026-11-28';

const fill = (txt, vars) => txt.replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k] ?? `{{${k}}}`);
const missing = (label) => `[[COMPLETAR: ${label}]]`;

function companyVars(lang) {
  const en = lang === 'en';
  return {
    empresa: env.LEGAL_NAME || missing(en ? 'legal name' : 'razón social'),
    domicilio: env.LEGAL_ADDRESS || missing(en ? 'address' : 'domicilio'),
    correo: env.PRIVACY_EMAIL || env.SUPPORT_EMAIL || missing(en ? 'privacy contact email' : 'correo de privacidad'),
    servidores: env.LEGAL_SERVER_LOCATION || missing(en ? 'country where servers are located' : 'país de los servidores'),
    proveedores: env.LEGAL_PROVIDERS || missing(en ? 'list of providers' : 'lista de proveedores'),
    conservacion: env.LEGAL_RETENTION || missing(en ? 'deletion period' : 'plazo de borrado'),
    jurisdiccion: env.LEGAL_JURISDICTION || missing(en ? 'governing law and courts' : 'leyes y tribunales aplicables'),
    version: PLATFORM_LEGAL_VERSION,
    fecha: PLATFORM_LEGAL_DATE,
  };
}

// ---------------------------------------------------------------------------
// Español
// ---------------------------------------------------------------------------
const ES = {
  privacy: {
    title: 'Aviso de privacidad de BudoDesk',
    body: `Versión {{version}} · {{fecha}}

# Quién es el responsable
{{empresa}} ("BudoDesk"), con domicilio en {{domicilio}}, es responsable de los datos personales descritos en este aviso. Contacto de privacidad: {{correo}}.

# Dos papeles distintos
- BudoDesk es RESPONSABLE de los datos de las personas que registran y administran un dojo (dueños y administradores) y de quienes visitan este sitio.
- BudoDesk es ENCARGADO de los datos de los alumnos, tutores y personal de cada dojo: los guarda y procesa por cuenta del dojo y siguiendo sus instrucciones. Para esos datos, el responsable es el dojo y aplica su propio aviso de privacidad, que se muestra al crear la cuenta.

# Datos que tratamos como responsable
- Identificación y contacto: nombre, correo electrónico, teléfono y ciudad.
- Datos del dojo: nombre, dirección web, país, zona horaria, moneda y disciplinas.
- Datos de suscripción y facturación del servicio.
- Datos técnicos y de uso: dirección IP, navegador, registros de acceso y la bitácora de acciones dentro de la plataforma.
No pedimos datos personales sensibles para la cuenta del dueño.

# Para qué los usamos
Finalidades necesarias para el servicio:
- Revisar la solicitud de registro, crear y operar la cuenta del dojo.
- Prestar el servicio, dar soporte y enviar avisos sobre la cuenta, la prueba gratis y cambios del servicio.
- Proteger la plataforma: seguridad, prevención de fraude y abuso.
- Cumplir obligaciones legales.
Finalidades secundarias: por ahora ninguna. No vendemos datos personales ni los usamos para publicidad. Si en el futuro quisiéramos usarlos para otra finalidad, la informaremos y pediremos tu consentimiento por separado.

# Datos de los alumnos (BudoDesk como encargado)
- Solo los tratamos para prestar el servicio al dojo y según sus instrucciones.
- No los usamos para fines propios, no los vendemos y no los compartimos con terceros salvo los proveedores necesarios para operar el servicio.
- Las solicitudes de acceso, corrección o borrado de esos datos se hacen al dojo. Si nos llegan a nosotros, las turnamos al dojo y lo apoyamos para responderlas.
- Las condiciones están en el Acuerdo de tratamiento de datos que acepta cada dojo.

# Proveedores y transferencias
Usamos proveedores que nos ayudan a operar el servicio (hospedaje, almacenamiento de archivos, envío de correo y red): {{proveedores}}. Solo reciben los datos necesarios para su tarea y bajo obligaciones de confidencialidad. Si el dojo activa cobros en línea, los datos de pago los procesa directamente el proveedor que el dojo elige (por ejemplo PayPal o Mercado Pago), bajo sus propios avisos.
Los servidores están en {{servidores}}. No hacemos otras transferencias salvo las que exija una autoridad competente conforme a la ley.

# Cuánto tiempo los conservamos
Mientras la cuenta esté activa. Si el dojo cancela, borramos o anonimizamos sus datos en un plazo de {{conservacion}}, salvo lo que la ley nos obligue a conservar. Los respaldos se sobrescriben en su ciclo normal.

# Cómo los protegemos
Conexiones cifradas (HTTPS), contraseñas guardadas con hash, credenciales de pago cifradas, permisos por rol, bitácora de acciones y respaldos.

# Tus derechos
## México
Puedes ejercer tus derechos de acceso, rectificación, cancelación y oposición (ARCO), revocar tu consentimiento o limitar el uso de tus datos escribiendo a {{correo}}. Indica tu nombre, el derecho que quieres ejercer y un medio para responderte. Si consideras que tu derecho no fue atendido, puedes acudir a la autoridad de protección de datos (actualmente la Secretaría Anticorrupción y Buen Gobierno).
## Unión Europea / EEE (RGPD)
- Bases legales: el contrato del servicio (cuenta y operación), nuestro interés legítimo (seguridad y prevención de abuso) y el cumplimiento de obligaciones legales.
- Derechos: acceso, rectificación, supresión, limitación, portabilidad y oposición, escribiendo a {{correo}}. Puedes presentar una reclamación ante la autoridad de control de tu país.
- Si los servidores están fuera del EEE, la transferencia se protege con garantías adecuadas, como las cláusulas contractuales tipo de la Comisión Europea.
## Estados Unidos
- No vendemos datos personales ni los compartimos para publicidad dirigida.
- Según el estado donde vivas, puedes pedir acceso, corrección, borrado o una copia de tus datos, y oponerte a ciertos usos, escribiendo a {{correo}}. No te trataremos distinto por ejercer estos derechos.
- El servicio está dirigido a dojos (personas adultas). Los datos de alumnos menores los registra cada dojo, que es responsable de obtener el consentimiento de madres, padres o tutores; BudoDesk actúa como su proveedor de servicio.

# Cookies y almacenamiento local
Usamos solo lo técnico necesario: la sesión, el idioma y preferencias de la app. No usamos cookies de publicidad ni analítica de terceros. Nuestro proveedor de red puede poner cookies técnicas de seguridad.

# Cambios a este aviso
Publicamos cada versión con su fecha. Si un cambio es importante, te pediremos aceptarlo de nuevo al entrar.`,
  },

  terms: {
    title: 'Términos del servicio de BudoDesk',
    body: `Versión {{version}} · {{fecha}}

# El servicio
BudoDesk es una plataforma en línea para administrar escuelas de artes marciales: alumnos, membresías, cobros, clases, asistencia y grados. La presta {{empresa}}.

# Cuenta y prueba gratis
- Quien registra el dojo declara tener facultades para representarlo y es responsable de la información que captura.
- La prueba gratis dura los días que se indican al aprobar la solicitud. Al terminar, el dojo queda en solo lectura hasta activar un plan.
- Cuida tus contraseñas: eres responsable de lo que se haga con tu cuenta.

# Responsabilidades del dojo
- El dojo es responsable de los datos de sus alumnos, tutores y personal, y de tener su propio aviso de privacidad y los consentimientos necesarios (incluido el de madres, padres o tutores de menores).
- El dojo decide qué datos captura y debe usar la plataforma conforme a la ley.

# Uso aceptable
No se permite usar BudoDesk para actividades ilegales, intentar acceder a cuentas o datos ajenos, interferir con el servicio o subir contenido que infrinja derechos de terceros.

# Pagos
- Los planes y precios vigentes se informan en la plataforma.
- Los cobros en línea a alumnos van directo a la cuenta del proveedor de pagos del dojo; BudoDesk no recibe ni guarda ese dinero.

# Disponibilidad y respaldos
Hacemos lo razonable para que el servicio esté disponible y respaldado, pero puede haber interrupciones por mantenimiento o causas fuera de nuestro control.

# Suspensión y cancelación
- El dojo puede cancelar cuando quiera. Antes de cancelar puede pedir una copia de sus datos.
- Podemos suspender una cuenta que incumpla estos términos o la ley, avisando cuando sea posible.

# Responsabilidad
En la medida que la ley lo permita, BudoDesk no responde por daños indirectos ni por pérdidas derivadas del uso que cada dojo haga de su información.

# Cambios y ley aplicable
Publicamos cada versión con su fecha; si un cambio es importante te pediremos aceptarlo de nuevo. Aplican: {{jurisdiccion}}.`,
  },

  dpa: {
    title: 'Acuerdo de tratamiento de datos (BudoDesk como encargado)',
    body: `Versión {{version}} · {{fecha}}

Este acuerdo forma parte de los Términos del servicio entre el dojo (el "Responsable") y {{empresa}} (BudoDesk, el "Encargado").

# Objeto
BudoDesk trata, por cuenta del dojo, los datos personales de sus alumnos, tutores, menores y personal que el dojo captura en la plataforma, solo para prestar el servicio.

# Instrucciones
BudoDesk trata los datos únicamente según las instrucciones del dojo, que son: usar la plataforma conforme a su configuración y a los Términos. Si una instrucción nos parece contraria a la ley, se lo informaremos al dojo.

# Confidencialidad
Las personas que acceden a los datos (por ejemplo, para soporte) tienen obligación de confidencialidad. Todo acceso de soporte queda en la bitácora del dojo.

# Seguridad
Conexiones cifradas, contraseñas con hash, credenciales de pago cifradas, permisos por rol, bitácora de acciones y respaldos periódicos.

# Subencargados
El dojo autoriza el uso de los proveedores necesarios para operar el servicio: {{proveedores}}. Avisaremos de cambios relevantes en esta lista.

# Derechos de los titulares
Si un alumno o tutor nos pide acceso, corrección o borrado, lo turnaremos al dojo y le daremos las herramientas para responder.

# Incidentes de seguridad
Si ocurre una vulneración que afecte datos del dojo, se lo informaremos sin demora indebida, con la información disponible para que pueda cumplir sus propias obligaciones de aviso.

# Menores de edad
El dojo es responsable de obtener el consentimiento de madres, padres o tutores para tratar datos de menores. La plataforma permite registrarlo.

# Transferencias
Los servidores están en {{servidores}}. Si se transfieren datos fuera del país del dojo o del EEE, se usarán las garantías que exija la ley aplicable.

# Fin del servicio
Al terminar el servicio, el dojo puede pedir una copia de sus datos. Después, BudoDesk los borra o anonimiza en un plazo de {{conservacion}}, salvo lo que la ley obligue a conservar.

# Información y auditoría
BudoDesk dará al dojo la información razonable que necesite para demostrar el cumplimiento de este acuerdo.`,
  },
};

// ---------------------------------------------------------------------------
// English
// ---------------------------------------------------------------------------
const EN = {
  privacy: {
    title: 'BudoDesk Privacy Notice',
    body: `Version {{version}} · {{fecha}}

# Who we are
{{empresa}} ("BudoDesk"), located at {{domicilio}}, is responsible for the personal data described in this notice. Privacy contact: {{correo}}.

# Two different roles
- BudoDesk is the CONTROLLER of the data of the people who register and manage a dojo (owners and administrators) and of visitors to this site.
- BudoDesk is a PROCESSOR (service provider) of the data of each dojo's students, guardians and staff: it stores and processes that data on behalf of the dojo and following its instructions. For that data the dojo is responsible, and its own privacy notice applies; it is shown when the account is created.

# Data we process as controller
- Identification and contact: name, email, phone and city.
- Dojo data: name, web address, country, time zone, currency and disciplines.
- Subscription and billing data for the service.
- Technical and usage data: IP address, browser, access logs and the activity log inside the platform.
We do not ask for sensitive personal data for the owner's account.

# Why we use it
Purposes necessary for the service:
- Review the signup request, create and operate the dojo account.
- Provide the service, support, and notices about the account, the free trial and service changes.
- Protect the platform: security, fraud and abuse prevention.
- Comply with legal obligations.
Secondary purposes: none at this time. We do not sell personal data or use it for advertising. If we ever want to use it for another purpose, we will tell you and ask for your separate consent.

# Student data (BudoDesk as processor)
- We only process it to provide the service to the dojo and following its instructions.
- We do not use it for our own purposes, do not sell it and do not share it with third parties except the providers needed to run the service.
- Requests to access, correct or delete that data should go to the dojo. If they reach us, we forward them to the dojo and help it respond.
- The terms are in the Data Processing Agreement each dojo accepts.

# Providers and transfers
We use providers that help us run the service (hosting, file storage, email delivery and network): {{proveedores}}. They only receive the data needed for their task, under confidentiality obligations. If the dojo enables online payments, payment data is processed directly by the provider the dojo chooses (for example PayPal or Mercado Pago), under its own notices.
Servers are located in {{servidores}}. We make no other transfers except those required by a competent authority under the law.

# How long we keep it
While the account is active. If the dojo cancels, we delete or anonymize its data within {{conservacion}}, except what the law requires us to keep. Backups are overwritten in their normal cycle.

# How we protect it
Encrypted connections (HTTPS), hashed passwords, encrypted payment credentials, role-based permissions, an activity log and backups.

# Your rights
## Mexico
You can exercise your rights of access, rectification, cancellation and opposition (ARCO), revoke your consent or limit the use of your data by writing to {{correo}}. Include your name, the right you want to exercise and a way to reply to you. If you believe your request was not handled, you may go to the data protection authority (currently the Secretaría Anticorrupción y Buen Gobierno).
## European Union / EEA (GDPR)
- Legal bases: the service contract (account and operation), our legitimate interest (security and abuse prevention) and compliance with legal obligations.
- Rights: access, rectification, erasure, restriction, portability and objection, by writing to {{correo}}. You may lodge a complaint with the supervisory authority of your country.
- If servers are outside the EEA, the transfer is protected with appropriate safeguards, such as the European Commission's standard contractual clauses.
## United States
- We do not sell personal data or share it for targeted advertising.
- Depending on your state, you may request access, correction, deletion or a copy of your data, and opt out of certain uses, by writing to {{correo}}. We will not treat you differently for exercising these rights.
- The service is directed at dojos (adults). Data of minor students is entered by each dojo, which is responsible for obtaining parental consent; BudoDesk acts as its service provider.

# Cookies and local storage
We only use what is technically necessary: the session, language and app preferences. We do not use advertising cookies or third-party analytics. Our network provider may set technical security cookies.

# Changes to this notice
We publish each version with its date. If a change is significant, we will ask you to accept it again when you sign in.`,
  },

  terms: {
    title: 'BudoDesk Terms of Service',
    body: `Version {{version}} · {{fecha}}

# The service
BudoDesk is an online platform to manage martial arts schools: students, memberships, billing, classes, attendance and ranks. It is provided by {{empresa}}.

# Account and free trial
- Whoever registers the dojo states they are authorized to represent it and is responsible for the information they enter.
- The free trial lasts the number of days stated when the request is approved. When it ends, the dojo becomes read-only until a plan is activated.
- Keep your passwords safe: you are responsible for what is done with your account.

# The dojo's responsibilities
- The dojo is responsible for the data of its students, guardians and staff, and for having its own privacy notice and the necessary consents (including parental consent for minors).
- The dojo decides what data it enters and must use the platform lawfully.

# Acceptable use
BudoDesk may not be used for illegal activities, to try to access other people's accounts or data, to interfere with the service, or to upload content that infringes third-party rights.

# Payments
- Current plans and prices are shown in the platform.
- Online payments from students go directly to the dojo's payment provider account; BudoDesk does not receive or hold that money.

# Availability and backups
We make reasonable efforts to keep the service available and backed up, but there may be interruptions for maintenance or reasons beyond our control.

# Suspension and cancellation
- The dojo can cancel at any time and may request a copy of its data before doing so.
- We may suspend an account that breaches these terms or the law, with notice when possible.

# Liability
To the extent permitted by law, BudoDesk is not liable for indirect damages or for losses arising from how each dojo uses its information.

# Changes and governing law
We publish each version with its date; if a change is significant we will ask you to accept it again. Governing law: {{jurisdiccion}}.`,
  },

  dpa: {
    title: 'Data Processing Agreement (BudoDesk as processor)',
    body: `Version {{version}} · {{fecha}}

This agreement is part of the Terms of Service between the dojo (the "Controller") and {{empresa}} (BudoDesk, the "Processor").

# Subject
On behalf of the dojo, BudoDesk processes the personal data of its students, guardians, minors and staff that the dojo enters in the platform, only to provide the service.

# Instructions
BudoDesk processes the data only on the dojo's instructions, which are: to run the platform according to its configuration and the Terms. If we believe an instruction is unlawful, we will tell the dojo.

# Confidentiality
People who access the data (for example, for support) are bound by confidentiality. Every support access is recorded in the dojo's activity log.

# Security
Encrypted connections, hashed passwords, encrypted payment credentials, role-based permissions, an activity log and regular backups.

# Sub-processors
The dojo authorizes the providers needed to run the service: {{proveedores}}. We will give notice of relevant changes to this list.

# Data subject rights
If a student or guardian asks us for access, correction or deletion, we will forward it to the dojo and give it the tools to respond.

# Security incidents
If a breach affects the dojo's data, we will notify the dojo without undue delay, with the information available so it can meet its own notification obligations.

# Minors
The dojo is responsible for obtaining parental or guardian consent to process minors' data. The platform allows recording it.

# Transfers
Servers are located in {{servidores}}. If data is transferred outside the dojo's country or the EEA, the safeguards required by applicable law will be used.

# End of service
When the service ends, the dojo may request a copy of its data. Afterwards, BudoDesk deletes or anonymizes it within {{conservacion}}, except what the law requires to be kept.

# Information and audits
BudoDesk will give the dojo the reasonable information it needs to demonstrate compliance with this agreement.`,
  },
};

const KEYS = ['privacy', 'terms', 'dpa'];

/** Los tres documentos de la plataforma con los datos de BudoDesk ya puestos */
function platformDocs(lang = 'es') {
  const src = lang === 'en' ? EN : ES;
  const vars = companyVars(lang);
  return {
    version: PLATFORM_LEGAL_VERSION,
    date: PLATFORM_LEGAL_DATE,
    docs: KEYS.map((key) => ({ key, title: src[key].title, body: fill(src[key].body, vars) })),
  };
}

/** Documento de user_consents que corresponde a cada texto */
const CONSENT_DOCS = { privacy: 'privacy_notice', terms: 'terms', dpa: 'dpa' };

module.exports = { PLATFORM_LEGAL_VERSION, PLATFORM_LEGAL_DATE, platformDocs, CONSENT_DOCS, fill };
