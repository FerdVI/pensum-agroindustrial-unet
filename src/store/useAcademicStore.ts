import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { buildCurriculum, type ResolvedCurriculum } from '../data';
import { createDefaultCourseGrades, createDefaultEvaluations } from '../engine/grades';
import { DEFAULT_LIMITS } from '../engine/planner';
import type {
  AcademicLimits,
  CourseGradesState,
  EnrollmentMode,
  MarkAction,
  PrerequisiteRule,
  ThemeMode,
} from '../types/academic';

export type AppTab = 'materias' | 'mapa' | 'plan' | 'notas';

interface AcademicStoreState {
  approved: string[];
  enrolled: string[];
  excluded: string[];
  pinned: string[];
  /** Nota definitiva (1–9) por código de materia aprobada para el Índice Académico */
  finalGrades: Record<string, number>;
  /** Evaluaciones parciales por código de materia o 'libre' */
  courseGrades: Record<string, CourseGradesState>;
  selectedGradeKey: string;
  mode: EnrollmentMode;
  limits: AcademicLimits;
  includeIntensives: boolean;
  markAction: MarkAction;
  activeTab: AppTab;
  theme: ThemeMode;
  useDemoPrerequisites: boolean;
  customPrerequisites: Record<string, PrerequisiteRule>;
  updatedAt: number;

  // Actions
  setActiveTab: (tab: AppTab) => void;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setMarkAction: (action: MarkAction) => void;
  toggleCourse: (code: string) => void;
  /** Cambia el estado de una materia directamente sin alterar el selector global `markAction` */
  toggleCourseAs: (code: string, action: MarkAction) => void;
  setSemesterApproved: (semester: number, approved: boolean) => void;
  markUpToSemester: (maxSemester: number) => void;
  finishCurrentSemester: () => number;
  toggleExcluded: (code: string) => void;
  togglePinned: (code: string) => void;
  setMode: (mode: EnrollmentMode) => void;
  bumpLimit: (mode: EnrollmentMode, field: 'uc' | 'maxCourses', delta: number) => void;
  setIncludeIntensives: (v: boolean) => void;
  setFinalGrade: (code: string, grade: number | null) => void;
  setSelectedGradeKey: (key: string) => void;
  updateEvaluation: (
    courseKey: string,
    evalId: string,
    field: 'label' | 'weight' | 'score',
    value: string | number
  ) => void;
  addEvaluation: (courseKey: string) => void;
  removeEvaluation: (courseKey: string, evalId: string) => void;
  setEvaluationCount: (courseKey: string, count: number) => void;
  setGradeGoal: (courseKey: string, goal: number) => void;
  resetCourseGrades: (courseKey: string) => void;
  setUseDemoPrerequisites: (v: boolean) => void;
  setCustomPrerequisites: (rules: Record<string, PrerequisiteRule>) => void;
  clearCustomPrerequisites: () => void;
  importState: (data: {
    approved?: string[];
    enrolled?: string[];
    excluded?: string[];
    pinned?: string[];
    finalGrades?: Record<string, number>;
    courseGrades?: Record<string, CourseGradesState>;
    limits?: AcademicLimits;
  }) => void;
  resetProgress: () => void;
}

