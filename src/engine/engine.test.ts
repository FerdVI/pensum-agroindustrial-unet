import { describe, expect, it } from 'vitest';
import { buildCurriculum, CURRICULUM_META, hasCourse, parsePrerequisitesJson } from '../data';
import {
  buildCurriculumGraph,
  calculateApprovedUC,
  computeProgressSummary,
  evaluateCourseStatus,
} from './graph';
import { DEFAULT_LIMITS, projectGraduationPlan, recommendCourses } from './planner';
import {
  calculateAcademicIndex,
  calculateCourseGrade,
  computeEnrolledExpectedGrades,
  convertUnetScore,
} from './grades';
import { decodeBackupCode, encodeBackupCode, parseFullBackupJson } from './backup';

describe('Datos del pensum de Ingeniería Agroindustrial UNET', () => {
  it('mantiene coherencia en U.C. y materias del pensum', () => {
    const curriculum = buildCurriculum();
    const coreUC = curriculum.core.reduce((sum, c) => sum + c.uc, 0);
    expect(coreUC).toBe(140);
    expect(curriculum.electives.length).toBe(4);
    expect(curriculum.tap.length).toBe(2);
    expect(
      coreUC + CURRICULUM_META.electivesRequired * CURRICULUM_META.electiveUC + CURRICULUM_META.tapUC
    ).toBe(CURRICULUM_META.totalUC);
    expect(curriculum.hasAnyPrerequisites).toBe(false);
  });

  it('protege byCode contra claves del prototipo (toString, constructor, __proto__)', () => {
    const curriculum = buildCurriculum();
    expect(hasCourse(curriculum, '0826101T')).toBe(true);
    expect(hasCourse(curriculum, 'toString')).toBe(false);
    expect(hasCourse(curriculum, 'constructor')).toBe(false);
    expect(hasCourse(curriculum, '__proto__')).toBe(false);
    expect(curriculum.byCode['toString']).toBeUndefined();
  });
});

describe('Motor de prelaciones y ruta crítica dinámica', () => {
  it('bloquea y desbloquea materias correctamente al cargar prelaciones', () => {
    const curriculum = buildCurriculum({ useDemoPrerequisites: true });
    expect(curriculum.hasAnyPrerequisites).toBe(true);

    const empty = new Set<string>();
    const mat2 = curriculum.byCode['0826201T'];
    const bioLab = curriculum.byCode['0343106L'];

    expect(evaluateCourseStatus(mat2, curriculum, empty, empty, 0).status).toBe('locked');

    const withMat1 = new Set(['0826101T']);
    expect(evaluateCourseStatus(mat2, curriculum, withMat1, empty, 4).status).toBe('available');

    const bioEval = evaluateCourseStatus(bioLab, curriculum, empty, empty, 0);
    expect(bioEval.status).toBe('available');
    expect(bioEval.pendingCoreqs.map((c) => c.code)).toContain('0342105T');
  });

  it('bloquea una materia si su correquisito está bloqueado', () => {
    const curriculum = buildCurriculum({
      customPrerequisites: {
        '0923401T': { pre: ['0914201T'] }, // Química Orgánica requiere Química General I
        '0923402L': { co: ['0923401T'] }, // Lab Orgánica correquisito Orgánica
      },
    });
    const labOrg = curriculum.byCode['0923402L'];
    const evalLocked = evaluateCourseStatus(labOrg, curriculum, new Set(), new Set(), 0);
    expect(evalLocked.status).toBe('locked');
    expect(evalLocked.missing.some((m) => m.includes('Correquisito bloqueado'))).toBe(true);

    const evalOpen = evaluateCourseStatus(labOrg, curriculum, new Set(['0914201T']), new Set(), 3);
    expect(evalOpen.status).toBe('available');
  });

  it('tolera ciclos en prelaciones sin recursión infinita', () => {
    const curriculum = buildCurriculum({
      customPrerequisites: {
        '0826101T': { pre: ['0826201T'] },
        '0826201T': { pre: ['0826101T'] },
      },
    });
    const graph = buildCurriculumGraph(curriculum, new Set());
    expect(graph.dynamicChain['0826101T']).toBeGreaterThanOrEqual(1);
    expect(graph.dynamicChain['0826201T']).toBeGreaterThanOrEqual(1);
  });

  it('recalcula la ruta crítica dinámicamente al aprobar materias', () => {
    const curriculum = buildCurriculum({ useDemoPrerequisites: true });
    const g0 = buildCurriculumGraph(curriculum, new Set());
    expect(g0.maxChain).toBeGreaterThanOrEqual(4);
    expect(g0.unlockCount['0914201T']).toBeGreaterThan(5);

    const g1 = buildCurriculumGraph(curriculum, new Set(['0914201T']));
    expect(g1.dynamicChain['0914201T']).toBe(0);
  });

  it('calcula progreso y elegibilidad de TAP (Tesis vs Pasantías)', () => {
    const curriculum = buildCurriculum();
    const allCore = new Set(curriculum.core.map((c) => c.code));
    const allWithElectives = new Set([...allCore, ...curriculum.electives.map((e) => e.code)]);

    expect(calculateApprovedUC(curriculum, allCore)).toBe(140);
    const summaryCore = computeProgressSummary(curriculum, allCore, new Set());
    expect(summaryCore.tesisEligible).toBe(true);
    expect(summaryCore.pasantiasEligible).toBe(false);

    const summaryAll = computeProgressSummary(curriculum, allWithElectives, new Set());
    expect(summaryAll.pasantiasEligible).toBe(true);
    expect(summaryAll.allCoursesCompleted).toBe(true);
  });

  it('valida estrictamente JSON de prelaciones importado y descarta claves maliciosas', () => {
    const curriculum = buildCurriculum();
    const res = parsePrerequisitesJson(
      JSON.stringify({
        toString: { pre: ['0826101T'] },
        '0826201T': { pre: ['0826101T', '0826201T', 'NO_EXISTE'], minUC: 999, minPct: -5 },
      }),
      curriculum
    );
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.count).toBe(1);
      expect(res.rules['0826201T'].pre).toEqual(['0826101T']);
      expect(res.rules['0826201T'].minUC).toBe(CURRICULUM_META.totalUC);
      expect(res.rules['0826201T'].minPct).toBeUndefined();
      expect(Object.prototype.hasOwnProperty.call(res.rules, 'toString')).toBe(false);
    }
  });
});

