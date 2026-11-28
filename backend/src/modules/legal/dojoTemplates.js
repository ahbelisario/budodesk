/**
 * Plantillas de aviso de privacidad para los dojos (el dojo es el RESPONSABLE de los datos de
 * sus alumnos; BudoDesk es su encargado).
 *
 * Cada plantilla se llena con los datos del dojo ({{dojo}}, {{responsable}}, {{domicilio}}…).
 * Lo que falte queda como [[COMPLETAR: …]] para que el dojo lo escriba antes de publicar.
 *
 * Son un punto de partida con la estructura que piden la LFPDPPP (México, 2025), el RGPD y las
 * leyes de EE. UU. + COPPA. NO son asesoría legal: el dojo debe revisarlas con un abogado.
 * Para agregar un país: agrega una entrada a TEMPLATES (key única, country, lang, title, body).
 */
const fill = (txt, vars) => txt.replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k] ?? `{{${k}}}`);

// ---------------------------------------------------------------------------
const MX_ES = `Aviso de privacidad integral · {{nombre}}
Fecha de actualización: {{fecha}}

# Responsable
{{dojo}} ("el Dojo"), con domicilio en {{domicilio}}, es responsable del tratamiento de tus datos personales. Persona a cargo de la privacidad: {{responsable}}. Contacto: {{correo}} · {{telefono}}.

# Datos personales que tratamos
- Identificación: nombre, fecha de nacimiento, género y fotografía.
- Contacto: correo electrónico, teléfono y domicilio.
- Contacto de emergencia: nombre, teléfono y parentesco.
- Datos de la práctica: membresía, pagos, asistencia, clases reservadas, grados y exámenes.
- Datos de madres, padres o tutores, cuando el alumno es menor de edad.
- Datos personales sensibles (solo si nos autorizas expresamente): tipo de sangre y notas médicas.

# Finalidades
Finalidades necesarias para la relación con el Dojo:
- Inscribirte y administrar tu membresía, cobros y pagos.
- Organizar clases, reservaciones, asistencia, exámenes y grados.
- Comunicarnos contigo sobre clases, pagos y avisos del Dojo.
- Atender una emergencia durante la práctica.
- Cumplir obligaciones legales y fiscales.
Finalidades secundarias (requieren tu consentimiento por separado; puedes negarte sin que afecte tu inscripción):
- Usar fotografías o videos donde aparezcas en redes sociales, sitio web o material del Dojo.
Si no quieres que tus datos se usen para las finalidades secundarias, puedes indicarlo al aceptar este aviso o después escribiendo a {{correo}}.

# Datos sensibles y menores de edad
- Los datos de salud solo se tratan con tu consentimiento expreso, y solo para atender emergencias. Solo los ven el personal autorizado del Dojo, tú y tu tutor.
- Los datos de menores de edad se tratan con el consentimiento de su madre, padre o tutor, quien acepta este aviso a nombre del menor.

# Con quién compartimos tus datos
- BudoDesk, la plataforma que usa el Dojo para administrar su escuela, trata los datos por cuenta del Dojo como encargado y no los usa para fines propios.
- Proveedores de pago en línea (por ejemplo PayPal o Mercado Pago), solo si decides pagar por ese medio.
- Federaciones o asociaciones de la disciplina, únicamente para registrar exámenes o grados cuando sea necesario: [[COMPLETAR: nombre de la federación o eliminar este punto]].
- Autoridades, cuando la ley lo exija.
No vendemos tus datos personales.

# Derechos ARCO, revocación y limitación
Puedes acceder a tus datos, rectificarlos, cancelarlos u oponerte a su uso (derechos ARCO), revocar tu consentimiento o limitar su uso, escribiendo a {{correo}}. Indica tu nombre, el derecho que quieres ejercer, los datos a los que se refiere y un medio para responderte; si actúas por un menor, acredita que eres su tutor. Responderemos en los plazos que marca la ley.
Si consideras que tu derecho no fue atendido, puedes acudir a la autoridad de protección de datos personales (actualmente la Secretaría Anticorrupción y Buen Gobierno).

# Conservación
Conservamos tus datos mientras seas alumno y, después, el tiempo que exijan las obligaciones legales y fiscales: [[COMPLETAR: plazo]].

# Uso de cookies
La aplicación usa solo almacenamiento técnico necesario (sesión e idioma). No usa cookies de publicidad.

# Cambios al aviso
Cualquier cambio se publicará en la aplicación del Dojo; si es importante, te pediremos aceptarlo de nuevo al entrar.`;

