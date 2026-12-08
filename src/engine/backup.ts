import { hasCourse, type ResolvedCurriculum } from '../data';
import type { AcademicLimits, CourseGradesState, EvaluationItem } from '../types/academic';

export interface BackupPayloadV1 {
  v: 1;
  career: 'agroindustrial-unet';
  exportedAt: string;
  approved: string[];
  enrolled: string[];
  excluded: string[];
  pinned: string[];
  finalGrades: Record<string, number>;
  courseGrades?: Record<string, CourseGradesState>;
  limits?: AcademicLimits;
}

const CODE_PREFIX = 'AGRO1-';
const MAX_PAYLOAD_BYTES = 256_000;

function toBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(input: string): string {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((input.length + 3) % 4);
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

function clampInt(val: unknown, min: number, max: number): number | null {
  if (typeof val !== 'number' || !Number.isFinite(val)) return null;
  return Math.max(min, Math.min(max, Math.round(val)));
}

function sanitizeLimits(raw: unknown): AcademicLimits | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const obj = raw as Record<string, unknown>;
  const sem = obj.sem as Record<string, unknown> | undefined;
  const int = obj.int as Record<string, unknown> | undefined;
  if (!sem || typeof sem !== 'object' || !int || typeof int !== 'object') return undefined;

  const semUc = clampInt(sem.uc, 1, 28);
  const semMax = clampInt(sem.maxCourses, 1, 12);
  const intUc = clampInt(int.uc, 1, 28);
  const intMax = clampInt(int.maxCourses, 1, 12);
  if (semUc === null || semMax === null || intUc === null || intMax === null) return undefined;

  return {
    sem: { uc: semUc, maxCourses: semMax },
    int: { uc: intUc, maxCourses: intMax },
  };
}

function sanitizeEvaluation(raw: unknown, idx: number): EvaluationItem | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const e = raw as Record<string, unknown>;
  const id = typeof e.id === 'string' && e.id.length > 0 && e.id.length <= 48 ? e.id : `ev-${idx + 1}`;
  const label =
    typeof e.label === 'string' ? e.label.slice(0, 48) : `Parcial ${idx + 1}`;

  let weight: number | '' = '';
  if (e.weight === '') weight = '';
  else if (typeof e.weight === 'number' && Number.isFinite(e.weight)) {
    weight = Math.max(0, Math.min(100, e.weight));
  } else {
    return null;
  }

  let score: number | '' = '';
  if (e.score === '') score = '';
  else if (typeof e.score === 'number' && Number.isFinite(e.score)) {
    score = Math.max(1, Math.min(100, Math.round(e.score)));
  } else {
    return null;
  }

  return { id, label, weight, score };
}

function sanitizeCourseGrades(
  raw: unknown,
  curriculum: ResolvedCurriculum
): Record<string, CourseGradesState> | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const out: Record<string, CourseGradesState> = {};
  let validEntries = 0;

  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (key !== 'libre' && !hasCourse(curriculum, key)) continue;
    if (!value || typeof value !== 'object' || Array.isArray(value)) continue;

    const state = value as Record<string, unknown>;
    if (!Array.isArray(state.evaluations) || state.evaluations.length === 0) continue;

    const evaluations = state.evaluations
      .slice(0, 12)
      .map((item, idx) => sanitizeEvaluation(item, idx))
      .filter((item): item is EvaluationItem => item !== null);
    if (evaluations.length === 0) continue;

    const goal = clampInt(state.goal, 5, 9) ?? 5;
    out[key] = { evaluations, goal };
    validEntries++;
  }

  return validEntries > 0 ? out : undefined;
}

function sanitizeFinalGrades(
  raw: unknown,
  curriculum: ResolvedCurriculum
): Record<string, number> {
  const validGrades: Record<string, number> = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return validGrades;

  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!hasCourse(curriculum, k)) continue;
    const g = clampInt(v, 1, 9);
    if (g !== null) validGrades[k] = g;
  }
  return validGrades;
}

/**
 * Genera un código de respaldo portable e inmune a reordenamientos del pensum
 * (usa códigos oficiales de materia en lugar de posiciones fijas).
 */
export function encodeBackupCode(payload: {
  approved: string[];
  enrolled: string[];
  finalGrades: Record<string, number>;
}): string {
  const compact = {
    a: payload.approved,
    e: payload.enrolled,
    f: payload.finalGrades,
  };
  return CODE_PREFIX + toBase64Url(JSON.stringify(compact));
}

export function decodeBackupCode(
  rawCode: string,
  curriculum: ResolvedCurriculum
): { approved: string[]; enrolled: string[]; finalGrades: Record<string, number> } | null {
  if (rawCode.length > MAX_PAYLOAD_BYTES) return null;
  const cleaned = rawCode.trim().replace(/\s+/g, '');
  if (!cleaned.startsWith(CODE_PREFIX)) return null;

  try {
    const json = fromBase64Url(cleaned.slice(CODE_PREFIX.length));
    const parsed = JSON.parse(json) as { a?: unknown; e?: unknown; f?: unknown };
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;

    const validApproved = Array.isArray(parsed.a)
      ? [...new Set(parsed.a.filter((c): c is string => hasCourse(curriculum, c)))]
      : [];
    const approvedSet = new Set(validApproved);
    const validEnrolled = Array.isArray(parsed.e)
      ? [
          ...new Set(
            parsed.e.filter((c): c is string => hasCourse(curriculum, c) && !approvedSet.has(c))
          ),
        ]
      : [];

    return {
      approved: validApproved,
      enrolled: validEnrolled,
      finalGrades: sanitizeFinalGrades(parsed.f, curriculum),
    };
  } catch {
    return null;
  }
}

export function parseFullBackupJson(
  rawJson: string,
  curriculum: ResolvedCurriculum
): Partial<BackupPayloadV1> | null {
  if (rawJson.length > MAX_PAYLOAD_BYTES) return null;
  try {
    const parsed = JSON.parse(rawJson) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;

    const filterCodes = (arr: unknown): string[] =>
      Array.isArray(arr)
        ? [...new Set(arr.filter((c): c is string => hasCourse(curriculum, c)))]
        : [];

    const approved = filterCodes(parsed.approved);
    const approvedSet = new Set(approved);
    const enrolled = filterCodes(parsed.enrolled).filter((c) => !approvedSet.has(c));
    const excluded = filterCodes(parsed.excluded);
    const excludedSet = new Set(excluded);
    const pinned = filterCodes(parsed.pinned).filter((c) => !excludedSet.has(c));

    return {
      v: 1,
      career: 'agroindustrial-unet',
      approved,
      enrolled,
      excluded,
      pinned,
      finalGrades: sanitizeFinalGrades(parsed.finalGrades, curriculum),
      courseGrades: sanitizeCourseGrades(parsed.courseGrades, curriculum),
      limits: sanitizeLimits(parsed.limits),
    };
  } catch {
    return null;
  }
}
