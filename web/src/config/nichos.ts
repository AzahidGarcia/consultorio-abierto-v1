/**
 * Nichos (tipos de práctica) que el sistema sabe atender sin tocar código.
 *
 * El sistema sirve a cualquier práctica con citas y cuotas por persona:
 * psicología, nutrición, fisioterapia, tutorías, coaching, etc. Lo único que
 * cambia entre una y otra son las PALABRAS (paciente vs. estudiante, sesión
 * vs. clase, consultorio vs. aula) y algunos textos del sitio público.
 *
 * Cómo se elige el nicho: con la variable de entorno NEXT_PUBLIC_NICHO
 * (por ejemplo NEXT_PUBLIC_NICHO=nutricion). Si no se define, se usa
 * `generico`. Si se escribe un valor que no existe, también se usa `generico`
 * y se avisa en la consola.
 *
 * Para agregar un nicho nuevo: copia uno de los presets de abajo, cambia su
 * `id` y sus textos, agrégalo a PRESETS y al tipo NichoId. Ver
 * docs/manual-tecnico.md ("Agregar un nicho").
 *
 * Otros idiomas: los textos de aquí son la clave del catálogo. Las palabras se
 * traducen con el contexto "nicho" ("paciente||nicho") y su género con
 * "género" (m, f o n); ver scripts/idiomas/README.md. Si agregas un preset,
 * corre `node scripts/idiomas/extrae-textos.mjs`.
 *
 * Reglas de redacción para que las frases funcionen con cualquier preset:
 * - Usa sustantivos que no cambian con el género (paciente, cliente,
 *   estudiante, terapeuta, docente, profesional, especialista).
 * - `sesion` y `nota` deben ser sustantivos femeninos (sesión, consulta,
 *   clase; nota), porque las etiquetas dicen "Agendada", "Cancelada", etc.
 * - `organizacion` debe ser femenino (organización, clínica, academia),
 *   porque algunas frases dicen "la organización".
 * - Las frases que arman labels.ts evitan artículos junto a persona,
 *   profesional, sala y expediente, así no importa su género.
 */

import type { Texto } from '../lib/idiomas/nucleo.ts'

/** Una palabra con sus cuatro formas: singular/plural, minúscula/Mayúscula. */
export type Termino = {
  singular: string
  plural: string
  Singular: string
  Plural: string
}

/** Arma un Termino a partir del singular y el plural en minúsculas. */
function termino(singular: string, plural: string): Termino {
  const mayus = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
  return { singular, plural, Singular: mayus(singular), Plural: mayus(plural) }
}

/** Ids válidos para NEXT_PUBLIC_NICHO. */
export type NichoId =
  | 'psicologia-comunitaria'
  | 'psicologia'
  | 'nutricion'
  | 'fisioterapia'
  | 'tutorias'
  | 'coaching'
  | 'generico'

/** Texto de una tarjeta de servicio en la página de inicio. */
export type ServicioPublico = { titulo: string; desc: string }