// ---------------------------------------------------------------------------
const EU_ES = `Política de privacidad · {{nombre}}
Última actualización: {{fecha}}

# Responsable del tratamiento
{{dojo}} ("el Dojo"), {{domicilio}}. Contacto: {{correo}} · {{telefono}}. Persona de contacto para privacidad: {{responsable}}.
Delegado de protección de datos: [[COMPLETAR: nombre y contacto, o indicar que no es obligatorio designarlo]].

# Datos que tratamos
- Identificación y contacto: nombre, fecha de nacimiento, género, fotografía, correo, teléfono y domicilio.
- Contacto de emergencia.
- Datos de la práctica: membresía, pagos, asistencia, reservas, grados y exámenes.
- Datos de madres, padres o tutores de alumnos menores.
- Categorías especiales (salud): tipo de sangre y notas médicas, solo con tu consentimiento explícito.

# Finalidades y bases jurídicas
- Gestionar tu inscripción, membresía, cobros, clases y grados — ejecución del contrato.
- Comunicaciones sobre clases, pagos y avisos del Dojo — ejecución del contrato e interés legítimo.
- Obligaciones contables y fiscales — obligación legal.
- Datos de salud para atender emergencias — consentimiento explícito.
- Fotografías o vídeos en redes sociales o web — consentimiento (opcional).
Puedes retirar tu consentimiento en cualquier momento sin que afecte a la licitud del tratamiento anterior.

# Menores
Para alumnos menores de la edad de consentimiento digital de tu país, el consentimiento lo da su madre, padre o tutor, que acepta esta política en su nombre.

# Destinatarios
- BudoDesk, plataforma de gestión del Dojo, como encargado del tratamiento, bajo un acuerdo de tratamiento de datos.
- Proveedores de pago (por ejemplo PayPal), solo si pagas por ese medio.
- Federaciones de la disciplina para registrar grados: [[COMPLETAR: nombre o eliminar]].
- Autoridades, cuando lo exija la ley.
Si hay transferencias fuera del EEE, se protegen con garantías adecuadas, como cláusulas contractuales tipo.

# Conservación
Mientras seas alumno y, después, durante los plazos legales aplicables: [[COMPLETAR: plazo]].

# Tus derechos
Acceso, rectificación, supresión, limitación, portabilidad y oposición, escribiendo a {{correo}}. También puedes presentar una reclamación ante la autoridad de control: [[COMPLETAR: autoridad de tu país, por ejemplo la agencia nacional de protección de datos]].

# Cookies
La aplicación solo usa almacenamiento técnico necesario (sesión e idioma).

# Cambios
Publicaremos cualquier cambio en la aplicación del Dojo; si es relevante, te pediremos aceptarlo de nuevo.`;

const EU_EN = `Privacy Policy · {{nombre}}
Last updated: {{fecha}}

# Controller
{{dojo}} ("the Dojo"), {{domicilio}}. Contact: {{correo}} · {{telefono}}. Privacy contact person: {{responsable}}.
Data Protection Officer: [[COMPLETAR: name and contact, or state that appointing one is not required]].

# Data we process
- Identification and contact: name, date of birth, gender, photo, email, phone and address.
- Emergency contact.
- Training data: membership, payments, attendance, bookings, ranks and exams.
- Data of parents or guardians of minor students.
- Special categories (health): blood type and medical notes, only with your explicit consent.

# Purposes and legal bases
- Manage your enrollment, membership, billing, classes and ranks — performance of a contract.
- Communications about classes, payments and Dojo notices — contract and legitimate interest.
- Accounting and tax obligations — legal obligation.
- Health data to handle emergencies — explicit consent.
- Photos or videos on social media or the website — consent (optional).
You may withdraw consent at any time without affecting the lawfulness of prior processing.

# Minors
For students under the age of digital consent in your country, consent is given by their parent or guardian, who accepts this policy on their behalf.

# Recipients
- BudoDesk, the Dojo's management platform, as processor under a data processing agreement.
- Payment providers (for example PayPal), only if you pay that way.
- Martial arts federations to register ranks: [[COMPLETAR: name or remove]].
- Authorities, when required by law.
Transfers outside the EEA, if any, are protected by appropriate safeguards such as standard contractual clauses.

# Retention
While you are a student and afterwards for the applicable legal periods: [[COMPLETAR: period]].

# Your rights
Access, rectification, erasure, restriction, portability and objection, by writing to {{correo}}. You may also lodge a complaint with the supervisory authority: [[COMPLETAR: authority in your country]].

# Cookies
The app only uses technically necessary storage (session and language).

# Changes
We will publish any change in the Dojo's app; if it is significant, we will ask you to accept it again.`;

