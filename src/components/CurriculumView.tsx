import { useMemo, useState } from 'react';
import { Check, CheckCheck, Clock, Search, Sparkles, X } from 'lucide-react';
import {
  AREA_META,
  CURRICULUM_META,
  MAX_SEMESTER,
  ROMAN_SEMESTERS,
  SEMESTER_COLORS,
  type ResolvedCurriculum,
} from '../data';
import { evaluateCourseStatus, type ProgressSummary } from '../engine/graph';
import { useAcademicStore } from '../store/useAcademicStore';
import type { Course, CourseArea, CourseStatus } from '../types/academic';
import { CourseRow } from './CourseRow';
import { TapSection } from './TapSection';

interface CurriculumViewProps {
  curriculum: ResolvedCurriculum;
  approved: Set<string>;
  enrolled: Set<string>;
  progress: ProgressSummary;
  onInspectCourse: (course: Course) => void;
}

const normalize = (str: string) =>
  str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

const STATUS_FILTERS: Array<{ id: 'all' | CourseStatus; label: string }> = [
  { id: 'all', label: 'Todas' },
  { id: 'available', label: 'Disponibles' },
  { id: 'enrolled', label: 'Cursando' },
  { id: 'approved', label: 'Aprobadas' },
  { id: 'locked', label: 'Bloqueadas' },
];

