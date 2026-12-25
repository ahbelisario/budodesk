/**
 * Manual de uso (Ayuda). Cada página es texto con el formato de LegalText:
 *   "# Título", "## Subtítulo", "- viñeta", párrafos.
 *
 * Mantenerlo al día: cuando cambie una pantalla, actualiza aquí su página en el mismo commit.
 * Por ahora solo en español; en inglés se muestra el texto en español con un aviso.
 */
export type HelpAudience = 'admin' | 'staff' | 'student' | 'all';
export type HelpSection = 'start' | 'daily' | 'money' | 'ranks' | 'setup' | 'student' | 'account';

export type HelpPage = {
  slug: string;
  section: HelpSection;
  /** admin = dueño/administrador · staff = cualquier personal · student = alumno o tutor · all = todos */
  audience: HelpAudience;
  /** Solo si el dojo usa ese módulo */
  feature?: 'ranks';
  title: string;
  summary: string;
  body: string;
};

export const HELP_SECTIONS: { key: HelpSection; title: string }[] = [
  { key: 'start', title: 'Primeros pasos' },
  { key: 'daily', title: 'El día a día' },
  { key: 'money', title: 'Membresías y cobros' },
  { key: 'ranks', title: 'Grados y exámenes' },
  { key: 'setup', title: 'Configuración del dojo' },
  { key: 'student', title: 'Para alumnos y tutores' },
  { key: 'account', title: 'Tu cuenta' },
];