// ---------------------------------------------------------------------------
const US_EN = `Privacy Policy · {{nombre}}
Effective date: {{fecha}}

# Who we are
{{dojo}} ("the Dojo"), {{domicilio}}. Questions about this policy: {{responsable}}, {{correo}} · {{telefono}}.

# Information we collect
- Identification and contact: name, date of birth, gender, photo, email, phone and address.
- Emergency contact information.
- Training information: membership, payments, attendance, bookings, ranks and exams.
- Parent or guardian information for minor students.
- Health information (only if you choose to provide it): blood type and medical notes.

# How we use it
- To enroll you and manage your membership, billing and payments.
- To schedule classes, bookings, attendance, exams and ranks.
- To contact you about classes, payments and Dojo announcements.
- To respond to an emergency during training.
- To comply with legal and tax obligations.
- With your permission only: to use photos or videos of you on social media, our website or Dojo materials.

# Children's privacy
Many of our students are children. For children under 13, we collect personal information only with the consent of a parent or legal guardian, who accepts this policy on the child's behalf. Parents can review their child's information, ask us to delete it, and refuse further collection or use, by contacting {{correo}}. We collect only the information reasonably needed for the child to participate.

# Who we share it with
- BudoDesk, the software we use to run the Dojo, as our service provider. It may only use the information to provide its service to us.
- Payment processors (for example PayPal or Mercado Pago), only if you pay online.
- Martial arts federations to register ranks: [[COMPLETAR: name or remove]].
- Authorities, when required by law.
We do not sell your personal information and do not share it for targeted advertising.

# Your choices and rights
Depending on the state where you live, you may have the right to access, correct, delete or obtain a copy of your personal information, and to opt out of certain uses. To make a request, contact {{correo}}. We will not discriminate against you for exercising these rights.

# Retention and security
We keep your information while you are a student and afterwards as required by law: [[COMPLETAR: period]]. We use reasonable safeguards, including encrypted connections and access limited by role.

# Cookies
The app only uses technically necessary storage (session and language). No advertising cookies.

# Changes
We will post any change in the Dojo's app; if it is significant, we will ask you to accept it again.`;

const US_ES = `Política de privacidad · {{nombre}}
Vigente desde: {{fecha}}

# Quiénes somos
{{dojo}} ("el Dojo"), {{domicilio}}. Preguntas sobre esta política: {{responsable}}, {{correo}} · {{telefono}}.

# Información que recabamos
- Identificación y contacto: nombre, fecha de nacimiento, género, foto, correo, teléfono y domicilio.
- Contacto de emergencia.
- Datos de la práctica: membresía, pagos, asistencia, reservas, grados y exámenes.
- Datos de madres, padres o tutores de alumnos menores.
- Datos de salud (solo si decides darlos): tipo de sangre y notas médicas.

# Cómo la usamos
- Inscribirte y administrar tu membresía, cobros y pagos.
- Organizar clases, reservas, asistencia, exámenes y grados.
- Contactarte sobre clases, pagos y avisos del Dojo.
- Atender una emergencia durante la práctica.
- Cumplir obligaciones legales y fiscales.
- Solo con tu permiso: usar fotos o videos tuyos en redes sociales, sitio web o material del Dojo.

# Privacidad de niñas y niños
Muchos de nuestros alumnos son menores. Para menores de 13 años solo recabamos datos con el consentimiento de su madre, padre o tutor legal, quien acepta esta política a nombre del menor. Los padres pueden revisar los datos de su hijo, pedir que se borren y negarse a que se sigan recabando o usando, escribiendo a {{correo}}. Solo recabamos los datos razonablemente necesarios para que el menor participe.

# Con quién la compartimos
- BudoDesk, el software con el que administramos el Dojo, como nuestro proveedor de servicio. Solo puede usar los datos para prestarnos su servicio.
- Procesadores de pago (por ejemplo PayPal o Mercado Pago), solo si pagas en línea.
- Federaciones de la disciplina para registrar grados: [[COMPLETAR: nombre o eliminar]].
- Autoridades, cuando la ley lo exija.
No vendemos tu información personal ni la compartimos para publicidad dirigida.

# Tus opciones y derechos
Según el estado donde vivas, puedes tener derecho a acceder, corregir, borrar u obtener una copia de tu información, y a oponerte a ciertos usos. Para hacer una solicitud escribe a {{correo}}. No te trataremos distinto por ejercer estos derechos.

# Conservación y seguridad
Conservamos tu información mientras seas alumno y después lo que exija la ley: [[COMPLETAR: plazo]]. Usamos medidas razonables de seguridad, como conexiones cifradas y acceso limitado por rol.

# Cookies
La aplicación solo usa almacenamiento técnico necesario (sesión e idioma). Sin cookies de publicidad.

# Cambios
Publicaremos cualquier cambio en la aplicación del Dojo; si es importante, te pediremos aceptarlo de nuevo.`;

