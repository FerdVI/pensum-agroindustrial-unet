import type { CourseArea, CourseDefinition, CurriculumMetadata } from '../types/academic';

export const AREA_META: Record<
  CourseArea,
  { label: string; short: string; color: string; colorDark: string; bgLight: string; bgDark: string }
> = {
  basicas: {
    label: 'Ciencias Básicas y Computación',
    short: 'Básicas',
    color: '#0F4C64',
    colorDark: '#7DD3FC',
    bgLight: 'rgba(15, 76, 100, 0.10)',
    bgDark: 'rgba(56, 189, 248, 0.16)',
  },
  'quimica-bio': {
    label: 'Química, Biología y Microbiología',
    short: 'Quím. y Bio',
    color: '#0B703D',
    colorDark: '#6EE7B7',
    bgLight: 'rgba(14, 138, 75, 0.11)',
    bgDark: 'rgba(52, 211, 153, 0.16)',
  },
  agroindustrial: {
    label: 'Tecnología Agroindustrial',
    short: 'Agroindustrial',
    color: '#9A6300',
    colorDark: '#FCD34D',
    bgLight: 'rgba(242, 169, 0, 0.15)',
    bgDark: 'rgba(251, 191, 36, 0.17)',
  },
  procesos: {
    label: 'Operaciones y Procesos',
    short: 'Procesos',
    color: '#0369A1',
    colorDark: '#7DD3FC',
    bgLight: 'rgba(2, 132, 199, 0.11)',
    bgDark: 'rgba(56, 189, 248, 0.16)',
  },
  gestion: {
    label: 'Economía, Gerencia y Calidad',
    short: 'Gestión',
    color: '#6D28D9',
    colorDark: '#C4B5FD',
    bgLight: 'rgba(124, 58, 237, 0.10)',
    bgDark: 'rgba(167, 139, 250, 0.17)',
  },
  humanistica: {
    label: 'Formación Socio-Humanística e Idiomas',
    short: 'Humanística',
    color: '#0F766E',
    colorDark: '#5EEAD4',
    bgLight: 'rgba(13, 148, 136, 0.11)',
    bgDark: 'rgba(45, 212, 191, 0.16)',
  },
  comunitario: {
    label: 'Servicio Comunitario',
    short: 'Comunitario',
    color: '#475569',
    colorDark: '#CBD5E1',
    bgLight: 'rgba(100, 116, 139, 0.12)',
    bgDark: 'rgba(148, 163, 184, 0.18)',
  },
  electiva: {
    label: 'Electivas Profesionales',
    short: 'Electiva',
    color: '#B45309',
    colorDark: '#FDBA74',
    bgLight: 'rgba(194, 65, 12, 0.11)',
    bgDark: 'rgba(251, 146, 60, 0.17)',
  },
  tap: {
    label: 'Trabajo de Aplicación Profesional',
    short: 'TAP',
    color: '#15803D',
    colorDark: '#86EFAC',
    bgLight: 'rgba(21, 128, 61, 0.12)',
    bgDark: 'rgba(74, 222, 128, 0.17)',
  },
};

export const ROMAN_SEMESTERS = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'] as const;

export const SEMESTER_COLORS: Record<number, string> = {
  1: '#0F4C64',
  2: '#146C78',
  3: '#0D8A73',
  4: '#0E8A4B',
  5: '#4D9A2A',
  6: '#B88A00',
  7: '#D97706',
  8: '#C2571A',
  9: '#9A3412',
  10: '#166534',
  0: '#7C3AED',
};

export const CURRICULUM_META: CurriculumMetadata = {
  careerName: 'Ingeniería Agroindustrial',
  shortName: 'Agroindustrial',
  university: 'Universidad Nacional Experimental del Táchira (UNET)',
  organization: 'Centro de Estudiantes de Ingeniería Agroindustrial',
  totalUC: 160,
  courseUC: 148, // 140 U.C. obligatorias + 8 U.C. electivas (4 x 2 U.C.)
  tapUC: 12,
  electivesRequired: 4,
  electiveUC: 2,
  electiveSemesters: [7, 8, 9],
  tapTesisMinPct: 80,
  unetPassingGrade: 5,
  unetRiskIndexThreshold: 5.1,
};

/**
 * Pensum de Ingeniería Agroindustrial — UNET.
 */
