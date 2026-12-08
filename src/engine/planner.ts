import { CURRICULUM_META, type ResolvedCurriculum } from '../data';
import type { AcademicLimits, Course } from '../types/academic';
import {
  buildCurriculumGraph,
  calculateApprovedUC,
  countApprovedElectives,
  evaluateCourseStatus,
  isCourseCritical,
  type CurriculumGraph,
} from './graph';

export interface RecommendedItem {
  course: Course;
  isElectiveSlot?: boolean;
  electiveOptions?: Course[];
  isCritical: boolean;
  unlocks: number;
  pinned?: boolean;
}

export interface RecommendationResult {
  picked: RecommendedItem[];
  totalUC: number;
  countedCourses: number;
  candidates: Course[];
  eligibleElectives: Course[];
  pickedCodes: Set<string>;
  graph: CurriculumGraph;
}

export interface ProjectedTerm {
  label: string;
  isCurrent?: boolean;
  isIntensive?: boolean;
  items: RecommendedItem[];
  totalUC: number;
  countedCourses: number;
}

export interface GraduationProjection {
  terms: ProjectedTerm[];
  regularTermCount: number;
  intensiveTermCount: number;
  complete: boolean;
  semestersSavedByIntensive?: number;
}

export const DEFAULT_LIMITS: AcademicLimits = {
  sem: { uc: 20, maxCourses: 8 },
  int: { uc: 8, maxCourses: 2 },
};

/**
 * Motor inteligente de recomendación de inscripción.
 * Prioriza: materias fijadas por el estudiante -> ruta crítica dinámica ->
 * semestre más temprano -> mayor cantidad de materias desbloqueadas -> U.C.
 */
export function recommendCourses(
  curriculum: ResolvedCurriculum,
  approved: Set<string>,
  limits: { uc: number; maxCourses: number },
  excluded: Set<string> = new Set(),
  pinned: Set<string> = new Set(),
  extraElectives = 0
): RecommendationResult {
  const currentUC = calculateApprovedUC(curriculum, approved, extraElectives);
  const graph = buildCurriculumGraph(curriculum, approved);
  const emptyEnrolled = new Set<string>();

  const candidates = curriculum.core.filter((c) => {
    if (approved.has(c.code) || excluded.has(c.code)) return false;
    const ev = evaluateCourseStatus(c, curriculum, approved, emptyEnrolled, currentUC);
    return ev.status === 'available';
  });
  const candidateSet = new Set(candidates.map((c) => c.code));

  const approvedE = countApprovedElectives(curriculum, approved, extraElectives);
  const neededE = Math.max(0, CURRICULUM_META.electivesRequired - approvedE);
  const eligibleElectives = curriculum.electives.filter((e) => {
    if (approved.has(e.code) || excluded.has(e.code)) return false;
    const ev = evaluateCourseStatus(e, curriculum, approved, emptyEnrolled, currentUC);
    return ev.status === 'available';
  });

  const electiveSlots: Array<{
    course: Course;
    isElectiveSlot: true;
    electiveOptions: Course[];
  }> = [];

  for (let i = 0; i < Math.min(neededE, eligibleElectives.length); i++) {
    const slotSem = CURRICULUM_META.electiveSemesters[Math.min(approvedE + i, CURRICULUM_META.electiveSemesters.length - 1)] ?? 9;
    electiveSlots.push({
      isElectiveSlot: true,
      electiveOptions: eligibleElectives,
      course: {
        code: `SLOT-EL-${i + 1}`,
        name: `Electiva Profesional #${approvedE + i + 1}`,
        semester: slotSem,
        uc: CURRICULUM_META.electiveUC,
        area: 'electiva',
        isElective: true,
        pre: [],
        co: [],
      },
    });
  }

  type PoolEntry =
    | { course: Course; isElectiveSlot?: false; electiveOptions?: undefined }
    | { course: Course; isElectiveSlot: true; electiveOptions: Course[] };

  const pool: PoolEntry[] = [
    ...candidates.map((course): PoolEntry => ({ course, isElectiveSlot: false })),
    ...electiveSlots,
  ].sort((a, b) => {
    const aPin = pinned.has(a.course.code) ? 1 : 0;
    const bPin = pinned.has(b.course.code) ? 1 : 0;
    if (bPin !== aPin) return bPin - aPin;

    const aChain = a.isElectiveSlot ? 1 : (graph.dynamicChain[a.course.code] ?? 1);
    const bChain = b.isElectiveSlot ? 1 : (graph.dynamicChain[b.course.code] ?? 1);
    if (bChain !== aChain) return bChain - aChain;

    if (a.course.semester !== b.course.semester) return a.course.semester - b.course.semester;

    const aUnl = a.isElectiveSlot ? 0 : (graph.unlockCount[a.course.code] ?? 0);
    const bUnl = b.isElectiveSlot ? 0 : (graph.unlockCount[b.course.code] ?? 0);
    if (bUnl !== aUnl) return bUnl - aUnl;

    return b.course.uc - a.course.uc;
  });

  const picked: RecommendedItem[] = [];
  const pickedCodes = new Set<string>();
  let totalUC = 0;
  let countedCourses = 0;

  for (const entry of pool) {
    const c = entry.course;
    if (pickedCodes.has(c.code)) continue;

    const group: PoolEntry[] = [];
    let blockedCo = false;

    for (const coCode of c.co) {
      if (approved.has(coCode) || pickedCodes.has(coCode)) continue;
      if (candidateSet.has(coCode)) {
        const coCourse = curriculum.byCode[coCode];
        if (coCourse) group.push({ course: coCourse });
      } else {
        blockedCo = true;
        break;
      }
    }

    if (blockedCo) continue;
    group.push(entry);

    const groupUC = group.reduce((s, item) => s + item.course.uc, 0);
    const groupCount = group.filter((item) => item.course.uc > 0).length;

    if (totalUC + groupUC > limits.uc || countedCourses + groupCount > limits.maxCourses) {
      continue;
    }

    for (const item of group) {
      if (pickedCodes.has(item.course.code)) continue;
      pickedCodes.add(item.course.code);
      picked.push({
        course: item.course,
        isElectiveSlot: item.isElectiveSlot,
        electiveOptions: item.electiveOptions,
        isCritical: item.isElectiveSlot ? false : isCourseCritical(item.course.code, graph),
        unlocks: item.isElectiveSlot ? 0 : (graph.unlockCount[item.course.code] ?? 0),
        pinned: pinned.has(item.course.code),
      });
    }
    totalUC += groupUC;
    countedCourses += groupCount;
  }

  return {
    picked,
    totalUC,
    countedCourses,
    candidates,
    eligibleElectives,
    pickedCodes,
    graph,
  };
}