const TEMPLATES = [
  { key: 'mx-lfpdppp', country: 'MX', lang: 'es', title: 'México · LFPDPPP (aviso integral)', body: MX_ES },
  { key: 'eu-gdpr-es', country: 'EU', lang: 'es', title: 'Unión Europea · RGPD (español)', body: EU_ES },
  { key: 'eu-gdpr-en', country: 'EU', lang: 'en', title: 'European Union · GDPR (English)', body: EU_EN },
  { key: 'us-en', country: 'US', lang: 'en', title: 'United States · state laws + COPPA (English)', body: US_EN },
  { key: 'us-es', country: 'US', lang: 'es', title: 'Estados Unidos · leyes estatales + COPPA (español)', body: US_ES },
];

const EU = new Set(['AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT',
  'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE', 'IS', 'LI', 'NO']);

/** Plantilla sugerida según el país y el idioma del dojo */
function suggestedKey(countryCode, lang) {
  const c = String(countryCode || '').toUpperCase();
  if (c === 'MX') return 'mx-lfpdppp';
  if (EU.has(c)) return lang === 'en' ? 'eu-gdpr-en' : 'eu-gdpr-es';
  if (c === 'US') return lang === 'es' ? 'us-es' : 'us-en';
  return null;
}

const listTemplates = (dojo) => {
  const suggested = suggestedKey(dojo?.country_code, dojo?.language);
  return TEMPLATES.map(({ body: _b, ...t }) => ({ ...t, suggested: t.key === suggested }));
};

/**
 * Llena la plantilla con los datos del dojo.
 * dojo: { name, legal_name, email, phone, website, address_line1, address_line2, city, state, postal_code, country_code }
 */
function renderTemplate(key, dojo, { ownerName, today } = {}) {
  const tpl = TEMPLATES.find((t) => t.key === key);
  if (!tpl) return null;
  const en = tpl.lang === 'en';
  const need = (es, enLabel) => `[[COMPLETAR: ${en ? enLabel : es}]]`;
  const address = [dojo.address_line1, dojo.address_line2, dojo.city, dojo.state, dojo.postal_code, dojo.country_code]
    .map((x) => (x == null ? '' : String(x).trim())).filter(Boolean).join(', ');
  const vars = {
    nombre: dojo.name,
    dojo: dojo.legal_name ? `${dojo.legal_name} (${dojo.name})` : dojo.name,
    domicilio: dojo.address_line1 ? address : need('domicilio completo', 'full address'),
    responsable: ownerName || need('persona responsable de la privacidad', 'privacy contact person'),
    correo: dojo.email || need('correo de contacto', 'contact email'),
    telefono: dojo.phone || need('teléfono', 'phone'),
    fecha: today || new Date().toISOString().slice(0, 10),
  };
  return { key: tpl.key, lang: tpl.lang, title: tpl.title, body: fill(tpl.body, vars) };
}

/** Marcas que el dojo todavía tiene que llenar */
const pendingMarks = (text) => (String(text || '').match(/\[\[COMPLETAR:[^\]]*\]\]/g) || []);

module.exports = { TEMPLATES, listTemplates, renderTemplate, suggestedKey, pendingMarks };