export const RAW_COURSES: CourseDefinition[] = [
  // ==================== SEMESTRE I (14 U.C.) ====================
  { code: '0413104T', name: 'Computación Aplicada', semester: 1, uc: 2, area: 'basicas' },
  { code: '0644103T', name: 'Dibujo I', semester: 1, uc: 3, area: 'basicas' },
  { code: '0826101T', name: 'Matemática I', semester: 1, uc: 4, area: 'basicas' },
  { code: '1023111T', name: 'Lenguaje y Comunicación', semester: 1, uc: 2, area: 'humanistica' },
  { code: '1032109T', name: 'Efectividad Personal', semester: 1, uc: 1, area: 'humanistica' },
  { code: '1413101T', name: 'Introducción a la Ingeniería Agroindustrial', semester: 1, uc: 2, area: 'agroindustrial' },

  // ==================== SEMESTRE II (17 U.C.) ====================
  { code: '0342105T', name: 'Biología', semester: 2, uc: 1, area: 'quimica-bio' },
  { code: '0343106L', name: 'Laboratorio de Biología', semester: 2, uc: 1, area: 'quimica-bio', isLab: true },
  { code: '0516202T', name: 'Agroecología', semester: 2, uc: 4, area: 'agroindustrial' },
  { code: '0826201T', name: 'Matemática II', semester: 2, uc: 4, area: 'basicas' },
  { code: '0912202L', name: 'Laboratorio de Química General I', semester: 2, uc: 1, area: 'quimica-bio', isLab: true },
  { code: '0914201T', name: 'Química General I', semester: 2, uc: 3, area: 'quimica-bio' },
  { code: '1012207T', name: 'Ciencia y Sociedad I', semester: 2, uc: 1, area: 'humanistica' },
  { code: '1023202T', name: 'Inglés I', semester: 2, uc: 2, area: 'humanistica' },

  // ==================== SEMESTRE III (15 U.C.) ====================
  { code: '0826301T', name: 'Matemática III', semester: 3, uc: 4, area: 'basicas' },
  { code: '0842204L', name: 'Laboratorio de Física I', semester: 3, uc: 1, area: 'basicas', isLab: true },
  { code: '0846203T', name: 'Física I', semester: 3, uc: 4, area: 'basicas' },
  { code: '0923401T', name: 'Química Orgánica', semester: 3, uc: 2, area: 'quimica-bio' },
  { code: '0923402L', name: 'Laboratorio de Química Orgánica', semester: 3, uc: 1, area: 'quimica-bio', isLab: true },
  { code: '1023302T', name: 'Inglés II', semester: 3, uc: 2, area: 'humanistica' },
  { code: '1032301T', name: 'Necesidades, Valores y Proyectos de Vida', semester: 3, uc: 1, area: 'humanistica' },

  // ==================== SEMESTRE IV (18 U.C.) ====================
  { code: '0834402T', name: 'Estadística', semester: 4, uc: 3, area: 'basicas' },
  { code: '0842303L', name: 'Laboratorio de Física II', semester: 4, uc: 1, area: 'basicas', isLab: true },
  { code: '0846302T', name: 'Física II', semester: 4, uc: 4, area: 'basicas' },
  { code: '0923502L', name: 'Laboratorio de Bioquímica', semester: 4, uc: 1, area: 'quimica-bio', isLab: true },
  { code: '0924501T', name: 'Bioquímica', semester: 4, uc: 3, area: 'quimica-bio' },
  { code: '1414401T', name: 'Contaminación Ambiental', semester: 4, uc: 3, area: 'agroindustrial' },
  { code: '1425402T', name: 'Materias Primas Agropecuarias', semester: 4, uc: 3, area: 'agroindustrial' },

  // ==================== SEMESTRE V (16 U.C. + Serv. Comunitario) ====================
  { code: '0333607T', name: 'Microbiología General', semester: 5, uc: 2, area: 'quimica-bio' },
  { code: '0333608L', name: 'Laboratorio de Microbiología General', semester: 5, uc: 1, area: 'quimica-bio', isLab: true },
  { code: '0624513T', name: 'Termodinámica', semester: 5, uc: 3, area: 'procesos' },
  { code: '0923503T', name: 'Química Analítica', semester: 5, uc: 2, area: 'quimica-bio' },
  { code: '0923504L', name: 'Laboratorio de Química Analítica', semester: 5, uc: 1, area: 'quimica-bio', isLab: true },
  { code: '1013401T', name: 'Economía', semester: 5, uc: 2, area: 'gestion' },
  { code: '1423502T', name: 'Procesos Agrícolas y Medio Social', semester: 5, uc: 2, area: 'agroindustrial' },
  { code: '1425501T', name: 'Fisiología de Postcosecha', semester: 5, uc: 3, area: 'agroindustrial' },
  { code: '1000001T', name: 'Seminario de Servicio Comunitario', semester: 5, uc: 0, area: 'comunitario', isExtra: true },
  { code: '1000002T', name: 'Proyecto de Servicio Comunitario', semester: 5, uc: 0, area: 'comunitario', isExtra: true },

  // ==================== SEMESTRE VI (16 U.C.) ====================
  { code: '0134805T', name: 'Ingeniería Económica', semester: 6, uc: 3, area: 'gestion' },
  { code: '0333703T', name: 'Microbiología Aplicada', semester: 6, uc: 2, area: 'quimica-bio' },
  { code: '0333704L', name: 'Laboratorio de Microbiología Aplicada', semester: 6, uc: 1, area: 'quimica-bio', isLab: true },
  { code: '1012703T', name: 'Ciencia y Sociedad II', semester: 6, uc: 1, area: 'humanistica' },
  { code: '1032402T', name: 'Gerencia Personal, Contexto y Proyecto Organizacional', semester: 6, uc: 1, area: 'humanistica' },
  { code: '1413601T', name: 'Nutrición Aplicada', semester: 6, uc: 2, area: 'agroindustrial' },
  { code: '1415603T', name: 'Tratamientos de Aguas', semester: 6, uc: 3, area: 'procesos' },
  { code: '1425602T', name: 'Operaciones Unitarias I', semester: 6, uc: 3, area: 'procesos' },

  // ==================== SEMESTRE VII (13 U.C. + 1 Electiva + Serv. Com.) ====================
  { code: '1013308T', name: 'Metodología de la Investigación', semester: 7, uc: 2, area: 'humanistica' },
  { code: '1415701T', name: 'Tecnología de Cereales, Oleaginosas y Leguminosas', semester: 7, uc: 3, area: 'agroindustrial' },
  { code: '1415703T', name: 'Procesamiento Agroindustrial I', semester: 7, uc: 3, area: 'procesos' },
  { code: '1423702T', name: 'Química de los Alimentos', semester: 7, uc: 2, area: 'quimica-bio' },
  { code: '1425704T', name: 'Operaciones Unitarias II', semester: 7, uc: 3, area: 'procesos' },
  { code: '1000003T', name: 'Servicio Comunitario', semester: 7, uc: 0, area: 'comunitario', isExtra: true },

  // ==================== SEMESTRE VIII (13 U.C. + 1 Electiva) ====================
  { code: '1032601T', name: 'Legislación, Valores y Proyecto de País', semester: 8, uc: 1, area: 'humanistica' },
  { code: '1414802T', name: 'Control de Calidad de Alimentos', semester: 8, uc: 3, area: 'gestion' },
  { code: '1415803T', name: 'Análisis Instrumental', semester: 8, uc: 3, area: 'quimica-bio' },
  { code: '1415804T', name: 'Procesamiento Agroindustrial II', semester: 8, uc: 3, area: 'procesos' },
  { code: '1425801T', name: 'Tecnología de Frutas y Hortalizas', semester: 8, uc: 3, area: 'agroindustrial' },

  // ==================== SEMESTRE IX (18 U.C. + 2 Electivas) ====================
  { code: '0124601T', name: 'Organización', semester: 9, uc: 3, area: 'gestion' },
  { code: '0124702T', name: 'Mercadotecnia', semester: 9, uc: 3, area: 'gestion' },
  { code: '1414903T', name: 'Seguridad e Higiene Agroindustrial', semester: 9, uc: 3, area: 'gestion' },
  { code: '1415904T', name: 'Plantas Agroindustriales', semester: 9, uc: 3, area: 'procesos' },
  { code: '1425901T', name: 'Tecnología de Productos Lácteos', semester: 9, uc: 3, area: 'agroindustrial' },
  { code: '1425902T', name: 'Tecnología de Productos Cárnicos', semester: 9, uc: 3, area: 'agroindustrial' },

  // ==================== ELECTIVAS (8 U.C. requeridas: 1 en VII, 1 en VIII, 2 en IX) ====================
  { code: '1413705T', name: 'Evaluación Sensorial de los Alimentos', semester: 7, uc: 2, area: 'electiva', isElective: true },
  { code: '1423805T', name: 'Investigación y Desarrollo de Nuevos Productos', semester: 8, uc: 2, area: 'electiva', isElective: true },
  { code: '0123611T', name: 'Empaquetecnia', semester: 9, uc: 2, area: 'electiva', isElective: true },
  { code: '1413905T', name: 'Tecnología de Azúcares', semester: 9, uc: 2, area: 'electiva', isElective: true },

  // ==================== SEMESTRE X (TAP: 12 U.C., elegir modalidad) ====================
  {
    code: '1400001T',
    name: 'Trabajo de Aplicación Profesional (Proyecto Especial de Grado)',
    semester: 10,
    uc: 12,
    area: 'tap',
    isTap: true,
    tapModality: 'tesis',
  },
  {
    code: '1400002T',
    name: 'Trabajo de Aplicación Profesional (Pasantías Profesional)',
    semester: 10,
    uc: 12,
    area: 'tap',
    isTap: true,
    tapModality: 'pasantias',
  },
];