function runProjection(
  curriculum: ResolvedCurriculum,
  approved: Set<string>,
  enrolled: Set<string>,
  limits: AcademicLimits,
  excludedFirstTerm: Set<string>,
  includeIntensives: boolean
): GraduationProjection {
  const simApproved = new Set(approved);
  let extraElectives = 0;
  const terms: ProjectedTerm[] = [];
  let regularTermCount = 0;
  let intensiveTermCount = 0;

  if (enrolled.size > 0) {
    const graph = buildCurriculumGraph(curriculum, approved);
    const currentCourses = [...enrolled]
      .map((code) => curriculum.byCode[code])
      .filter((c): c is Course => Boolean(c));

    terms.push({
      label: 'Semestre actual (cursando)',
      isCurrent: true,
      items: currentCourses.map((course) => ({
        course,
        isCritical: isCourseCritical(course.code, graph),
        unlocks: graph.unlockCount[course.code] ?? 0,
      })),
      totalUC: currentCourses.reduce((s, c) => s + c.uc, 0),
      countedCourses: currentCourses.filter((c) => c.uc > 0).length,
    });
    regularTermCount++;
    for (const code of enrolled) simApproved.add(code);
  }

  const isDone = () =>
    curriculum.core.every((c) => simApproved.has(c.code)) &&
    countApprovedElectives(curriculum, simApproved, extraElectives) >= CURRICULUM_META.electivesRequired;

  for (let step = 0; step < 16 && !isDone(); step++) {
    const excl = step === 0 ? excludedFirstTerm : new Set<string>();
    const rec = recommendCourses(curriculum, simApproved, limits.sem, excl, new Set(), extraElectives);
    if (rec.picked.length === 0) break;

    regularTermCount++;
    for (const item of rec.picked) {
      if (item.isElectiveSlot) extraElectives++;
      else simApproved.add(item.course.code);
    }

    const termNumber = regularTermCount;
    terms.push({
      label: termNumber === 1 && enrolled.size === 0 ? 'Próximo semestre' : `Semestre proyectado #${termNumber}`,
      items: rec.picked,
      totalUC: rec.totalUC,
      countedCourses: rec.countedCourses,
    });

    // Simular intensivo después de cada semestre regular (si todavía faltan materias)
    if (includeIntensives && !isDone()) {
      const intRec = recommendCourses(
        curriculum,
        simApproved,
        limits.int,
        new Set(),
        new Set(),
        extraElectives
      );
      if (intRec.picked.length > 0) {
        intensiveTermCount++;
        for (const item of intRec.picked) {
          if (item.isElectiveSlot) extraElectives++;
          else simApproved.add(item.course.code);
        }
        terms.push({
          label: `Intensivo #${intensiveTermCount}`,
          isIntensive: true,
          items: intRec.picked,
          totalUC: intRec.totalUC,
          countedCourses: intRec.countedCourses,
        });
      }
    }
  }

  return {
    terms,
    regularTermCount,
    intensiveTermCount,
    complete: isDone(),
  };
}

export function projectGraduationPlan(
  curriculum: ResolvedCurriculum,
  approved: Set<string>,
  enrolled: Set<string>,
  limits: AcademicLimits,
  excludedFirstTerm: Set<string> = new Set(),
  includeIntensives = false
): GraduationProjection {
  const base = runProjection(curriculum, approved, enrolled, limits, excludedFirstTerm, false);
  if (!includeIntensives) return base;

  const withInt = runProjection(curriculum, approved, enrolled, limits, excludedFirstTerm, true);
  return {
    ...withInt,
    semestersSavedByIntensive:
      base.complete && withInt.complete
        ? Math.max(0, base.regularTermCount - withInt.regularTermCount)
        : 0,
  };
}