export const HELP_PAGES: HelpPage[] = [
  // -------------------------------------------------------------------------
  {
    slug: 'primeros-pasos',
    section: 'start',
    audience: 'admin',
    title: 'Configura tu dojo en 7 pasos',
    summary: 'El orden recomendado para dejar todo listo antes de invitar a tus alumnos.',
    body: `Este es el orden que mejor funciona. Puedes hacerlo en una tarde.

# 1. Datos del dojo
En Ajustes del dojo → General escribe el nombre, el nombre corto, el contacto, la dirección, la zona horaria y la moneda.
Si tu escuela no maneja grados (gimnasio, yoga…), apaga "Grados y exámenes" en "Funciones del dojo".

# 2. Logo y colores
En Ajustes del dojo → Apariencia sube tu logo y elige los colores. Abajo ves una vista previa de cómo quedará.

# 3. Aviso de privacidad
En Ajustes del dojo → Legal usa una plantilla (México, Unión Europea o Estados Unidos), completa lo marcado con [[COMPLETAR]] y guarda. Sin aviso publicado nadie puede registrarse en línea. Revísalo con un abogado.

# 4. Disciplinas y grados
En Grados y exámenes → Estructura agrega tus disciplinas. Puedes partir de una plantilla (Aikido, Karate, Judo, BJJ…) y ajustarla.
Si apagaste los grados, las disciplinas están en Ajustes del dojo → Clases y alta.

# 5. Planes
En Membresías → Planes crea lo que vendes: mensualidad, paquete de clases, clase de prueba… Agrega también los descuentos que uses (familiar, beca…).

# 6. Horarios
En Clases y asistencia → Horarios crea tus clases recurrentes, por ejemplo "Aikido adultos" lunes y miércoles de 19:00 a 20:30.

# 7. Alumnos
En Miembros → Nuevo alumno da de alta a cada persona, asígnale su membresía y, cuando quieras, envíale el correo de acceso a la app.

## Opcional
- Cobros en línea: Ajustes del dojo → Cobro (PayPal o Mercado Pago).
- Registro desde la app: Ajustes del dojo → Clases y alta.`,
  },
  {
    slug: 'roles',
    section: 'start',
    audience: 'admin',
    title: 'Roles: quién puede ver y hacer qué',
    summary: 'Owner, Admin, Staff, Instructor, Alumno y Tutor.',
    body: `Cada persona del dojo tiene uno o más roles. Se cambian en la ficha del miembro → "Cambiar roles".

- Owner (dueño): todo, incluido el dinero y los ajustes del dojo.
- Admin (administrador): lo mismo que el dueño, salvo cambiar al dueño o a otros administradores.
- Staff (recepción): miembros, membresías y cobranza del día a día. Puede registrar gastos con su comprobante.
- Instructor: clases, pase de lista, grados y exámenes. No ve el dinero.
- Alumno: sus clases, su progreso y sus pagos.
- Tutor: lo mismo que un alumno, para cada menor a su cargo.

Una persona puede tener varios roles: por ejemplo, un instructor que también entrena tiene "Instructor" y "Alumno", y ve sus vistas de alumno en "Más".

## Ver como
En la ficha de un miembro, "Ver como" te muestra la app tal como la ve esa persona, para ayudarle si tiene una duda. Es solo de lectura, dura 30 minutos y queda en la bitácora. Un administrador no puede usarlo con el dueño ni con otros administradores.`,
  },

  // -------------------------------------------------------------------------
  {
    slug: 'miembros',
    section: 'daily',
    audience: 'staff',
    title: 'Miembros: alta, acceso, tutores y bajas',
    summary: 'Cómo dar de alta, invitar a la app, registrar tutores y dar de baja.',
    body: `# Dar de alta
Miembros → Nuevo alumno. Solo el nombre es obligatorio; lo demás se puede completar después.
- Si el alumno ya tiene grado, agrégalo en "Grados" al darlo de alta, con la fecha desde que lo tiene.
- Para menores, elige a su madre, padre o tutor (debe estar registrado en el dojo).

# Acceso a la app
En la ficha del miembro, sección "Acceso a la app" → "Enviar correo de acceso". Le llega un enlace para crear su contraseña, donde también acepta el aviso de privacidad del dojo.
- Necesita un correo; si no lo tiene, agrégalo en "Datos".
- Puedes reenviarlo si no le llegó.

# Tutores y menores
En la pestaña "Tutores" de la ficha agregas o quitas tutores. El tutor ve y gestiona las clases y pagos del menor desde su propia cuenta, y acepta el aviso de privacidad a su nombre.

# La ficha del miembro
- Resumen: grado actual, membresía, asistencia reciente.
- Membresía y pagos: cargos, pagos y saldo.
- Asistencia: clases a las que fue.
- Datos: contacto, emergencia y salud, y los avisos de privacidad que aceptó.
- Tutores: quién lo tiene a cargo.

# Solicitudes de registro
Si tu dojo acepta registro con aprobación, las personas nuevas aparecen en Miembros → "Por aprobar". Abre la ficha y toca "Aprobar".

# Dar de baja
En la ficha → "Dar de baja". La persona deja de aparecer en las listas activas, pero su historial se conserva. Puedes verla en el filtro "Baja".`,
  },
  {
    slug: 'clases',
    section: 'daily',
    audience: 'staff',
    title: 'Clases, reservas y pase de lista',
    summary: 'Horarios, clases únicas, cancelar, código de llegada y asistencia.',
    body: `# Horarios y clases únicas
- Horario: una clase que se repite (días, hora, instructor, cupo, edades). Se crea en Clases y asistencia → Horarios.
- Clase única: una fecha suelta (un seminario, una clase especial).
- Al editar una clase desde su detalle solo cambias esa fecha. Para cambiar todas, edita el horario.

# Cancelar una clase
En el detalle de la clase → "Cancelar clase". Se cancelan las reservas y se avisa a los inscritos. Se puede reactivar después.

# Días sin clases (feriados y vacaciones)
En Ajustes del dojo → Clases → Días sin clases registras feriados, vacaciones o cierres (un día o un rango, en todas las sedes o en una).
- Las clases de esos días se marcan "Cancelada" con el motivo (por ejemplo, Navidad) y se avisa a quien había reservado.
- En el calendario el día aparece marcado como sin clases.
- Los horarios nuevos tampoco programan clases en esos días.
- "Festivos sugeridos" te muestra los días de descanso obligatorio y otros comunes del año para agregarlos de un jalón.
- Si quitas un día, sus clases vuelven a quedar activas (salvo las que cambiaste a mano). Las reservas canceladas no se recuperan.

# Reservas y lista de espera
Los alumnos reservan desde su app. Si la clase está llena entran a la lista de espera y, si alguien cancela, el primero de la lista pasa a tener lugar y se le avisa.
Si alguien cancela con menos horas de las que definiste en Ajustes, cuenta como "cancelación tardía".

# Pase de lista
En el detalle de la clase:
- Marca "Asistió" a cada persona o usa "Todos presentes".
- "Agregar asistente" suma a alguien que llegó sin reservar.
- Guarda la asistencia. Al final puedes "Cerrar clase".

# Código de llegada
"Generar código" muestra un código de 6 caracteres. Ponlo en el dojo (en una pantalla o en papel) y los alumnos lo escriben en su app al llegar, desde 30 minutos antes. Su llegada se registra sola.

# Quién dio la clase
Si un instructor suple a otro, regístralo en "Quién dio la clase". Así los reportes muestran cuántas clases dio cada quien.

# Notas
Las notas de la clase (lo que se vio, avisos para la próxima) solo las ve el personal.`,
  },
  {
    slug: 'avisos',
    section: 'daily',
    audience: 'staff',
    title: 'Avisos a los alumnos',
    summary: 'Publicar un aviso para todos o para una disciplina, con notificación.',
    body: `En Avisos → "Nuevo aviso":
- Para quién: todos, alumnos (y sus tutores), solo tutores, el personal del dojo o una disciplina.
- Fijar arriba: se queda primero en la lista.
- Avisar en el celular: manda una notificación a quien las tenga activadas.
- Enviar también por correo.
- Vence el: a partir de esa fecha deja de mostrarse.

Los alumnos ven los avisos en su inicio.`,
  },

  // -------------------------------------------------------------------------
  {
    slug: 'membresias',
    section: 'money',
    audience: 'staff',
    title: 'Planes y membresías',
    summary: 'Qué vendes (planes), a quién se lo vendes (membresías), pausas y cancelaciones.',
    body: `# Planes
Membresías → Planes. Un plan es lo que vende el dojo: mensualidad, paquete de clases, clase de prueba…
- Precio, periodo (semanas o meses) y, si aplica, clases por semana o número de clases.
- "Personas que incluye": para planes familiares.
- "Visible para alumnos": si no, solo el personal lo puede asignar.
- Cambiar el precio de un plan no afecta a las membresías que ya existen: cada una guarda su precio.

# Descuentos
Membresías → Descuentos. Por ejemplo "Familiar 20 %", "Beca" o "Instructor". Se eligen al crear una membresía.

# Nueva membresía
Membresías → Nueva membresía:
- Elige el plan y las personas.
- Quién paga: si no es el alumno (por ejemplo, el tutor de un menor), los cargos quedan a su nombre.
- Inicio, descuento o precio especial.
- "Se renueva sola": genera el cargo de cada periodo automáticamente.
- Cobrar el primer periodo y la inscripción ahora, con su fecha límite.

# Pausar
En el detalle de la membresía → "Pausar". El periodo y el próximo cargo se recorren los días de la pausa. Para terminarla antes: "Reanudar hoy"; para borrarla: "Quitar".

# Cancelar
- Al terminar el periodo pagado: sigue activa hasta esa fecha y ya no se renueva. Se puede deshacer con "Quitar cancelación".
- Hoy mismo: termina hoy y se anulan los cargos futuros sin pagar.`,
  },
  {
    slug: 'cobranza',
    section: 'money',
    audience: 'staff',
    title: 'Cobranza: adeudos y pagos',
    summary: 'Registrar pagos, saldo a favor, meses adelantados, anular cargos y registrar gastos.',
    body: `# Adeudos
Cobranza muestra lo que se debe, lo vencido y lo cobrado en el mes. Filtra por vencidos, por periodo o por forma de pago.

# Cobrar desde la lista
Cada adeudo tiene su botón "Cobrar", que abre el registro de pago de esa persona.

# Cargo manual
"Cargo manual" crea un cargo que no viene de una membresía: un seminario, un uniforme, una cuota de federación…

# Correr facturación
La app genera sola los cargos de las membresías que se renuevan y marca los vencidos. "Correr facturación" lo hace en ese momento, sin esperar, y te dice cuántas membresías renovó, cuántas quedaron con adeudo y cuántas vencieron.

# Registrar un pago
"Registrar pago" (en Cobranza o en la ficha del alumno):
- Elige a la persona; aparecen sus cargos pendientes.
- Escribe el monto y la forma de pago (efectivo, transferencia, tarjeta u otra, con su referencia). El pago se aplica a los cargos más antiguos.
- Si paga de más, el excedente queda como "saldo a favor" y se usa en el siguiente cargo.

# Meses adelantados
Al registrar el pago puedes adelantar periodos de una membresía (por ejemplo, pagar diciembre en noviembre). Se generan los cargos de esos meses y quedan pagados.

# Anular y reactivar
- Anular un cargo lo quita de lo que se debe (por ejemplo, si se generó por error).
- Si lo anulaste por error, búscalo en el filtro de anulados y toca "Reactivar": vuelve a estar pendiente y, si la persona tiene saldo a favor, se le aplica.

# Cancelar o reembolsar un pago
En el historial de pagos puedes cancelar un pago mal registrado o marcarlo como reembolsado. Sus cargos vuelven a quedar pendientes.

# Recordatorios
Si están activas las tareas automáticas, la app avisa a los alumnos de sus pagos por vencer y vencidos.

# Gastos e ingresos
En Cobranza → Gastos e ingresos (o con "Registrar gasto" en el inicio o arriba en Cobranza) se anota el dinero que sale del dojo y lo que entra por fuera de las mensualidades.
- Dueño y administradores: registran gastos y otros ingresos (por ejemplo, venta de uniformes o un seminario), ven los totales del mes, corrigen o borran movimientos y manejan las categorías y los gastos fijos de cada mes (renta, luz…).
- Staff (recepción): solo registra gastos, siempre con la foto del ticket o factura. Ve únicamente los gastos que registró, sin totales.
- Cada movimiento dice quién lo registró; tocando el clip se ve el comprobante.
Los instructores no registran gastos.
Las mensualidades y demás cobros a alumnos no se registran aquí: se suman solos a los totales desde Cobranza.`,
  },
  {
    slug: 'cobros-en-linea',
    section: 'money',
    audience: 'admin',
    title: 'Cobros en línea (PayPal y Mercado Pago)',
    summary: 'Cómo conectar tu cuenta para que los alumnos paguen desde la app.',
    body: `En Ajustes del dojo → Cobro conectas la cuenta de PayPal o Mercado Pago del dojo.
- El dinero llega directo a tu cuenta; BudoDesk no lo recibe ni lo guarda.
- Las credenciales de prueba y las reales se guardan por separado. Empieza con las de prueba, haz un pago de prueba y después cambia a las reales.
- Cuando está activo, los alumnos ven "Pagar en línea" en sus pagos pendientes. Al confirmarse el pago, el cargo queda pagado solo.

Las comisiones las cobra el proveedor de pagos según tu contrato con él.`,
  },
  {
    slug: 'reportes',
    section: 'money',
    audience: 'staff',
    title: 'Reportes',
    summary: 'Finanzas, por cobrar, alumnos, asistencia y grados.',
    body: `En Reportes:
- Finanzas: ingresos por mes y por concepto. Solo dueño y administradores.
- Por cobrar: quién debe y desde cuándo. Solo dueño y administradores.
- Alumnos: altas, bajas y activos.
- Asistencia: por clase, por día y por instructor (cuántas clases dio cada quien).
- Grados: exámenes y promociones del periodo, y cuántos alumnos hay en cada grado.

Los gastos y otros ingresos se registran en Cobranza → Gastos e ingresos, y se reflejan en Finanzas.
En el plan Básico las pestañas de dinero no están incluidas.`,
  },

  // -------------------------------------------------------------------------
  {
    slug: 'estructura-de-grados',
    section: 'ranks',
    audience: 'staff',
    feature: 'ranks',
    title: 'Disciplinas, programas y grados',
    summary: 'Cómo armar la estructura: plantillas, programas por edad, temario y requisitos.',
    body: `En Grados y exámenes → Estructura:
- Disciplina: Aikido, Karate, BJJ…
- Programa: dentro de cada disciplina, por ejemplo "Infantil" y "Adultos", con su rango de edad y su lista de grados en orden.
- Grado: nombre (5° Kyu, cinta verde…), color si usas cintas, tiempo mínimo y clases mínimas desde el grado anterior, edad mínima y si requiere examen.

# Desde plantilla
"Desde plantilla" carga un sistema de grados ya armado (Aikido, Karate JKA o WKF, Judo, BJJ, Taekwondo, Kendo y más). Después puedes cambiar nombres, colores, tiempos y edades.

# Temario
En cada grado puedes escribir lo que se evalúa. Desde la ficha de cada alumno se marca qué temas ya aprobó.

# Historial de grados del alumno
En la ficha del alumno → Grados ves su historial. Si algo quedó mal (por ejemplo, al importar), corrígelo ahí: puedes editar el grado actual, el inicial y los siguientes, con sus fechas.`,
  },
  {
    slug: 'examenes',
    section: 'ranks',
    audience: 'staff',
    feature: 'ranks',
    title: 'Exámenes',
    summary: 'Quién está listo, crear un examen, inscribir candidatos y registrar resultados.',
    body: `# Quién está listo
Grados y exámenes muestra a los alumnos que ya cumplen tiempo, clases y edad para su siguiente grado.

# Crear un examen
Exámenes → "Nuevo examen": disciplina, fecha, hora, lugar y sinodal (quien evalúa; puede ser alguien de fuera del dojo).

# Inscribir alumnos
En el examen → "Inscribir alumnos". Cada quien se inscribe al siguiente grado de su programa. Si el grado tiene cuota, se le genera el cargo.

# Resultados
Toca a cada candidato para guardar su resultado y, si quieres, una calificación. Al aprobar se le otorga el grado con la fecha del examen y se le avisa en el celular.`,
  },

  // -------------------------------------------------------------------------
  {
    slug: 'ajustes',
    section: 'setup',
    audience: 'admin',
    title: 'Ajustes del dojo',
    summary: 'Qué hay en cada pestaña de Ajustes.',
    body: `- General: nombre, contacto, dirección, región y "Funciones del dojo" (grados y exámenes).
- Apariencia: logo, color principal, color del menú, fondo y letra, con vista previa y aviso si algo no se lee bien.
- Clases y alta: días para reservar con anticipación, horas para cancelar sin penalización, si se pide membresía vigente para reservar, registro de alumnos nuevos desde la app (cerrado, con aprobación o abierto), días sin clases (feriados y vacaciones) y sedes.
- Cobro: pagos en línea (PayPal y Mercado Pago).
- Legal: aviso de privacidad y términos del dojo.
- Seguridad: cuánto duran las sesiones abiertas de tu gente y un botón para cerrarlas todas (ver abajo).
- Actividad: la bitácora de cambios importantes (quién hizo qué y cuándo), incluido el uso de "Ver como".

# Seguridad: duración de las sesiones
Una sesión abierta se cierra sola y pide de nuevo correo y contraseña cuando:
- llega a su duración máxima (aunque se use a diario), o
- no se usa durante el tiempo de inactividad.
Hay valores para alumnos y para instructores, staff y administración. BudoDesk fija los máximos; tu dojo puede hacerlos más cortos, no más largos. Deja un campo vacío para usar el de BudoDesk. Debajo de cada grupo ves lo que se aplica.

"Web sin Mantener la sesión iniciada" es para computadoras compartidas, como la de recepción: al entrar desde el navegador, desmarca "Mantener la sesión iniciada" y esa sesión dura como máximo ese tiempo. El navegador recuerda la elección.

"Cerrar todas las sesiones" saca a todos los de tu dojo menos a ti (por ejemplo, si se perdió un teléfono). No se pierde ningún dato; solo tienen que volver a entrar.`,
  },
  {
    slug: 'privacidad',
    section: 'setup',
    audience: 'admin',
    title: 'Aviso de privacidad del dojo',
    summary: 'Plantillas, versiones, quién lo aceptó y menores de edad.',
    body: `El dojo es el responsable de los datos de sus alumnos, así que necesita su propio aviso de privacidad. BudoDesk solo los guarda por cuenta del dojo.

# Publicarlo
Ajustes del dojo → Legal → "Usar plantilla". Se llena con los datos del dojo; completa lo marcado como [[COMPLETAR: …]] y guarda. No se puede publicar mientras quede algo sin completar.
Las plantillas son un punto de partida, no asesoría legal: revísalas con un abogado.

# Versiones
Cada vez que cambias el texto se publica una versión nueva (1.0 → 1.1) y a los miembros se les pide aceptarla otra vez al entrar. Para corregir una errata usa "Corrección menor": no cambia la versión.

# Quién lo aceptó
- En Legal ves cuántos miembros aceptaron la versión vigente.
- En la ficha de cada miembro → Datos → "Avisos aceptados" ves qué aceptó, cuándo y si lo hizo su tutor.

# Menores y consentimientos opcionales
- El tutor acepta el aviso a nombre de cada menor a su cargo.
- Aparte, cada persona elige si autoriza el uso de su imagen (fotos y videos) y que el dojo guarde sus datos de salud. Son opcionales.`,
  },
  {
    slug: 'app-y-notificaciones',
    section: 'setup',
    audience: 'all',
    title: 'Instalar la app y activar notificaciones',
    summary: 'Cómo tener BudoDesk como app en el celular y recibir avisos.',
    body: `# Instalar en el celular
- iPhone: abre la dirección de tu dojo en Safari → botón Compartir → "Agregar a inicio".
- Android: abre la dirección en Chrome → menú ⋮ → "Instalar app" o "Agregar a la pantalla principal".
Queda un ícono como cualquier otra app.

# Notificaciones
Perfil → Cuenta → Notificaciones → activar en este celular. El celular te pedirá permiso.
- En iPhone solo funcionan con la app instalada en la pantalla de inicio, no desde Safari.
- Ahí mismo eliges qué recibir: por correo, en el celular, recordatorios de clases, recordatorios de pagos y anuncios.`,
  },

  {
    slug: 'soporte',
    section: 'setup',
    audience: 'staff',
    title: 'Pedir ayuda al equipo de BudoDesk',
    summary: 'Abrir un caso de soporte, seguirlo y responder.',
    body: `Si algo no funciona o no encuentras cómo hacer algo, abre un caso en Soporte → "Nuevo caso".
- Elige el tipo (algo no funciona, duda, sugerencia o tu plan), escribe el asunto y describe qué pasó.
- Adjunta una captura de pantalla si puedes: ayuda muchísimo.
- Tu nombre, tu dojo, la versión de la app y la última pantalla que viste se incluyen solos.
- Mientras escribes el asunto, te sugerimos páginas de esta ayuda que quizá resuelvan tu duda.

# Seguir un caso
En Soporte ves tus casos y en qué van:
- Abierto: lo recibimos.
- En revisión: lo estamos viendo.
- Esperando tu respuesta: te escribimos y necesitamos algo de ti.
- Resuelto: listo. Si algo sigue mal, responde y se vuelve a abrir.
Te avisamos por correo cada vez que respondemos.

# Quién ve los casos
El dueño y los administradores ven todos los casos del dojo; el resto del personal, solo los suyos. Los alumnos no abren casos: sus dudas van con su dojo.`,
  },

  // -------------------------------------------------------------------------
  {
    slug: 'alumno-clases',
    section: 'student',
    audience: 'student',
    title: 'Reservar clases y registrar tu llegada',
    summary: 'Reservar, lista de espera, cancelar y el código de llegada.',
    body: `# Reservar
En Clases elige la clase y toca "Reservar". "Solo las que me tocan" muestra las clases de tu edad y tus disciplinas.
Si está llena, toca "Lista de espera": si alguien cancela, te avisamos que ya tienes lugar.

# Cancelar
Abre la clase → "Cancelar reserva". Si faltan pocas horas cuenta como cancelación tardía; la app te avisa antes de confirmar.

# Registrar tu llegada
Al llegar al dojo, abre la clase → "Registrar llegada" y escribe el código de 6 caracteres que está en el dojo. Funciona desde 30 minutos antes.

# Tutores
Si tienes hijos registrados, arriba eliges para quién reservas.`,
  },
  {
    slug: 'alumno-pagos',
    section: 'student',
    audience: 'student',
    title: 'Tus pagos',
    summary: 'Qué debes, pagar en línea e historial.',
    body: `En Pagos ves:
- Lo pendiente, con su fecha límite.
- Tu saldo a favor, si tienes.
- El historial de lo que has pagado.

Si tu dojo acepta pagos en línea, toca "Pagar en línea" y paga con PayPal o Mercado Pago. Al confirmarse, el pago aparece solo.
Si pagaste en el dojo, ellos lo registran y aparece aquí.`,
  },
  {
    slug: 'alumno-progreso',
    section: 'student',
    audience: 'student',
    feature: 'ranks',
    title: 'Tu progreso y tus exámenes',
    summary: 'Tu grado, lo que te falta para el siguiente y tus exámenes.',
    body: `En Progreso ves:
- Tu grado actual y desde cuándo lo tienes.
- Lo que te falta para el siguiente: tiempo, clases, edad y temario.
- Tus exámenes próximos y tu historial de grados.

Cuando cumplas lo necesario, la app te avisa que ya puedes presentar tu examen. La inscripción la hace tu instructor.`,
  },
  {
    slug: 'alumno-perfil',
    section: 'student',
    audience: 'student',
    title: 'Tu perfil y tus hijos',
    summary: 'Datos, foto, contactos de emergencia y los datos de tus hijos.',
    body: `En Perfil:
- Datos: tu foto, tus datos de contacto y los de emergencia y salud (tu instructor los ve para cuidarte en clase).
- Mis hijos: si eres tutor, aquí editas los datos de cada menor a tu cargo.
- Cuenta: idioma, notificaciones, contraseña, sesiones abiertas y unirte a otro dojo.`,
  },

  // -------------------------------------------------------------------------
  {
    slug: 'cuenta',
    section: 'account',
    audience: 'all',
    title: 'Contraseña, idioma y varios dojos',
    summary: 'Olvidé mi contraseña, cambiar idioma y cambiar de dojo.',
    body: `# Olvidé mi contraseña
En la pantalla de inicio de sesión → "¿Olvidaste tu contraseña?". Te llega un correo con un enlace para crear una nueva.

# Cambiar la contraseña
Perfil → Cuenta → Cambiar contraseña. La lista de requisitos te dice en rojo lo que falta.

# Idioma
ES / EN arriba en la pantalla de inicio de sesión, o en Perfil → Cuenta.

# Sesiones abiertas
En Perfil → Cuenta ves en qué dispositivos tienes la sesión abierta y puedes cerrarlas.
Por seguridad, la sesión se cierra sola después de un tiempo y te pide entrar de nuevo. En una computadora compartida, desmarca "Mantener la sesión iniciada" al entrar.

# Varios dojos
Si perteneces a más de un dojo, toca "Cambiar de dojo" arriba del menú. Solo ves los dojos a los que perteneces. Para unirte a otro, Perfil → Cuenta.`,
  },
];

