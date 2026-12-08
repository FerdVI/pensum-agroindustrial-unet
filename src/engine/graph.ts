import { CURRICULUM_META, TAP_TESIS_MIN_UC, type ResolvedCurriculum } from '../data';
import type { Course, CourseStatus } from '../types/academic';

export interface CourseEvaluation {
  status: CourseStatus;
  missing: string[];
  pendingCoreqs: Course[];
}

export interface CurriculumGraph {
  /** Dependientes directos (materias que requieren esta por pre o co) */
  dependents: Record<string, string[]>;
  /** Cadena restante más larga hacia adelante considerando solo materias no aprobadas */
  dynamicChain: Record<string, number>;
  /** Longitud máxima de cadena restante en toda la carrera */
  maxChain: number;
  /** Cantidad de materias no aprobadas que desbloquea directa o indirectamente */
  unlockCount: Record<string, number>;
}

export function countApprovedElectives(
  curriculum: ResolvedCurriculum,
  approved: Set<string>,
  extraElectives = 0
): number {
  const real = curriculum.electives.filter((e) => approved.has(e.code)).length;
  return Math.min(CURRICULUM_META.electivesRequired, real + extraElectives);
}

export function calculateApprovedUC(
  curriculum: ResolvedCurriculum,
  approved: Set<string>,
  extraElectives = 0
): number {
  const coreUC = curriculum.core.reduce((sum, c) => sum + (approved.has(c.code) ? c.uc : 0), 0);
  const electUC = countApprovedElectives(curriculum, approved, extraElectives) * CURRICULUM_META.electiveUC;
  const tapApproved = curriculum.tap.some((t) => approved.has(t.code)) ? CURRICULUM_META.tapUC : 0;
  return coreUC + electUC + tapApproved;
}

/**
 * Requisitos directos faltantes (sin recursión infinita en correquisitos).
 */
function directMissing(
  course: Course,
  curriculum: ResolvedCurriculum,
  approved: Set<string>,
  currentUC: number
): string[] {
  const missing: string[] = [];
  for (const preCode of course.pre) {
    if (!approved.has(preCode)) {
      const target = curriculum.byCode[preCode];
      missing.push(target ? target.name : preCode);
    }
  }
  if (course.minUC && currentUC < course.minUC) {
    missing.push(`${course.minUC} U.C. aprobadas`);
  }
  if (course.minPct) {
    const needed = Math.ceil((CURRICULUM_META.totalUC * course.minPct) / 100);
    if (currentUC < needed) {
      missing.push(`${course.minPct}% de U.C. (${needed} U.C.)`);
    }
  }
  return missing;
}

/**
 * Evalúa si una materia está aprobada, inscrita, disponible o bloqueada,
 * validando prelaciones, U.C. mínimas y también que sus correquisitos no estén bloqueados.
 */
export function evaluateCourseStatus(
  course: Course,
  curriculum: ResolvedCurriculum,
  approved: Set<string>,
  enrolled: Set<string>,
  currentUC: number
): CourseEvaluation {
  if (approved.has(course.code)) {
    return { status: 'approved', missing: [], pendingCoreqs: [] };
  }
  if (enrolled.has(course.code)) {
    return { status: 'enrolled', missing: [], pendingCoreqs: [] };
  }

  const missing = directMissing(course, curriculum, approved, currentUC);
  const pendingCoreqs: Course[] = [];

  for (const coCode of course.co) {
    if (approved.has(coCode)) continue;
    const coCourse = curriculum.byCode[coCode];
    if (!coCourse) continue;
    pendingCoreqs.push(coCourse);
    if (!enrolled.has(coCode)) {
      const coMissing = directMissing(coCourse, curriculum, approved, currentUC);
      if (coMissing.length > 0) {
        missing.push(`Correquisito bloqueado: ${coCourse.name}`);
      }
    }
  }

  if (missing.length > 0) {
    return { status: 'locked', missing, pendingCoreqs };
  }
  return { status: 'available', missing: [], pendingCoreqs };
}

/**
 * Construye el grafo de dependencias y calcula ruta crítica dinámica sobre las materias restantes.
 */