export type Nicho = {
  id: NichoId
  /** Nombre visible del nicho (para listas y pantallas de configuración). */
  nombre: string
  /** Una línea que explica para quién es. */
  descripcion: string

  /** Palabras del sistema. */
  terminos: {
    /** Quien recibe la atención (paciente, estudiante, cliente). */
    persona: Termino
    /** Quien da la atención (terapeuta, docente, coach). */
    profesional: Termino
    /** La cita (sesión, consulta, clase). Femenino. */
    sesion: Termino
    /** El lugar físico o virtual (consultorio, sala, aula, espacio). */
    sala: Termino
    /** Quien administra (organización, clínica, academia). Femenino. */
    organizacion: Termino
    /** Lo que escribe el profesional después de cada cita. Femenino. */
    nota: Termino
    /** El registro de cada persona atendida (expediente, ficha). */
    expediente: Termino
    /** Qué se ofrece, en minúsculas: "atención psicológica". */
    servicio: string
    /** El proceso completo, en minúsculas: "proceso terapéutico". */
    proceso: string
    /** Etiqueta del campo "Motivo de consulta". */
    motivo: string
    /** Etiqueta del campo de credencial: "Cédula profesional". */
    credencial: string
    /** Título del listado de profesionales (permite "Lxs Terapeutxs"). */
    tituloProfesionales: string
    /** Opción de filtro "todas las personas" ("Todxs" en lenguaje inclusivo). */
    todas: string
    /** Saludo de bienvenida ("Bienvenidx", "Te damos la bienvenida"). */
    bienvenida: string
  }

  /** Etiquetas de estado de la persona atendida (claves = valores en la base). */
  estados: {
    active: string
    paused: string
    discharged: string
    archived: string
    /** Nombre de la solicitud de alta/cierre en Aprobaciones. */
    solicitudAlta: string
    /** Palabra corta para el botón: "alta" o "cierre" ("Solicitar alta"). */
    accionAlta: string
  }

  /** Textos del sitio público. */
  sitio: {
    /** Frase corta para la cabecera y metadatos. */
    tagline: string
    /** Descripción larga para SEO y pie de página. */
    descripcion: string
    /** Insignia arriba del título de inicio ("Asociación civil", "Práctica profesional"). */
    etiqueta: string
    /** Título de inicio: parte normal + parte resaltada + cierre. */
    heroTitulo: string
    heroResaltado: string
    heroCierre: string
    /** Párrafo bajo el título de inicio. */
    heroTexto: string
    /** Sección de misión. */
    misionTitulo: string
    misionTexto: string
    misionPuntos: string[]
    /** Tarjetas de servicios (se muestran hasta 6). */
    servicios: ServicioPublico[]
  }

  /** Valores sugeridos al instalar (la coordinación los puede cambiar). */
  sugerido: {
    /** Duración típica de una cita, en minutos. */
    duracionSesionMin: number
    /** true si los pagos se reparten entre profesional y organización. */
    repartoConOrganizacion: boolean
    /** true si la sección de donativos se muestra por defecto. */
    donativos: boolean
  }
}

// ── Estados neutros que comparten casi todos los presets ──────────────
const ESTADOS_SALUD = {
  active: 'En curso',
  paused: 'En pausa',
  discharged: 'De alta',
  archived: 'En archivo',
  solicitudAlta: 'Alta de paciente',
  accionAlta: 'alta',
}

// ── Presets ───────────────────────────────────────────────────────────

const PSICOLOGIA_COMUNITARIA: Nicho = {
  id: 'psicologia-comunitaria',
  nombre: 'Psicología comunitaria (lenguaje inclusivo)',
  descripcion: 'Asociación civil con cuotas accesibles y lenguaje inclusivo (usuarix, terapeutx).',
  terminos: {
    persona: termino('usuarix', 'usuarixs'),
    profesional: termino('terapeutx', 'terapeutxs'),
    sesion: termino('sesión', 'sesiones'),
    sala: termino('espacio', 'espacios'),
    organizacion: termino('organización', 'organizaciones'),
    nota: termino('nota clínica', 'notas clínicas'),
    expediente: termino('expediente', 'expedientes'),
    servicio: 'atención psicológica',
    proceso: 'proceso terapéutico',
    motivo: 'Motivo de consulta',
    credencial: 'Cédula profesional',
    tituloProfesionales: 'Lxs Terapeutxs',
    todas: 'Todxs',
    bienvenida: 'Bienvenidx',
  },
  estados: {
    active: 'Activx',
    paused: 'En pausa',
    discharged: 'De alta',
    archived: 'Archivadx',
    solicitudAlta: 'Alta de usuarix',
    accionAlta: 'alta',
  },
  sitio: {
    tagline: 'Acompañamiento psicológico con cuotas solidarias',
    descripcion:
      'Organización sin fines de lucro que ofrece acompañamiento psicológico con cuotas solidarias y un trato respetuoso.',
    etiqueta: 'Organización sin fines de lucro',
    heroTitulo: 'Acompañamiento psicológico',
    heroResaltado: 'cercano',
    heroCierre: 'y a tu alcance.',
    heroTexto:
      'Ofrecemos procesos terapéuticos con cuotas que se ajustan a cada situación, con profesionales con cédula y un trato respetuoso desde el primer mensaje.',
    misionTitulo: 'Atención profesional con cuotas justas.',
    misionTexto:
      'Somos una organización sin fines de lucro. Lo que recibimos se usa para sostener la operación, formar al equipo y abrir más lugares con cuota gratuita.',
    misionPuntos: [
      'Confidencialidad y trato respetuoso en cada sesión.',
      'Terapeutxs con cédula profesional y formación continua.',
      'Procesos individuales que siguen tu propio ritmo.',
    ],
    servicios: [
      { titulo: 'Ansiedad', desc: 'Herramientas para reconocer y regular la ansiedad en el día a día.' },
      { titulo: 'Duelo', desc: 'Acompañamiento para atravesar pérdidas con calma y apoyo.' },
      { titulo: 'Estado de ánimo', desc: 'Atención cuidadosa cuando el ánimo baja y cuesta salir adelante.' },
      { titulo: 'Consumo de sustancias', desc: 'Acompañamiento sin juicios para reducir o dejar el consumo.' },
      { titulo: 'Terapia cognitivo-conductual', desc: 'Un enfoque práctico y con respaldo en la investigación.' },
      { titulo: 'Atención general', desc: 'Procesos terapéuticos según lo que necesites trabajar.' },
    ],
  },
  sugerido: { duracionSesionMin: 50, repartoConOrganizacion: true, donativos: true },
}

