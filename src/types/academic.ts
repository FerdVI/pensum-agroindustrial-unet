export type CourseArea =
  | 'basicas'
  | 'quimica-bio'
  | 'agroindustrial'
  | 'procesos'
  | 'gestion'
  | 'humanistica'
  | 'comunitario'
  | 'electiva'
  | 'tap';

export interface PrerequisiteRule {
  /** Códigos de materias que deben estar APROBADAS antes de inscribir */
  pre?: string[];
  /** Códigos de materias correquisito (aprobadas o inscritas simultáneamente) */
  co?: string[];
  /** Mínimo de Unidades de Crédito (U.C.) aprobadas */
  minUC?: number;
  /** Porcentaje mínimo del total de U.C. de la carrera */
  minPct?: number;
}

export interface CourseHours {
  /** Horas de teoría semanales */
  t: number;
  /** Horas de práctica semanales */
  p: number;
  /** Horas de laboratorio semanales */
  l: number;
}

export interface CourseDefinition {
  code: string;
  name: string;
  semester: number;
  uc: number;
  area: CourseArea;
  isLab?: boolean;
  isElective?: boolean;
  /** Hitos de 0 U.C. como Servicio Comunitario que no ocupan cupo de materias con U.C. */
  isExtra?: boolean;
  isTap?: boolean;
  tapModality?: 'tesis' | 'pasantias';
  hours?: CourseHours;
}

export interface Course extends CourseDefinition {
  pre: string[];
  co: string[];
  minUC?: number;
  minPct?: number;
}

export type CourseStatus = 'approved' | 'enrolled' | 'available' | 'locked';

export interface EvaluationItem {
  id: string;
  label: string;
  weight: number | '';
  score: number | '';
}

export interface CourseGradesState {
  evaluations: EvaluationItem[];
  goal: number; // 5..9
}

export interface AcademicLimits {
  sem: { uc: number; maxCourses: number };
  int: { uc: number; maxCourses: number };
}

export type EnrollmentMode = 'sem' | 'int';
export type MarkAction = 'approved' | 'enrolled';
export type ThemeMode = 'light' | 'dark';

export interface CurriculumMetadata {
  careerName: string;
  shortName: string;
  university: string;
  organization: string;
  totalUC: number;
  courseUC: number;
  tapUC: number;
  electivesRequired: number;
  electiveUC: number;
  electiveSemesters: number[];
  tapTesisMinPct: number;
  unetPassingGrade: number;
  unetRiskIndexThreshold: number;
}
