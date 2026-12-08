import type { Course, PrerequisiteRule } from '../types/academic';
import { CURRICULUM_META, RAW_COURSES } from './courses';
import {
  DEMO_PREREQUISITES,
  OFFICIAL_PREREQUISITES,
  PREREQUISITES_CONFIGURED,
} from './prerequisites';

export {
  AREA_META,
  CURRICULUM_META,
  RAW_COURSES,
  ROMAN_SEMESTERS,
  SEMESTER_COLORS,
} from './courses';
export {
  DEMO_PREREQUISITES,
  OFFICIAL_PREREQUISITES,
  PREREQUISITES_CONFIGURED,
  PREREQUISITES_LAST_UPDATED,
} from './prerequisites';

export interface ResolvedCurriculum {
  all: Course[];
  core: Course[];
  electives: Course[];
  tap: Course[];
  /** Diccionario sin prototipo (inmune a claves como "toString" o "__proto__") */
  byCode: Record<string, Course>;
  hasAnyPrerequisites: boolean;
  isDemoMode: boolean;
}

export function hasCourse(curriculum: ResolvedCurriculum, code: unknown): code is string {
  return typeof code === 'string' && Object.prototype.hasOwnProperty.call(curriculum.byCode, code);
}

/**
 * Combina las materias del pensum con las reglas de prelación activas
 * (oficiales, personalizadas por el usuario o modo demostración).
 */
export function buildCurriculum(options?: {
  useDemoPrerequisites?: boolean;
  customPrerequisites?: Record<string, PrerequisiteRule>;
}): ResolvedCurriculum {
  const useDemo = Boolean(options?.useDemoPrerequisites && !PREREQUISITES_CONFIGURED);
  const baseRules = useDemo ? DEMO_PREREQUISITES : OFFICIAL_PREREQUISITES;
  const custom = options?.customPrerequisites ?? {};

  const validCodes = new Set(RAW_COURSES.map((c) => c.code));
  const all: Course[] = RAW_COURSES.map((raw) => {
    const customRule = Object.prototype.hasOwnProperty.call(custom, raw.code)
      ? custom[raw.code]
      : undefined;
    const baseRule = Object.prototype.hasOwnProperty.call(baseRules, raw.code)
      ? baseRules[raw.code]
      : undefined;
    const rule = customRule ?? baseRule;
    return {
      ...raw,
      pre: (rule?.pre ?? []).filter((code) => validCodes.has(code) && code !== raw.code),
      co: (rule?.co ?? []).filter((code) => validCodes.has(code) && code !== raw.code),
      minUC:
        typeof rule?.minUC === 'number' && Number.isFinite(rule.minUC) && rule.minUC > 0
          ? Math.min(CURRICULUM_META.totalUC, Math.round(rule.minUC))
          : undefined,
      minPct:
        typeof rule?.minPct === 'number' && Number.isFinite(rule.minPct) && rule.minPct > 0
          ? Math.min(100, Math.round(rule.minPct))
          : undefined,
    };
  });

  const byCode = Object.create(null) as Record<string, Course>;
  const core: Course[] = [];
  const electives: Course[] = [];
  const tap: Course[] = [];

  for (const c of all) {
    byCode[c.code] = c;
    if (c.isTap) tap.push(c);
    else if (c.isElective) electives.push(c);
    else core.push(c);
  }

  const hasAnyPrerequisites = all.some(
    (c) => c.pre.length > 0 || c.co.length > 0 || Boolean(c.minUC) || Boolean(c.minPct)
  );

  return {
    all,
    core,
    electives,
    tap,
    byCode,
    hasAnyPrerequisites,
    isDemoMode: useDemo,
  };
}

/**
 * Valida en la frontera un JSON de prelaciones importado por el usuario.
 */
export function parsePrerequisitesJson(
  rawJson: string,
  curriculum: ResolvedCurriculum
): { ok: true; rules: Record<string, PrerequisiteRule>; count: number } | { ok: false; error: string } {
  if (rawJson.length > 256_000) {
    return { ok: false, error: 'El archivo es demasiado grande (máximo 256 KB).' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: 'No se pudo leer el archivo JSON. Verifica la sintaxis.' };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'El archivo debe ser un objeto JSON { "CODIGO": { "pre": [...] } }.' };
  }

  const cleaned: Record<string, PrerequisiteRule> = {};
  let count = 0;

  for (const [code, rawRule] of Object.entries(parsed as Record<string, unknown>)) {
    if (!hasCourse(curriculum, code)) continue;
    if (!rawRule || typeof rawRule !== 'object' || Array.isArray(rawRule)) continue;

    const r = rawRule as Record<string, unknown>;
    const pre = Array.isArray(r.pre)
      ? [...new Set(r.pre.filter((x): x is string => hasCourse(curriculum, x) && x !== code))]
      : undefined;
    const co = Array.isArray(r.co)
      ? [...new Set(r.co.filter((x): x is string => hasCourse(curriculum, x) && x !== code))]
      : undefined;
    const minUC =
      typeof r.minUC === 'number' && Number.isFinite(r.minUC) && r.minUC > 0
        ? Math.min(CURRICULUM_META.totalUC, Math.round(r.minUC))
        : undefined;
    const minPct =
      typeof r.minPct === 'number' && Number.isFinite(r.minPct) && r.minPct > 0
        ? Math.min(100, Math.round(r.minPct))
        : undefined;

    if (!pre?.length && !co?.length && !minUC && !minPct) continue;
    cleaned[code] = { pre, co, minUC, minPct };
    count++;
  }

  if (count === 0) {
    return {
      ok: false,
      error: 'No se encontraron reglas con códigos válidos del pensum de Agroindustrial.',
    };
  }

  return { ok: true, rules: cleaned, count };
}

export const DEFAULT_CURRICULUM = buildCurriculum();

export const COURSE_COUNT_WITH_UC = DEFAULT_CURRICULUM.core.filter((c) => c.uc > 0).length;

export const MAX_SEMESTER = 9;
export const TAP_TESIS_MIN_UC = Math.ceil(
  (CURRICULUM_META.totalUC * CURRICULUM_META.tapTesisMinPct) / 100
);