const PSICOLOGIA: Nicho = {
  id: 'psicologia',
  nombre: 'Psicología',
  descripcion: 'Consultorio o clínica de psicología con una o varias personas terapeutas.',
  terminos: {
    persona: termino('paciente', 'pacientes'),
    profesional: termino('terapeuta', 'terapeutas'),
    sesion: termino('sesión', 'sesiones'),
    sala: termino('consultorio', 'consultorios'),
    organizacion: termino('clínica', 'clínicas'),
    nota: termino('nota clínica', 'notas clínicas'),
    expediente: termino('expediente', 'expedientes'),
    servicio: 'atención psicológica',
    proceso: 'proceso terapéutico',
    motivo: 'Motivo de consulta',
    credencial: 'Cédula profesional',
    tituloProfesionales: 'Terapeutas',
    todas: 'Todas las personas',
    bienvenida: 'Te damos la bienvenida',
  },
  estados: ESTADOS_SALUD,
  sitio: {
    tagline: 'Atención psicológica profesional y cercana',
    descripcion: 'Clínica de psicología con terapia individual, de pareja y familiar, presencial o en línea.',
    etiqueta: 'Clínica de psicología',
    heroTitulo: 'Terapia psicológica',
    heroResaltado: 'profesional y cercana',
    heroCierre: 'a tu ritmo.',
    heroTexto:
      'Acompañamos procesos terapéuticos con profesionales con cédula, en consulta presencial o en línea, con horarios flexibles.',
    misionTitulo: 'Un lugar seguro para hablar.',
    misionTexto:
      'Trabajamos con un enfoque ético y basado en evidencia. Cada proceso se adapta a la historia y los objetivos de cada paciente.',
    misionPuntos: [
      'Confidencialidad y trato libre de juicios.',
      'Terapeutas con cédula profesional y supervisión continua.',
      'Modalidad presencial o por videollamada.',
    ],
    servicios: [
      { titulo: 'Ansiedad', desc: 'Herramientas para entender y regular la ansiedad.' },
      { titulo: 'Depresión', desc: 'Acompañamiento cuidadoso para recuperar bienestar.' },
      { titulo: 'Duelo', desc: 'Un espacio para transitar pérdidas.' },
      { titulo: 'Pareja', desc: 'Comunicación, acuerdos y resolución de conflictos.' },
      { titulo: 'TCC', desc: 'Terapia cognitivo-conductual basada en evidencia.' },
      { titulo: 'Atención general', desc: 'Procesos a tu ritmo, según lo que necesites.' },
    ],
  },
  sugerido: { duracionSesionMin: 50, repartoConOrganizacion: true, donativos: false },
}