const getInitialTheme = (): ThemeMode => {
  if (typeof window === 'undefined') return 'light';
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

export const useAcademicStore = create<AcademicStoreState>()(
  persist(
    (set, get) => ({
      approved: [],
      enrolled: [],
      excluded: [],
      pinned: [],
      finalGrades: {},
      courseGrades: { libre: createDefaultCourseGrades() },
      selectedGradeKey: 'libre',
      mode: 'sem',
      limits: structuredClone(DEFAULT_LIMITS),
      includeIntensives: false,
      markAction: 'approved',
      activeTab: 'materias',
      theme: getInitialTheme(),
      useDemoPrerequisites: false,
      customPrerequisites: {},
      updatedAt: 0,

      setActiveTab: (activeTab) => set({ activeTab }),
      setTheme: (theme) => set({ theme }),
      toggleTheme: () => set((s) => ({ theme: s.theme === 'dark' ? 'light' : 'dark' })),
      setMarkAction: (markAction) => set({ markAction }),

      toggleCourse: (code) => get().toggleCourseAs(code, get().markAction),

      toggleCourseAs: (code, action) =>
        set((s) => {
          const a = new Set(s.approved);
          const e = new Set(s.enrolled);
          if (action === 'enrolled') {
            if (e.has(code)) e.delete(code);
            else {
              e.add(code);
              a.delete(code);
            }
          } else {
            if (a.has(code)) a.delete(code);
            else {
              a.add(code);
              e.delete(code);
            }
          }
          return { approved: [...a], enrolled: [...e], updatedAt: Date.now() };
        }),

      setSemesterApproved: (semester, markApproved) =>
        set((s) => {
          const curriculum = buildCurriculum({
            useDemoPrerequisites: s.useDemoPrerequisites,
            customPrerequisites: s.customPrerequisites,
          });
          const a = new Set(s.approved);
          const e = new Set(s.enrolled);
          for (const c of curriculum.core) {
            if (c.semester !== semester) continue;
            if (markApproved) {
              a.add(c.code);
              e.delete(c.code);
            } else {
              a.delete(c.code);
            }
          }
          return { approved: [...a], enrolled: [...e], updatedAt: Date.now() };
        }),

      markUpToSemester: (maxSemester) =>
        set((s) => {
          const curriculum = buildCurriculum({
            useDemoPrerequisites: s.useDemoPrerequisites,
            customPrerequisites: s.customPrerequisites,
          });
          const a = new Set(s.approved);
          const e = new Set(s.enrolled);
          for (const c of curriculum.core) {
            if (c.semester <= maxSemester) {
              a.add(c.code);
              e.delete(c.code);
            }
          }
          return { approved: [...a], enrolled: [...e], updatedAt: Date.now() };
        }),

      finishCurrentSemester: () => {
        const s = get();
        const count = s.enrolled.length;
        if (count === 0) return 0;
        const a = new Set([...s.approved, ...s.enrolled]);
        set({ approved: [...a], enrolled: [], updatedAt: Date.now() });
        return count;
      },

      toggleExcluded: (code) =>
        set((s) => {
          const x = new Set(s.excluded);
          const p = new Set(s.pinned);
          if (x.has(code)) x.delete(code);
          else {
            x.add(code);
            p.delete(code);
          }
          return { excluded: [...x], pinned: [...p], updatedAt: Date.now() };
        }),

      togglePinned: (code) =>
        set((s) => {
          const p = new Set(s.pinned);
          const x = new Set(s.excluded);
          if (p.has(code)) p.delete(code);
          else {
            p.add(code);
            x.delete(code);
          }
          return { pinned: [...p], excluded: [...x], updatedAt: Date.now() };
        }),

      setMode: (mode) => set({ mode }),

      bumpLimit: (mode, field, delta) =>
        set((s) => {
          const min = field === 'uc' ? 1 : 1;
          const max = field === 'uc' ? 28 : 12;
          const next = Math.max(min, Math.min(max, s.limits[mode][field] + delta));
          return {
            limits: {
              ...s.limits,
              [mode]: { ...s.limits[mode], [field]: next },
            },
            updatedAt: Date.now(),
          };
        }),

      setIncludeIntensives: (includeIntensives) => set({ includeIntensives }),

      setFinalGrade: (code, grade) =>
        set((s) => {
          const next = { ...s.finalGrades };
          if (grade === null || grade < 1 || grade > 9) delete next[code];
          else next[code] = Math.round(grade);
          return { finalGrades: next, updatedAt: Date.now() };
        }),

      setSelectedGradeKey: (selectedGradeKey) =>
        set((s) => ({
          selectedGradeKey,
          courseGrades: s.courseGrades[selectedGradeKey]
            ? s.courseGrades
            : { ...s.courseGrades, [selectedGradeKey]: createDefaultCourseGrades() },
        })),

      updateEvaluation: (courseKey, evalId, field, value) =>
        set((s) => {
          const current = s.courseGrades[courseKey] ?? createDefaultCourseGrades();
          const evaluations = current.evaluations.map((ev) =>
            ev.id === evalId ? { ...ev, [field]: value } : ev
          );
          return {
            courseGrades: { ...s.courseGrades, [courseKey]: { ...current, evaluations } },
            updatedAt: Date.now(),
          };
        }),

      addEvaluation: (courseKey) =>
        set((s) => {
          const current = s.courseGrades[courseKey] ?? createDefaultCourseGrades();
          if (current.evaluations.length >= 12) return s;
          const nextNum = current.evaluations.length + 1;
          return {
            courseGrades: {
              ...s.courseGrades,
              [courseKey]: {
                ...current,
                evaluations: [
                  ...current.evaluations,
                  { id: `ev-${Date.now()}-${nextNum}`, label: `Parcial ${nextNum}`, weight: '', score: '' },
                ],
              },
            },
            updatedAt: Date.now(),
          };
        }),

      removeEvaluation: (courseKey, evalId) =>
        set((s) => {
          const current = s.courseGrades[courseKey] ?? createDefaultCourseGrades();
          const filtered = current.evaluations.filter((ev) => ev.id !== evalId);
          const evaluations =
            filtered.length > 0
              ? filtered
              : [{ id: 'ev-1', label: 'Parcial 1', weight: 100 as number | '', score: '' as number | '' }];
          return {
            courseGrades: { ...s.courseGrades, [courseKey]: { ...current, evaluations } },
            updatedAt: Date.now(),
          };
        }),

      setEvaluationCount: (courseKey, count) =>
        set((s) => {
          const current = s.courseGrades[courseKey] ?? createDefaultCourseGrades();
          const template = createDefaultEvaluations(count);
          const evaluations = template.map((tpl, i) => ({
            ...tpl,
            label: current.evaluations[i]?.label || tpl.label,
            score: current.evaluations[i]?.score ?? '',
          }));
          return {
            courseGrades: { ...s.courseGrades, [courseKey]: { ...current, evaluations } },
            updatedAt: Date.now(),
          };
        }),

      setGradeGoal: (courseKey, goal) =>
        set((s) => {
          const current = s.courseGrades[courseKey] ?? createDefaultCourseGrades();
          return {
            courseGrades: { ...s.courseGrades, [courseKey]: { ...current, goal } },
            updatedAt: Date.now(),
          };
        }),

      resetCourseGrades: (courseKey) =>
        set((s) => ({
          courseGrades: { ...s.courseGrades, [courseKey]: createDefaultCourseGrades() },
          updatedAt: Date.now(),
        })),

      setUseDemoPrerequisites: (useDemoPrerequisites) => set({ useDemoPrerequisites }),

      setCustomPrerequisites: (customPrerequisites) =>
        set({ customPrerequisites, useDemoPrerequisites: false, updatedAt: Date.now() }),

      clearCustomPrerequisites: () => set({ customPrerequisites: {}, updatedAt: Date.now() }),

      importState: (data) =>
        set((s) => {
          const nextApproved = [...new Set(data.approved ?? s.approved)];
          const approvedSet = new Set(nextApproved);
          const nextEnrolled = [...new Set(data.enrolled ?? s.enrolled)].filter(
            (c) => !approvedSet.has(c)
          );
          const nextExcluded = [...new Set(data.excluded ?? s.excluded)];
          const excludedSet = new Set(nextExcluded);
          const nextPinned = [...new Set(data.pinned ?? s.pinned)].filter(
            (c) => !excludedSet.has(c)
          );
          return {
            approved: nextApproved,
            enrolled: nextEnrolled,
            excluded: nextExcluded,
            pinned: nextPinned,
            finalGrades: data.finalGrades ?? s.finalGrades,
            courseGrades: data.courseGrades ?? s.courseGrades,
            limits: data.limits ?? s.limits,
            updatedAt: Date.now(),
          };
        }),

      resetProgress: () =>
        set({
          approved: [],
          enrolled: [],
          excluded: [],
          pinned: [],
          finalGrades: {},
          updatedAt: Date.now(),
        }),
    }),
    {
      name: 'pensum-agroindustrial-unet-v1',
      version: 1,
      merge: (persisted, current) => {
        const p = (persisted && typeof persisted === 'object'
          ? persisted
          : {}) as Partial<AcademicStoreState>;
        const limitsValid =
          p.limits &&
          typeof p.limits === 'object' &&
          typeof p.limits.sem?.uc === 'number' &&
          typeof p.limits.sem?.maxCourses === 'number' &&
          typeof p.limits.int?.uc === 'number' &&
          typeof p.limits.int?.maxCourses === 'number';
        return {
          ...current,
          ...p,
          approved: Array.isArray(p.approved) ? p.approved : current.approved,
          enrolled: Array.isArray(p.enrolled) ? p.enrolled : current.enrolled,
          excluded: Array.isArray(p.excluded) ? p.excluded : current.excluded,
          pinned: Array.isArray(p.pinned) ? p.pinned : current.pinned,
          finalGrades:
            p.finalGrades && typeof p.finalGrades === 'object' ? p.finalGrades : current.finalGrades,
          courseGrades:
            p.courseGrades && typeof p.courseGrades === 'object'
              ? p.courseGrades
              : current.courseGrades,
          limits: limitsValid ? p.limits! : current.limits,
        };
      },
    }
  )
);

export function selectCurriculum(s: {
  useDemoPrerequisites: boolean;
  customPrerequisites: Record<string, PrerequisiteRule>;
}): ResolvedCurriculum {
  return buildCurriculum({
    useDemoPrerequisites: s.useDemoPrerequisites,
    customPrerequisites: s.customPrerequisites,
  });
}