export function CurriculumView({
  curriculum,
  approved,
  enrolled,
  progress,
  onInspectCourse,
}: CurriculumViewProps) {
  const theme = useAcademicStore((s) => s.theme);
  const markAction = useAcademicStore((s) => s.markAction);
  const setMarkAction = useAcademicStore((s) => s.setMarkAction);
  const toggleCourse = useAcademicStore((s) => s.toggleCourse);
  const setSemesterApproved = useAcademicStore((s) => s.setSemesterApproved);
  const markUpToSemester = useAcademicStore((s) => s.markUpToSemester);
  const finishCurrentSemester = useAcademicStore((s) => s.finishCurrentSemester);
  const finalGrades = useAcademicStore((s) => s.finalGrades);

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | CourseStatus>('all');
  const [areaFilter, setAreaFilter] = useState<'all' | CourseArea>('all');
  const [quickSem, setQuickSem] = useState(4);
  const [toast, setToast] = useState<string | null>(null);

  const evaluatedMap = useMemo(() => {
    const map: Record<string, ReturnType<typeof evaluateCourseStatus>> = {};
    for (const c of [...curriculum.core, ...curriculum.electives]) {
      map[c.code] = evaluateCourseStatus(c, curriculum, approved, enrolled, progress.approvedUC);
    }
    return map;
  }, [curriculum, approved, enrolled, progress.approvedUC]);

  const qNorm = normalize(query.trim());

  const matches = (c: Course) => {
    if (qNorm && !normalize(`${c.name} ${c.code}`).includes(qNorm)) return false;
    if (areaFilter !== 'all' && c.area !== areaFilter) return false;
    if (statusFilter !== 'all' && evaluatedMap[c.code]?.status !== statusFilter) return false;
    return true;
  };

  const hasFilters = Boolean(qNorm || statusFilter !== 'all' || areaFilter !== 'all');

  const handleFinishSem = () => {
    const moved = finishCurrentSemester();
    if (moved > 0) {
      setToast(`${moved} ${moved === 1 ? 'materia pasó' : 'materias pasaron'} a aprobadas.`);
      setTimeout(() => setToast(null), 4000);
    }
  };

  let visibleCount = 0;

  return (
    <div className="space-y-5">
      {/* Barra de marcado, búsqueda y filtros */}
      <div className="surface-card rounded-xl p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
            <span className="text-xs font-semibold text-[var(--text-secondary)]">
              Al tocar una materia, marcar como:
            </span>
            <div className="inline-grid grid-cols-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-1">
              <button
                type="button"
                onClick={() => setMarkAction('approved')}
                className={`inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                  markAction === 'approved'
                    ? 'bg-[#0E8A4B] text-white'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Check className="h-3.5 w-3.5" />
                Aprobada
              </button>
              <button
                type="button"
                onClick={() => setMarkAction('enrolled')}
                className={`inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                  markAction === 'enrolled'
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Clock className="h-3.5 w-3.5" />
                Inscrita este semestre
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {enrolled.size > 0 && (
              <button
                type="button"
                onClick={handleFinishSem}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0E8A4B] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#0b703d]"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Aprobar inscritas ({enrolled.size})
              </button>
            )}

            <div className="flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 py-1">
              <select
                aria-label="Marcar rápido hasta semestre"
                value={quickSem}
                onChange={(e) => setQuickSem(Number(e.target.value))}
                className="bg-transparent text-xs font-semibold text-[var(--text-primary)] focus:outline-none"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((s) => (
                  <option
                    key={s}
                    value={s}
                    className="bg-[var(--bg-surface)] text-[var(--text-primary)]"
                  >
                    Hasta Sem. {ROMAN_SEMESTERS[s]}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  markUpToSemester(quickSem);
                  setToast(`Aprobadas todas las materias hasta Semestre ${ROMAN_SEMESTERS[quickSem]}.`);
                  setTimeout(() => setToast(null), 3500);
                }}
                className="rounded-md bg-[#0F4C64] px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-[#0b3a4d]"
              >
                Marcar
              </button>
            </div>
          </div>
        </div>

        {toast && (
          <div
            role="status"
            className="mt-3 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300"
          >
            {toast}
          </div>
        )}

        <div className="mt-3.5 flex flex-col gap-2.5 border-t border-[var(--border-subtle)] pt-3.5 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por nombre o código (ej. Bioquímica, 1425...)"
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] py-2 pr-9 pl-9 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#0F4C64] focus:bg-[var(--bg-surface)] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Limpiar búsqueda"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {STATUS_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                  statusFilter === f.id
                    ? 'bg-[#0F4C64] text-white dark:bg-sky-500 dark:text-slate-950'
                    : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {f.label}
              </button>
            ))}

            <select
              aria-label="Filtrar por área de conocimiento"
              value={areaFilter}
              onChange={(e) => setAreaFilter(e.target.value as 'all' | CourseArea)}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] focus:border-[#0F4C64] focus:outline-none"
            >
              <option value="all" className="bg-[var(--bg-surface)]">
                Todas las áreas
              </option>
              {(Object.keys(AREA_META) as CourseArea[])
                .filter((k) => k !== 'tap')
                .map((areaKey) => (
                  <option key={areaKey} value={areaKey} className="bg-[var(--bg-surface)]">
                    {AREA_META[areaKey].label}
                  </option>
                ))}
            </select>

            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setStatusFilter('all');
                  setAreaFilter('all');
                }}
                className="text-xs font-semibold text-[#0F4C64] underline dark:text-sky-300"
              >
                Limpiar
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Semestres I - IX */}
      <div className="space-y-4">
        {Array.from({ length: MAX_SEMESTER }, (_, idx) => idx + 1).map((sem) => {
          const semCourses = curriculum.core.filter((c) => c.semester === sem);
          const semElectives = curriculum.electives.filter((e) => e.semester === sem);
          const filteredCore = semCourses.filter(matches);
          const filteredElect = semElectives.filter(matches);

          if (hasFilters && filteredCore.length === 0 && filteredElect.length === 0) return null;

          visibleCount += filteredCore.length + filteredElect.length;

          const doneCore = semCourses.filter((c) => approved.has(c.code));
          const semTotalUC = semCourses.reduce((s, c) => s + c.uc, 0);
          const semDoneUC = doneCore.reduce((s, c) => s + c.uc, 0);
          const allSemApproved = doneCore.length === semCourses.length;

          return (
            <section key={sem} className="space-y-2">
              <div className="flex items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2.5">
                  <span
                    className="font-display inline-flex h-7 min-w-[36px] items-center justify-center rounded-lg px-2 text-xs font-bold text-white"
                    style={{ backgroundColor: SEMESTER_COLORS[sem] }}
                  >
                    {ROMAN_SEMESTERS[sem]}
                  </span>
                  <div>
                    <h2 className="font-display text-base font-bold leading-tight">
                      Semestre {ROMAN_SEMESTERS[sem]}
                    </h2>
                    <p className="font-mono text-[11px] text-[var(--text-muted)]">
                      {doneCore.length}/{semCourses.length} materias ({semDoneUC}/{semTotalUC} U.C.)
                    </p>
                  </div>
                </div>

                {markAction === 'approved' && !hasFilters && (
                  <button
                    type="button"
                    onClick={() => setSemesterApproved(sem, !allSemApproved)}
                    className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1 text-xs font-semibold text-[var(--text-secondary)] transition hover:border-[#0E8A4B] hover:text-[#0E8A4B]"
                  >
                    {allSemApproved ? 'Desmarcar todo' : 'Marcar todo'}
                  </button>
                )}
              </div>

              {filteredCore.length > 0 && (
                <div className="surface-card overflow-hidden rounded-xl">
                  {filteredCore.map((course) => (
                    <CourseRow
                      key={course.code}
                      course={course}
                      evaluation={evaluatedMap[course.code]}
                      recordedGrade={finalGrades[course.code]}
                      theme={theme}
                      onToggle={toggleCourse}
                      onInspect={onInspectCourse}
                    />
                  ))}
                </div>
              )}

              {filteredElect.length > 0 && (
                <div className="surface-card overflow-hidden rounded-xl border-dashed">
                  <div className="flex items-center justify-between bg-[var(--bg-subtle)]/80 px-3.5 py-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-bold text-[#B45309] dark:text-orange-300">
                      <Sparkles className="h-3.5 w-3.5" />
                      Electivas de Semestre {ROMAN_SEMESTERS[sem]}
                    </span>
                    <span className="font-mono text-[11px] text-[var(--text-muted)]">
                      {progress.approvedElectivesCount}/{CURRICULUM_META.electivesRequired} en total
                    </span>
                  </div>
                  {filteredElect.map((course) => (
                    <CourseRow
                      key={course.code}
                      course={course}
                      evaluation={evaluatedMap[course.code]}
                      recordedGrade={finalGrades[course.code]}
                      theme={theme}
                      onToggle={toggleCourse}
                      onInspect={onInspectCourse}
                    />
                  ))}
                </div>
              )}
            </section>
          );
        })}

        {hasFilters && visibleCount === 0 && (
          <div className="surface-card rounded-xl p-8 text-center">
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              No hay materias que coincidan con esos filtros.
            </p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Prueba limpiando la búsqueda o seleccionando otra área.
            </p>
          </div>
        )}

        {!hasFilters && (
          <TapSection
            tapCourses={curriculum.tap}
            approved={approved}
            progress={progress}
            onToggle={toggleCourse}
          />
        )}
      </div>
    </div>
  );
}