const NUTRICION: Nicho = {
  id: 'nutricion',
  nombre: 'Nutrición',
  descripcion: 'Consulta de nutrición: planes de alimentación, seguimiento y medidas.',
  terminos: {
    persona: termino('paciente', 'pacientes'),
    profesional: termino('especialista', 'especialistas'),
    sesion: termino('consulta', 'consultas'),
    sala: termino('consultorio', 'consultorios'),
    organizacion: termino('práctica', 'prácticas'),
    nota: termino('nota de seguimiento', 'notas de seguimiento'),
    expediente: termino('expediente', 'expedientes'),
    servicio: 'atención nutricional',
    proceso: 'plan de alimentación',
    motivo: 'Motivo de consulta',
    credencial: 'Cédula profesional',
    tituloProfesionales: 'Especialistas',
    todas: 'Todas las personas',
    bienvenida: 'Te damos la bienvenida',
  },
  estados: ESTADOS_SALUD,
  sitio: {
    tagline: 'Nutrición personalizada y sin dietas milagro',
    descripcion: 'Consulta de nutrición con planes de alimentación personalizados y seguimiento cercano.',
    etiqueta: 'Consulta de nutrición',
    heroTitulo: 'Nutrición',
    heroResaltado: 'personalizada y realista',
    heroCierre: 'para tu día a día.',
    heroTexto:
      'Diseñamos un plan de alimentación a tu medida y te acompañamos con consultas de seguimiento para que el cambio se sostenga.',
    misionTitulo: 'Comer bien sin complicarte.',
    misionTexto:
      'Partimos de tus hábitos, tus gustos y tu presupuesto. Nada de dietas milagro: cambios que puedes mantener.',
    misionPuntos: [
      'Especialistas con cédula profesional.',
      'Planes adaptados a tus gustos, horarios y presupuesto.',
      'Seguimiento de medidas y progreso en cada consulta.',
    ],
    servicios: [
      { titulo: 'Control de peso', desc: 'Planes sostenibles para bajar, subir o mantener peso.' },
      { titulo: 'Nutrición deportiva', desc: 'Alimentación para rendir y recuperarte mejor.' },
      { titulo: 'Enfermedades crónicas', desc: 'Apoyo en diabetes, hipertensión y colesterol.' },
      { titulo: 'Embarazo y lactancia', desc: 'Alimentación segura en cada etapa.' },
      { titulo: 'Alimentación vegetal', desc: 'Planes completos sin productos de origen animal.' },
      { titulo: 'Consulta general', desc: 'Orientación para mejorar tus hábitos.' },
    ],
  },
  sugerido: { duracionSesionMin: 45, repartoConOrganizacion: false, donativos: false },
}

const FISIOTERAPIA: Nicho = {
  id: 'fisioterapia',
  nombre: 'Fisioterapia',
  descripcion: 'Clínica de fisioterapia y rehabilitación con varias salas y fisioterapeutas.',
  terminos: {
    persona: termino('paciente', 'pacientes'),
    profesional: termino('fisioterapeuta', 'fisioterapeutas'),
    sesion: termino('sesión', 'sesiones'),
    sala: termino('sala', 'salas'),
    organizacion: termino('clínica', 'clínicas'),
    nota: termino('nota de evolución', 'notas de evolución'),
    expediente: termino('expediente', 'expedientes'),
    servicio: 'fisioterapia y rehabilitación',
    proceso: 'tratamiento',
    motivo: 'Motivo de consulta',
    credencial: 'Cédula profesional',
    tituloProfesionales: 'Fisioterapeutas',
    todas: 'Todas las personas',
    bienvenida: 'Te damos la bienvenida',
  },
  estados: ESTADOS_SALUD,
  sitio: {
    tagline: 'Fisioterapia y rehabilitación cerca de ti',
    descripcion: 'Clínica de fisioterapia: rehabilitación de lesiones, dolor crónico y recuperación postoperatoria.',
    etiqueta: 'Clínica de fisioterapia',
    heroTitulo: 'Fisioterapia',
    heroResaltado: 'para volver a moverte',
    heroCierre: 'sin dolor.',
    heroTexto:
      'Evaluamos tu caso, armamos un tratamiento a tu medida y te acompañamos sesión a sesión hasta tu recuperación.',
    misionTitulo: 'Recuperación con seguimiento.',
    misionTexto:
      'Cada tratamiento empieza con una valoración y se ajusta según tu evolución. Te explicamos cada paso y te damos ejercicios para casa.',
    misionPuntos: [
      'Fisioterapeutas con cédula profesional.',
      'Valoración inicial y notas de evolución en cada sesión.',
      'Ejercicios para continuar en casa.',
    ],
    servicios: [
      { titulo: 'Lesiones deportivas', desc: 'Rehabilitación para volver a entrenar con seguridad.' },
      { titulo: 'Dolor de espalda', desc: 'Tratamiento de dolor lumbar, cervical y postural.' },
      { titulo: 'Postoperatorio', desc: 'Recuperación después de cirugías.' },
      { titulo: 'Neurológica', desc: 'Rehabilitación tras eventos neurológicos.' },
      { titulo: 'Adultos mayores', desc: 'Movilidad, equilibrio y prevención de caídas.' },
      { titulo: 'Valoración general', desc: 'Revisión inicial y plan de tratamiento.' },
    ],
  },
  sugerido: { duracionSesionMin: 60, repartoConOrganizacion: true, donativos: false },
}

