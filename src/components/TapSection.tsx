import { GraduationCap } from 'lucide-react';
import { CURRICULUM_META, SEMESTER_COLORS, TAP_TESIS_MIN_UC } from '../data';
import type { ProgressSummary } from '../engine/graph';
import type { Course } from '../types/academic';

interface TapSectionProps {
  tapCourses: Course[];
  approved: Set<string>;
  progress: ProgressSummary;
  onToggle: (code: string) => void;
}

export function TapSection({ tapCourses, approved, progress, onToggle }: TapSectionProps) {
  return (
    <section className="space-y-2 pt-2">
      <div className="flex items-center gap-2.5 px-1">
        <span
          className="font-display inline-flex h-7 min-w-[36px] items-center justify-center rounded-lg px-2 text-xs font-bold text-white"
          style={{ backgroundColor: SEMESTER_COLORS[10] }}
        >
          X
        </span>
        <div>
          <h2 className="font-display text-base font-bold leading-tight">
            Semestre X: Trabajo de Aplicación Profesional (TAP)
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            {CURRICULUM_META.tapUC} U.C., elige una modalidad para culminar la carrera.
          </p>
        </div>
      </div>

      <div className="surface-card grid gap-3 rounded-xl p-4 sm:grid-cols-2">
        {tapCourses.map((tapCourse) => {
          const isTesis = tapCourse.tapModality === 'tesis';
          const eligible = isTesis ? progress.tesisEligible : progress.pasantiasEligible;
          const missingUC = isTesis ? progress.tesisMissingUC : progress.pasantiasMissingUC;
          const reqUC = isTesis ? TAP_TESIS_MIN_UC : CURRICULUM_META.courseUC;
          const pct = Math.min(100, Math.round((progress.approvedUC / reqUC) * 100));
          const done = approved.has(tapCourse.code);

          return (
            <button
              key={tapCourse.code}
              type="button"
              onClick={() => onToggle(tapCourse.code)}
              className={`rounded-lg border p-3.5 text-left transition ${
                done
                  ? 'border-[#0E8A4B] bg-[#0E8A4B]/8'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)]/50 hover:border-[var(--border-strong)]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <GraduationCap className="h-4 w-4 text-[#0E8A4B]" />
                  <span className="font-display text-sm font-bold">
                    {isTesis ? 'Proyecto Especial de Grado' : 'Pasantías Profesionales'}
                  </span>
                </div>
                <span className="font-mono text-[11px] font-semibold text-[var(--text-muted)]">
                  {tapCourse.code}
                </span>
              </div>

              <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
                Requisito referencial:{' '}
                <strong>
                  {isTesis
                    ? `${CURRICULUM_META.tapTesisMinPct}% de U.C. (${TAP_TESIS_MIN_UC} U.C.)`
                    : `100% de materias (${CURRICULUM_META.courseUC} U.C.)`}
                </strong>
              </p>

              <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--border-subtle)]">
                <div
                  className="h-full rounded-full bg-[#0E8A4B] transition-all"
                  style={{ width: `${pct}%` }}
                />
              </div>

              <div className="mt-2 flex items-center justify-between text-[11px] font-semibold">
                {done ? (
                  <span className="text-[#0B703D] dark:text-emerald-300">
                    Aprobado. Carrera completada.
                  </span>
                ) : eligible ? (
                  <span className="text-[#0B703D] dark:text-emerald-300">
                    Cumples requisito. Toca para marcar.
                  </span>
                ) : (
                  <span className="text-[var(--text-muted)]">Te faltan {missingUC} U.C.</span>
                )}
                <span className="font-mono text-[var(--text-secondary)]">
                  {CURRICULUM_META.tapUC} U.C.
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
