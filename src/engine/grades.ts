import { CURRICULUM_META, type ResolvedCurriculum } from '../data';
import type { CourseGradesState, EvaluationItem } from '../types/academic';

/**
 * Tabla oficial de conversión de notas UNET (escala 1–100 a escala 1–9).
 * Compatible con CuantoMeFalta / normativa de Control de Estudios UNET.
 */
export const UNET_CONV_TABLE = [
  1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.1, 1.2, 1.3,
  1.4, 1.5, 1.6, 1.7, 1.8, 1.9, 2.0, 2.0, 2.1, 2.2,
  2.3, 2.4, 2.5, 2.6, 2.7, 2.8, 2.9, 3.0, 3.0, 3.1,
  3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9, 4.0, 4.0,
  4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 4.8, 4.9,
  5.0, 5.1, 5.2, 5.3, 5.3, 5.4, 5.5, 5.6, 5.7, 5.8,
  5.9, 6.0, 6.0, 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7,
  6.8, 6.9, 7.0, 7.0, 7.1, 7.2, 7.3, 7.4, 7.5, 7.6,
  7.7, 7.8, 7.9, 8.0, 8.0, 8.1, 8.2, 8.3, 8.4, 8.5,
  8.6, 8.7, 8.8, 8.9, 9.0, 9.0, 9.0, 9.0, 9.0, 9.0,
] as const;

const EPS = 1e-9;

export function convertUnetScore(score100: number): number {
  const rounded = Math.round(score100);
  if (rounded < 1) return 1.0;
  if (rounded > 100) return 9.0;
  return UNET_CONV_TABLE[rounded - 1];
}

export function createDefaultEvaluations(count = 4): EvaluationItem[] {
  const base = Math.floor(100 / count);
  const extra = 100 - base * count;
  return Array.from({ length: count }, (_, i) => ({
    id: `ev-${i + 1}`,
    label: `Parcial ${i + 1}`,
    weight: base + (i >= count - extra ? 1 : 0),
    score: '',
  }));
}

export function createDefaultCourseGrades(): CourseGradesState {
  return {
    evaluations: createDefaultEvaluations(4),
    goal: 5,
  };
}