const TUTORIAS: Nicho = {
  id: 'tutorias',
  nombre: 'Tutorías y clases',
  descripcion: 'Academia o centro de tutorías con docentes, aulas y clases por persona.',
  terminos: {
    persona: termino('estudiante', 'estudiantes'),
    profesional: termino('docente', 'docentes'),
    sesion: termino('clase', 'clases'),
    sala: termino('aula', 'aulas'),
    organizacion: termino('academia', 'academias'),
    nota: termino('nota de avance', 'notas de avance'),
    expediente: termino('ficha', 'fichas'),
    servicio: 'tutorías y regularización',
    proceso: 'plan de estudio',
    motivo: 'Objetivo de aprendizaje',
    credencial: 'Título o certificación',
    tituloProfesionales: 'Docentes',
    todas: 'Todas las personas',
    bienvenida: 'Te damos la bienvenida',
  },
  estados: {
    active: 'En curso',
    paused: 'En pausa',
    discharged: 'Concluyó',
    archived: 'En archivo',
    solicitudAlta: 'Cierre de plan de estudio',
    accionAlta: 'cierre',
  },
  sitio: {
    tagline: 'Clases personalizadas a tu ritmo',
    descripcion: 'Academia de tutorías: regularización, preparación de exámenes e idiomas, presencial o en línea.',
    etiqueta: 'Academia',
    heroTitulo: 'Clases',
    heroResaltado: 'personalizadas',
    heroCierre: 'que sí se entienden.',
    heroTexto:
      'Armamos un plan de estudio según tu objetivo y te asignamos docente. Clases presenciales o en línea, en el horario que te acomode.',
    misionTitulo: 'Aprender con acompañamiento.',
    misionTexto:
      'Cada estudiante tiene un plan con metas claras y notas de avance después de cada clase, para que se vea el progreso.',
    misionPuntos: [
      'Docentes con experiencia en cada materia.',
      'Notas de avance después de cada clase.',
      'Grupos pequeños o clases individuales.',
    ],
    servicios: [
      { titulo: 'Matemáticas', desc: 'Desde aritmética hasta cálculo.' },
      { titulo: 'Idiomas', desc: 'Conversación, gramática y preparación de certificaciones.' },
      { titulo: 'Exámenes de admisión', desc: 'Preparación para bachillerato y universidad.' },
      { titulo: 'Regularización', desc: 'Apoyo para ponerse al corriente en la escuela.' },
      { titulo: 'Ciencias', desc: 'Física, química y biología con práctica guiada.' },
      { titulo: 'Técnicas de estudio', desc: 'Organización, lectura y memoria.' },
    ],
  },
  sugerido: { duracionSesionMin: 60, repartoConOrganizacion: true, donativos: false },
}