export function buildCurriculumGraph(
  curriculum: ResolvedCurriculum,
  approved: Set<string>
): CurriculumGraph {
  const dependents: Record<string, string[]> = {};
  const allNodes = [...curriculum.core, ...curriculum.electives];

  for (const c of allNodes) dependents[c.code] = [];
  for (const c of allNodes) {
    const refs = new Set([...c.pre, ...c.co]);
    for (const ref of refs) {
      if (dependents[ref]) dependents[ref].push(c.code);
    }
  }

  const memoChain: Record<string, number> = {};
  const visiting = new Set<string>();

  function computeChain(code: string): number {
    if (memoChain[code] !== undefined) return memoChain[code];
    if (visiting.has(code)) return 1; // guardia anti-ciclos
    visiting.add(code);

    const next = curriculum.core
      .filter((c) => !approved.has(c.code) && c.pre.includes(code))
      .map((c) => computeChain(c.code));

    visiting.delete(code);
    memoChain[code] = 1 + (next.length > 0 ? Math.max(...next) : 0);
    return memoChain[code];
  }

  let maxChain = 1;
  const dynamicChain: Record<string, number> = {};
  const unlockCount: Record<string, number> = {};

  for (const c of allNodes) {
    if (approved.has(c.code)) {
      dynamicChain[c.code] = 0;
      unlockCount[c.code] = 0;
      continue;
    }
    const ch = computeChain(c.code);
    dynamicChain[c.code] = ch;
    if (!c.isElective && ch > maxChain) maxChain = ch;

    unlockCount[c.code] = getTransitiveUnlocks(c.code, dependents, approved).size;
  }

  return { dependents, dynamicChain, maxChain, unlockCount };
}

export function getTransitiveUnlocks(
  code: string,
  dependents: Record<string, string[]>,
  approved?: Set<string>
): Set<string> {
  const seen = new Set<string>();
  const stack = [code];
  while (stack.length > 0) {
    const current = stack.pop()!;
    for (const dep of dependents[current] ?? []) {
      if (approved?.has(dep)) continue;
      if (!seen.has(dep)) {
        seen.add(dep);
        stack.push(dep);
      }
    }
  }
  return seen;
}

export function getTransitiveAncestors(
  code: string,
  curriculum: ResolvedCurriculum
): Set<string> {
  const seen = new Set<string>();
  const stack = [code];
  while (stack.length > 0) {
    const current = stack.pop()!;
    const course = curriculum.byCode[current];
    if (!course) continue;
    for (const ref of [...course.pre, ...course.co]) {
      if (!seen.has(ref)) {
        seen.add(ref);
        stack.push(ref);
      }
    }
  }
  return seen;
}

export function isCourseCritical(code: string, graph: CurriculumGraph): boolean {
  if (graph.maxChain < 2) return false;
  const len = graph.dynamicChain[code] ?? 0;
  return len >= Math.max(2, graph.maxChain - 1);
}

export interface ProgressSummary {
  approvedUC: number;
  enrolledUC: number;
  totalUC: number;
  completionPct: number;
  approvedCoreCount: number;
  totalCoreCount: number;
  approvedElectivesCount: number;
  requiredElectivesCount: number;
  availableCount: number;
  lockedCount: number;
  tesisEligible: boolean;
  tesisMissingUC: number;
  pasantiasEligible: boolean;
  pasantiasMissingUC: number;
  allCoursesCompleted: boolean;
}

export function computeProgressSummary(
  curriculum: ResolvedCurriculum,
  approved: Set<string>,
  enrolled: Set<string>
): ProgressSummary {
  const approvedUC = calculateApprovedUC(curriculum, approved);
  const enrolledUC = [...enrolled].reduce((sum, code) => sum + (curriculum.byCode[code]?.uc ?? 0), 0);
  const coreWithUC = curriculum.core.filter((c) => c.uc > 0);
  const approvedCoreCount = coreWithUC.filter((c) => approved.has(c.code)).length;
  const approvedElectivesCount = countApprovedElectives(curriculum, approved);

  let availableCount = 0;
  let lockedCount = 0;
  for (const c of curriculum.core) {
    const ev = evaluateCourseStatus(c, curriculum, approved, enrolled, approvedUC);
    if (ev.status === 'available') availableCount++;
    else if (ev.status === 'locked') lockedCount++;
  }

  const allCoursesCompleted =
    curriculum.core.every((c) => approved.has(c.code)) &&
    approvedElectivesCount >= CURRICULUM_META.electivesRequired;

  const tesisEligible = approvedUC >= TAP_TESIS_MIN_UC;
  const pasantiasEligible = allCoursesCompleted || approvedUC >= CURRICULUM_META.courseUC;

  return {
    approvedUC,
    enrolledUC,
    totalUC: CURRICULUM_META.totalUC,
    completionPct: Math.min(100, Math.round((approvedUC / CURRICULUM_META.totalUC) * 1000) / 10),
    approvedCoreCount,
    totalCoreCount: coreWithUC.length,
    approvedElectivesCount,
    requiredElectivesCount: CURRICULUM_META.electivesRequired,
    availableCount,
    lockedCount,
    tesisEligible,
    tesisMissingUC: Math.max(0, TAP_TESIS_MIN_UC - approvedUC),
    pasantiasEligible,
    pasantiasMissingUC: Math.max(0, CURRICULUM_META.courseUC - approvedUC),
    allCoursesCompleted,
  };
}