function toNum(v: number | '' | null | undefined): number | null {
  if (v === '' || v === null || v === undefined) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

export interface GradeCalcResult {
  sumWeight: number;
  weightValid: boolean;
  evaluatedWeight: number;
  pendingWeight: number;
  accumulated: number;
  maxFinal: number;
  currentRoundedFinal: number;
  pendingCount: number;
  evaluatedCount: number;
  neededForGoal: (goal: number) => number | null;
}

export function calculateCourseGrade(evaluations: EvaluationItem[]): GradeCalcResult {
  const valid = evaluations.filter((e) => (toNum(e.weight) ?? 0) > 0);
  const sumWeight = valid.reduce((sum, e) => sum + (toNum(e.weight) ?? 0), 0);
  const done = valid.filter((e) => toNum(e.score) !== null);
  const pending = valid.filter((e) => toNum(e.score) === null);

  const evaluatedWeight = done.reduce((sum, e) => sum + (toNum(e.weight) ?? 0), 0);
  const pendingWeight = pending.reduce((sum, e) => sum + (toNum(e.weight) ?? 0), 0);

  const accumulated = done.reduce(
    (sum, e) => sum + ((toNum(e.weight) ?? 0) / 100) * convertUnetScore(toNum(e.score) ?? 1),
    0
  );

  const neededForGoal = (goal: number): number | null => {
    if (accumulated >= goal - 0.5 - EPS) return 0;
    if (pendingWeight <= 0) return null;
    for (let x = 1; x <= 100; x++) {
      if (accumulated + convertUnetScore(x) * (pendingWeight / 100) >= goal - 0.5 - EPS) {
        return x;
      }
    }
    return null;
  };

  const maxFinal = Math.min(9, Math.max(1, Math.floor(accumulated + 9 * (pendingWeight / 100) + 0.5 + EPS)));
  const currentRoundedFinal = Math.min(9, Math.max(1, Math.floor(accumulated + 0.5 + EPS)));

  return {
    sumWeight,
    weightValid: Math.abs(sumWeight - 100) < 0.01,
    evaluatedWeight,
    pendingWeight,
    accumulated,
    maxFinal,
    currentRoundedFinal,
    pendingCount: pending.length,
    evaluatedCount: done.length,
    neededForGoal,
  };
}

export interface AcademicIndexReport {
  /** Índice acumulado ponderado por U.C. (escala 1–9) */
  accumulatedIndex: number | null;
  /** Total de U.C. con nota registrada */
  gradedUC: number;
  /** Materias con nota registrada */
  gradedCoursesCount: number;
  /** Proyección del índice si se aprueban las materias inscritas con su nota estimada */
  projectedIndex: number | null;
  projectedSemesterIndex: number | null;
  projectedEnrolledUC: number;
  /** Estado respecto al mínimo UNET (5.10) y distinciones */
  standing: 'sin-datos' | 'riesgo' | 'regular' | 'destacado' | 'excelencia';
  /** Desglose de promedio por semestre (1..9) */
  bySemester: Array<{ semester: number; index: number; uc: number; count: number }>;
}

/**
 * Estima la nota esperada (1–9) de cada materia inscrita a partir de sus parciales registrados.
 * Fuente única de verdad compartida entre el Dashboard, la pestaña Notas y la tarjeta PNG.
 */
export function computeEnrolledExpectedGrades(
  curriculum: ResolvedCurriculum,
  enrolled: Set<string>,
  courseGrades: Record<string, CourseGradesState>
): Record<string, number> {
  const out: Record<string, number> = {};
  for (const code of enrolled) {
    const course = curriculum.byCode[code];
    const gState = courseGrades[code];
    if (!course || course.uc <= 0 || !gState) continue;
    const res = calculateCourseGrade(gState.evaluations);
    if (res.evaluatedWeight > 0) {
      out[code] =
        res.pendingWeight <= 0
          ? res.currentRoundedFinal
          : Math.min(gState.goal, res.maxFinal);
    }
  }
  return out;
}

/**
 * Calcula el Índice Académico Acumulado UNET:
 *   IRA = sum(UC_i * Nota_i) / sum(UC_i)
 * Además proyecta el impacto de las materias inscritas actualmente.
 */
export function calculateAcademicIndex(
  curriculum: ResolvedCurriculum,
  approved: Set<string>,
  enrolled: Set<string>,
  finalGrades: Record<string, number>,
  enrolledExpectedGrades: Record<string, number> = {}
): AcademicIndexReport {
  let weightedSum = 0;
  let gradedUC = 0;
  let gradedCoursesCount = 0;
  const semAgg: Record<number, { sum: number; uc: number; count: number }> = {};

  for (const code of approved) {
    const course = curriculum.byCode[code];
    const grade = finalGrades[code];
    if (!course || course.uc <= 0 || !grade || grade < 1 || grade > 9) continue;

    weightedSum += course.uc * grade;
    gradedUC += course.uc;
    gradedCoursesCount++;

    if (!semAgg[course.semester]) semAgg[course.semester] = { sum: 0, uc: 0, count: 0 };
    semAgg[course.semester].sum += course.uc * grade;
    semAgg[course.semester].uc += course.uc;
    semAgg[course.semester].count++;
  }

  const accumulatedIndex = gradedUC > 0 ? weightedSum / gradedUC : null;

  let semWeighted = 0;
  let semUC = 0;
  for (const code of enrolled) {
    const course = curriculum.byCode[code];
    const expected = enrolledExpectedGrades[code];
    if (!course || course.uc <= 0 || !expected || expected < 1 || expected > 9) continue;
    semWeighted += course.uc * expected;
    semUC += course.uc;
  }

  const projectedSemesterIndex = semUC > 0 ? semWeighted / semUC : null;
  const projectedIndex =
    gradedUC + semUC > 0 ? (weightedSum + semWeighted) / (gradedUC + semUC) : null;

  let standing: AcademicIndexReport['standing'] = 'sin-datos';
  if (accumulatedIndex !== null) {
    if (accumulatedIndex < CURRICULUM_META.unetRiskIndexThreshold) standing = 'riesgo';
    else if (accumulatedIndex >= 8.0) standing = 'excelencia';
    else if (accumulatedIndex >= 7.0) standing = 'destacado';
    else standing = 'regular';
  }

  const bySemester = Object.entries(semAgg)
    .map(([s, d]) => ({
      semester: Number(s),
      index: d.sum / d.uc,
      uc: d.uc,
      count: d.count,
    }))
    .sort((a, b) => a.semester - b.semester);

  return {
    accumulatedIndex,
    gradedUC,
    gradedCoursesCount,
    projectedIndex,
    projectedSemesterIndex,
    projectedEnrolledUC: semUC,
    standing,
    bySemester,
  };
}