const COACHING: Nicho = {
  id: 'coaching',
  nombre: 'Coaching',
  descripcion: 'Práctica de coaching personal o profesional con sesiones individuales.',
  terminos: {
    persona: termino('cliente', 'clientes'),
    profesional: termino('coach', 'coaches'),
    sesion: termino('sesión', 'sesiones'),
    sala: termino('sala', 'salas'),
    organizacion: termino('práctica', 'prácticas'),
    nota: termino('nota de seguimiento', 'notas de seguimiento'),
    expediente: termino('ficha', 'fichas'),
    servicio: 'coaching',
    proceso: 'proceso de coaching',
    motivo: 'Objetivo del proceso',
    credencial: 'Certificación',
    tituloProfesionales: 'Coaches',
    todas: 'Todas las personas',
    bienvenida: 'Te damos la bienvenida',
  },
  estados: {
    active: 'En curso',
    paused: 'En pausa',
    discharged: 'Concluyó',
    archived: 'En archivo',
    solicitudAlta: 'Cierre de proceso',
    accionAlta: 'cierre',
  },
  sitio: {
    tagline: 'Coaching para avanzar con claridad',
    descripcion: 'Sesiones de coaching personal y profesional para definir metas y sostener el cambio.',
    etiqueta: 'Coaching',
    heroTitulo: 'Coaching',
    heroResaltado: 'con objetivos claros',
    heroCierre: 'y seguimiento real.',
    heroTexto:
      'Definimos juntos tu objetivo, armamos un plan de acción y lo revisamos sesión a sesión.',
    misionTitulo: 'Del objetivo a la acción.',
    misionTexto:
      'Cada proceso empieza con una sesión de diagnóstico. Después acordamos frecuencia, metas y forma de medir el avance.',
    misionPuntos: [
      'Coaches con certificación.',
      'Notas de seguimiento y tareas entre sesiones.',
      'Sesiones presenciales o por videollamada.',
    ],
    servicios: [
      { titulo: 'Carrera', desc: 'Cambio de trabajo, ascensos y entrevistas.' },
      { titulo: 'Liderazgo', desc: 'Gestión de equipos y comunicación.' },
      { titulo: 'Emprendimiento', desc: 'Prioridades, metas y hábitos para tu negocio.' },
      { titulo: 'Productividad', desc: 'Organización del tiempo y la energía.' },
      { titulo: 'Vida personal', desc: 'Metas personales y equilibrio.' },
      { titulo: 'Sesión de diagnóstico', desc: 'Primera sesión para definir el objetivo.' },
    ],
  },
  sugerido: { duracionSesionMin: 60, repartoConOrganizacion: false, donativos: false },
}

const GENERICO: Nicho = {
  id: 'generico',
  nombre: 'Genérico',
  descripcion: 'Cualquier práctica con citas y cuotas por persona. Palabras neutras: cliente, profesional, sesión, sala.',
  terminos: {
    persona: termino('cliente', 'clientes'),
    profesional: termino('profesional', 'profesionales'),
    sesion: termino('sesión', 'sesiones'),
    sala: termino('sala', 'salas'),
    organizacion: termino('organización', 'organizaciones'),
    nota: termino('nota de seguimiento', 'notas de seguimiento'),
    expediente: termino('expediente', 'expedientes'),
    servicio: 'atención profesional',
    proceso: 'proceso',
    motivo: 'Motivo de la solicitud',
    credencial: 'Cédula o certificación',
    tituloProfesionales: 'Profesionales',
    todas: 'Todas las personas',
    bienvenida: 'Te damos la bienvenida',
  },
  estados: {
    active: 'En curso',
    paused: 'En pausa',
    discharged: 'Concluyó',
    archived: 'En archivo',
    solicitudAlta: 'Cierre de atención',
    accionAlta: 'cierre',
  },
  sitio: {
    tagline: 'Agenda tu sesión con profesionales de confianza',
    descripcion: 'Atención profesional por cita, con cuotas claras y seguimiento en cada sesión.',
    etiqueta: 'Atención por cita',
    heroTitulo: 'Atención profesional',
    heroResaltado: 'clara y cercana',
    heroCierre: 'cuando la necesitas.',
    heroTexto:
      'Agenda por WhatsApp, conoce tu cuota y empieza. Damos seguimiento a cada sesión para que veas tu avance.',
    misionTitulo: 'Atención con seguimiento.',
    misionTexto:
      'Cada persona tiene un registro con su historial y notas de seguimiento, para que la atención sea continua aunque cambie el horario.',
    misionPuntos: [
      'Profesionales con experiencia comprobable.',
      'Cuotas claras desde el primer contacto.',
      'Atención presencial o en línea.',
    ],
    servicios: [
      { titulo: 'Primera sesión', desc: 'Conocemos tu caso y definimos un plan.' },
      { titulo: 'Seguimiento', desc: 'Sesiones periódicas para avanzar.' },
      { titulo: 'En línea', desc: 'Atención por videollamada desde donde estés.' },
      { titulo: 'Presencial', desc: 'Atención en nuestras instalaciones.' },
      { titulo: 'Cuotas accesibles', desc: 'Cuotas que se ajustan a cada situación.' },
      { titulo: 'Atención general', desc: 'Orientación según lo que necesites.' },
    ],
  },
  sugerido: { duracionSesionMin: 60, repartoConOrganizacion: true, donativos: false },
}

