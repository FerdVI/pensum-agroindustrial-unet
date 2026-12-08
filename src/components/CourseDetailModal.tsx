import { useEffect } from 'react';
import { ArrowRight, CheckCircle2, Clock, FlaskConical, Lock, X } from 'lucide-react';
import { AREA_META, ROMAN_SEMESTERS, type ResolvedCurriculum } from '../data';
import {
  evaluateCourseStatus,
  getTransitiveUnlocks,
  type CurriculumGraph,
} from '../engine/graph';
import { useAcademicStore } from '../store/useAcademicStore';
import type { Course } from '../types/academic';

interface CourseDetailModalProps {
  course: Course | null;
  curriculum: ResolvedCurriculum;
  approved: Set<string>;
  enrolled: Set<string>;
  currentUC: number;
  graph: CurriculumGraph;
  onClose: () => void;
}

export function CourseDetailModal({
  course,
  curriculum,
  approved,
  enrolled,
  currentUC,
  graph,
  onClose,
}: CourseDetailModalProps) {
  const finalGrades = useAcademicStore((s) => s.finalGrades);
  const setFinalGrade = useAcademicStore((s) => s.setFinalGrade);
  const toggleCourseAs = useAcademicStore((s) => s.toggleCourseAs);

  useEffect(() => {
    if (!course) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [course, onClose]);

  if (!course) return null;

  const evalStatus = evaluateCourseStatus(course, curriculum, approved, enrolled, currentUC);
  const area = AREA_META[course.area];
  const directUnlocks = (graph.dependents[course.code] ?? [])
    .map((k) => curriculum.byCode[k])
    .filter(Boolean);
  const totalUnlocks = getTransitiveUnlocks(course.code, graph.dependents).size;
  const recordedGrade = finalGrades[course.code];

  const handleSetState = (target: 'approved' | 'enrolled') => {
    toggleCourseAs(course.code, target);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="course-modal-title"
        className="surface-card max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-2xl p-5 sm:rounded-2xl sm:p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="rounded-md bg-[#0F4C64]/12 px-2 py-0.5 font-mono text-xs font-bold text-[#0F4C64] dark:bg-sky-400/15 dark:text-sky-300">
                {course.code}
              </span>
              <span className="rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 text-xs font-semibold text-[var(--text-secondary)]">
                Semestre {ROMAN_SEMESTERS[course.semester]}
              </span>
              <span className="rounded-md bg-amber-500/15 px-2 py-0.5 font-mono text-xs font-semibold text-amber-800 dark:text-amber-300">
                {course.uc} U.C.
              </span>
              {course.isLab && (
                <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/12 px-2 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  <FlaskConical className="h-3 w-3" />
                  Laboratorio
                </span>
              )}
            </div>
            <h3 id="course-modal-title" className="font-display mt-2 text-xl font-bold leading-snug">
              {course.name}
            </h3>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">{area.label}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Estado actual y botones rápidos */}
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => handleSetState('approved')}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
              evalStatus.status === 'approved'
                ? 'bg-[#0E8A4B] text-white'
                : 'border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:border-[#0E8A4B]'
            }`}
          >
            <CheckCircle2 className="h-4 w-4" />
            {evalStatus.status === 'approved' ? 'Aprobada ✓' : 'Marcar aprobada'}
          </button>
          <button
            type="button"
            onClick={() => handleSetState('enrolled')}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
              evalStatus.status === 'enrolled'
                ? 'bg-amber-500 text-slate-950'
                : 'border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:border-amber-500'
            }`}
          >
            <Clock className="h-4 w-4" />
            {evalStatus.status === 'enrolled' ? 'Inscrita este semestre' : 'Marcar inscrita'}
          </button>
        </div>

        {/* Nota definitiva rápida (si está aprobada y tiene U.C.) */}
        {evalStatus.status === 'approved' && course.uc > 0 && (
          <div className="subtle-panel mt-4 rounded-xl p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--text-primary)]">
                Nota definitiva (escala UNET 1–9)
              </span>
              {recordedGrade && (
                <button
                  type="button"
                  onClick={() => setFinalGrade(course.code, null)}
                  className="text-[11px] font-medium text-[var(--text-muted)] underline hover:text-[var(--text-primary)]"
                >
                  Quitar nota
                </button>
              )}
            </div>
            <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
              Opcional: se usa para calcular tu Índice Académico Acumulado (IRA).
            </p>
            <div className="mt-2.5 grid grid-cols-5 gap-1.5">
              {[5, 6, 7, 8, 9].map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setFinalGrade(course.code, recordedGrade === g ? null : g)}
                  className={`font-display rounded-lg border py-1.5 text-base font-bold transition ${
                    recordedGrade === g
                      ? 'border-[#0E8A4B] bg-[#0E8A4B] text-white'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[#0E8A4B]'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Prelaciones y correquisitos */}
        <div className="mt-4 space-y-3">
          <div className="subtle-panel rounded-xl p-3.5">
            <h4 className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-[var(--text-secondary)] uppercase">
              <Lock className="h-3.5 w-3.5" />
              Requisitos para inscribir
            </h4>
            {course.pre.length === 0 &&
            course.co.length === 0 &&
            !course.minUC &&
            !course.minPct ? (
              <p className="mt-1.5 text-xs text-[var(--text-muted)]">
                {curriculum.hasAnyPrerequisites
                  ? 'Sin prelaciones registradas.'
                  : 'Las prelaciones de esta materia estarán disponibles en una próxima actualización.'}
              </p>
            ) : (
              <ul className="mt-2 space-y-1.5 text-xs">
                {course.pre.map((code) => {
                  const target = curriculum.byCode[code];
                  const ok = approved.has(code);
                  return (
                    <li key={code} className="flex items-center justify-between gap-2">
                      <span>
                        <span className="font-mono text-[11px] text-[var(--text-muted)]">{code}</span>{' '}
                        <strong>{target?.name ?? code}</strong>
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          ok
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                        }`}
                      >
                        {ok ? 'Cumplida' : 'Falta aprobar'}
                      </span>
                    </li>
                  );
                })}
                {course.co.map((code) => {
                  const target = curriculum.byCode[code];
                  const ok = approved.has(code) || enrolled.has(code);
                  return (
                    <li key={`co-${code}`} className="flex items-center justify-between gap-2">
                      <span>
                        <span className="rounded bg-amber-500/15 px-1 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                          Correquisito
                        </span>{' '}
                        <strong>{target?.name ?? code}</strong>
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          ok
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                        }`}
                      >
                        {ok ? 'OK' : 'Ver en simultáneo'}
                      </span>
                    </li>
                  );
                })}
                {course.minUC && (
                  <li className="text-[var(--text-secondary)]">
                    Mínimo <strong>{course.minUC} U.C.</strong> aprobadas (llevas {currentUC}).
                  </li>
                )}
                {course.minPct && (
                  <li className="text-[var(--text-secondary)]">
                    Mínimo <strong>{course.minPct}%</strong> de las U.C. de la carrera.
                  </li>
                )}
              </ul>
            )}
          </div>

          <div className="subtle-panel rounded-xl p-3.5">
            <h4 className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-[var(--text-secondary)] uppercase">
              <ArrowRight className="h-3.5 w-3.5" />
              Materias que desbloquea ({totalUnlocks})
            </h4>
            {directUnlocks.length === 0 ? (
              <p className="mt-1.5 text-xs text-[var(--text-muted)]">
                No prela directamente otras materias registradas.
              </p>
            ) : (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {directUnlocks.map((d) => (
                  <span
                    key={d.code}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-xs font-medium"
                  >
                    <span className="font-mono text-[10px] text-[var(--text-muted)]">
                      S{ROMAN_SEMESTERS[d.semester]}
                    </span>{' '}
                    {d.name}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