describe('Recomendador y planificador con simulador de intensivos', () => {
  it('respeta límites de U.C., materias fijadas y exclusiones', () => {
    const curriculum = buildCurriculum({ useDemoPrerequisites: true });
    const rec = recommendCourses(
      curriculum,
      new Set(),
      { uc: 14, maxCourses: 6 },
      new Set(['0644103T']),
      new Set(['1413101T'])
    );
    expect(rec.totalUC).toBeLessThanOrEqual(14);
    expect(rec.pickedCodes.has('0644103T')).toBe(false);
    expect(rec.pickedCodes.has('1413101T')).toBe(true);
  });

  it('proyecta la carrera completa y calcula ahorro con intensivos', () => {
    const curriculum = buildCurriculum();
    const planRegular = projectGraduationPlan(
      curriculum,
      new Set(),
      new Set(),
      DEFAULT_LIMITS,
      new Set(),
      false
    );
    const planInt = projectGraduationPlan(
      curriculum,
      new Set(),
      new Set(),
      DEFAULT_LIMITS,
      new Set(),
      true
    );

    expect(planRegular.complete).toBe(true);
    expect(planInt.complete).toBe(true);
    expect(planInt.regularTermCount).toBeLessThan(planRegular.regularTermCount);
    expect(planInt.semestersSavedByIntensive).toBeGreaterThan(0);
  });
});