/** Páginas que le tocan a quien tiene esos roles (y según los módulos del dojo) */
export function pagesFor(roles: string[], opts: { ranks: boolean }) {
  const admin = roles.includes('owner') || roles.includes('admin');
  const staff = admin || roles.some((r) => ['staff', 'instructor'].includes(r));
  const student = roles.includes('student') || roles.includes('guardian') || !staff;
  return HELP_PAGES.filter((p) => {
    if (p.feature === 'ranks' && !opts.ranks) return false;
    if (p.audience === 'admin') return admin;
    if (p.audience === 'staff') return staff;
    if (p.audience === 'student') return student;
    return true;
  });
}

/** Búsqueda simple: sin acentos, en título, resumen y texto */
const plain = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
export function searchPages(pages: HelpPage[], q: string) {
  const words = plain(q).split(/\s+/).filter((w) => w.length > 1);
  if (!words.length) return pages;
  return pages
    .map((p) => {
      const title = plain(p.title); const rest = plain(`${p.summary} ${p.body}`);
      let score = 0;
      for (const w of words) {
        if (title.includes(w)) score += 3;
        else if (rest.includes(w)) score += 1;
        else return null;
      }
      return { p, score };
    })
    .filter(Boolean)
    .sort((a, b) => b!.score - a!.score)
    .map((x) => x!.p);
}