/** Todos los presets, por id. */
export const PRESETS: Record<NichoId, Nicho> = {
  'psicologia-comunitaria': PSICOLOGIA_COMUNITARIA,
  psicologia: PSICOLOGIA,
  nutricion: NUTRICION,
  fisioterapia: FISIOTERAPIA,
  tutorias: TUTORIAS,
  coaching: COACHING,
  generico: GENERICO,
}

/** Lista para mostrar en pantallas de configuración o instalación. */
export const NICHOS: Array<{ id: NichoId; nombre: string; descripcion: string }> =
  Object.values(PRESETS).map((n) => ({ id: n.id, nombre: n.nombre, descripcion: n.descripcion }))

/**
 * Elige el preset según el texto recibido. Se separa en una función para
 * poder probarla sin variables de entorno.
 */
export function elegirNicho(valor: string | undefined): Nicho {
  const id = (valor ?? '').trim()
  if (id === '') return GENERICO
  // hasOwnProperty evita que valores como "toString" pasen como válidos
  if (Object.prototype.hasOwnProperty.call(PRESETS, id)) return PRESETS[id as NichoId]
  console.warn(`NEXT_PUBLIC_NICHO="${id}" no existe; se usa "generico". Valores válidos: ${Object.keys(PRESETS).join(', ')}`)
  return GENERICO
}

/**
 * Preset activo. Se escribe `process.env.NEXT_PUBLIC_NICHO` literal porque
 * Next solo sustituye las variables NEXT_PUBLIC_* escritas así (no con
 * process.env[nombre]); de otro modo el navegador no las vería.
 */
export const NICHO: Nicho = elegirNicho(process.env.NEXT_PUBLIC_NICHO)

/**
 * Atajo: palabras del preset activo, EN ESPAÑOL. Para lo que se guarda o es
 * interno (nombres de archivo, instrucciones del asistente). En pantalla usa
 * las variables del traductor: t('Agregar {persona}').
 */
export const T = NICHO.terminos

/** Convierte cada texto en Texto: así TypeScript no deja pintarlo sin t(). */
type SinTraducir<T> = T extends string ? Texto : { [K in keyof T]: SinTraducir<T[K]> }

/** Textos del sitio público del preset activo, para pintarlos con t(SITIO.heroTexto). */
export const SITIO = NICHO.sitio as unknown as SinTraducir<Nicho['sitio']>

/**
 * Título de inicio como una sola frase, para que cada idioma ponga la parte
 * resaltada donde le toque: "Terapia <1>cercana</1> a tu ritmo."
 */
export function fraseInicio(nicho: Nicho): string {
  const { heroTitulo, heroResaltado, heroCierre } = nicho.sitio
  return `${heroTitulo} <1>${heroResaltado}</1> ${heroCierre}`
}

/** La misma frase sin el cierre: la que cabe en la vista previa de Apariencia. */
export function fraseInicioCorta(nicho: Nicho): string {
  return `${nicho.sitio.heroTitulo} <1>${nicho.sitio.heroResaltado}</1>`
}