describe('Calculadora UNET e Índice Académico', () => {
  it('convierte notas 1–100 a escala UNET 1–9 correctamente', () => {
    expect(convertUnetScore(1)).toBe(1.0);
    expect(convertUnetScore(51)).toBe(5.0);
    expect(convertUnetScore(95)).toBe(9.0);
    expect(convertUnetScore(100)).toBe(9.0);
  });

  it('calcula cuánto falta, meta ya asegurada (0) y meta inalcanzable (null)', () => {
    const res = calculateCourseGrade([
      { id: '1', label: 'P1', weight: 25, score: 60 },
      { id: '2', label: 'P2', weight: 25, score: 70 },
      { id: '3', label: 'P3', weight: 25, score: '' },
      { id: '4', label: 'P4', weight: 25, score: '' },
    ]);
    expect(res.weightValid).toBe(true);
    expect(res.accumulated).toBeCloseTo(3.125, 3);
    expect(res.neededForGoal(5)).toBeGreaterThan(0);
    expect(res.neededForGoal(9)).toBeNull();

    const safe = calculateCourseGrade([
      { id: '1', label: 'P1', weight: 60, score: 90 }, // 0.6 * 8.6 = 5.16 >= 4.5
      { id: '2', label: 'P2', weight: 40, score: '' },
    ]);
    expect(safe.neededForGoal(5)).toBe(0);
  });

  it('reproduce exactamente el Índice Académico UNET del informe (8.07) y proyecta con cursando', () => {
    const curriculum = buildCurriculum();
    const sem1Approved = new Set([
      '0413104T',
      '0644103T',
      '0826101T',
      '1023111T',
      '1032109T',
      '1413101T',
    ]);
    const grades = {
      '0413104T': 9,
      '0644103T': 7,
      '0826101T': 8,
      '1023111T': 8,
      '1032109T': 8,
      '1413101T': 9,
    };
    const enrolled = new Set(['0826201T']);
    const expected = computeEnrolledExpectedGrades(curriculum, enrolled, {
      '0826201T': {
        goal: 9,
        evaluations: [
          { id: '1', label: 'P1', weight: 50, score: 95 },
          { id: '2', label: 'P2', weight: 50, score: 95 },
        ],
      },
    });
    expect(expected['0826201T']).toBe(9);

    const report = calculateAcademicIndex(curriculum, sem1Approved, enrolled, grades, expected);
    expect(report.gradedUC).toBe(14);
    expect(Number(report.accumulatedIndex!.toFixed(2))).toBe(8.07);
    expect(report.projectedIndex!).toBeGreaterThan(report.accumulatedIndex!);
    expect(report.standing).toBe('excelencia');
  });
});

describe('Respaldo portable AGRO1 y JSON (seguridad y validación)', () => {
  it('codifica y decodifica sin pérdida y bloquea claves del prototipo', () => {
    const curriculum = buildCurriculum();
    const code = encodeBackupCode({
      approved: ['0826101T', '1413101T'],
      enrolled: ['0826201T'],
      finalGrades: { '0826101T': 8, '1413101T': 9 },
    });
    expect(code.startsWith('AGRO1-')).toBe(true);

    const decoded = decodeBackupCode(code, curriculum);
    expect(decoded).not.toBeNull();
    expect(decoded!.approved).toEqual(['0826101T', '1413101T']);
    expect(decoded!.enrolled).toEqual(['0826201T']);
    expect(decoded!.finalGrades['0826101T']).toBe(8);

    // Claves del prototipo deben ser rechazadas
    const crafted = encodeBackupCode({
      approved: ['toString', 'constructor', '0826101T'],
      enrolled: ['valueOf'],
      finalGrades: { toString: 9, '0826101T': 8 },
    });
    const safeDecoded = decodeBackupCode(crafted, curriculum);
    expect(safeDecoded!.approved).toEqual(['0826101T']);
    expect(safeDecoded!.enrolled).toEqual([]);
    expect(Object.keys(safeDecoded!.finalGrades)).toEqual(['0826101T']);
  });

  it('descarta courseGrades y limits malformados en JSON sin romper la app', () => {
    const curriculum = buildCurriculum();
    const malformed = JSON.stringify({
      approved: ['0826101T', 'toString'],
      enrolled: ['0826101T', '0826201T'],
      excluded: ['0846203T'],
      pinned: ['0846203T', '0644103T'],
      limits: { sem: null, int: { uc: 'nope' } },
      courseGrades: {
        libre: { evaluations: 'not-an-array', goal: 99 },
        toString: { evaluations: [{ id: '1', label: 'x', weight: 100, score: 80 }], goal: 5 },
      },
    });
    const parsed = parseFullBackupJson(malformed, curriculum);
    expect(parsed).not.toBeNull();
    expect(parsed!.approved).toEqual(['0826101T']);
    expect(parsed!.enrolled).toEqual(['0826201T']);
    expect(parsed!.pinned).toEqual(['0644103T']); // 0846203T estaba en excluded
    expect(parsed!.limits).toBeUndefined();
    expect(parsed!.courseGrades).toBeUndefined();
  });
});
