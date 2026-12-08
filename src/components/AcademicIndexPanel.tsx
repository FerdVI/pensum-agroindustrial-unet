import { AlertTriangle, Award, TrendingUp } from 'lucide-react';
import { CURRICULUM_META, ROMAN_SEMESTERS } from '../data';
import type { AcademicIndexReport } from '../engine/grades';
import type { Course } from '../types/academic';

interface AcademicIndexPanelProps {
  indexReport: AcademicIndexReport;
  approvedCourses: Course[];
  finalGrades: Record<string, number>;
  onSetFinalGrade: (code: string, grade: number | null) => void;
}

export function AcademicIndexPanel({
  indexReport,
  approvedCourses,
  finalGrades,
  onSetFinalGrade,
}: AcademicIndexPanelProps) {
  return (
    <div className="surface-card rounded-xl p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display flex items-center gap-2 text-base font-bold">
          <Award className="h-4 w-4 text-amber-500" />
          Índice Académico UNET (IRA)
        </h2>
        <span className="font-mono text-[11px] text-[var(--text-muted)]">Escala 1–9</span>
      </div>

      <div className="mt-3.5 grid grid-cols-2 gap-3">
        <div className="subtle-panel rounded-lg p-3.5">
          <span className="text-xs font-medium text-[var(--text-secondary)]">Acumulado</span>
          <div className="font-display mt-1 text-3xl font-bold tabular-nums text-[#0F4C64] dark:text-white">
            {indexReport.accumulatedIndex !== null
              ? indexReport.accumulatedIndex.toFixed(2)
              : '—'}
          </div>
          <span className="text-[11px] text-[var(--text-muted)]">
            {indexReport.gradedCoursesCount} mat. ({indexReport.gradedUC} U.C.)
          </span>
        </div>

        <div className="subtle-panel rounded-lg p-3.5">
          <span className="text-xs font-medium text-[var(--text-secondary)]">Proyectado</span>
          <div className="font-display mt-1 flex items-baseline gap-1.5 text-3xl font-bold tabular-nums text-[#0B703D] dark:text-emerald-300">
            {indexReport.projectedIndex !== null ? indexReport.projectedIndex.toFixed(2) : '—'}
            {indexReport.projectedIndex !== null &&
              indexReport.accumulatedIndex !== null &&
              indexReport.projectedIndex > indexReport.accumulatedIndex && (
                <TrendingUp className="h-4 w-4" />
              )}
          </div>
          <span className="text-[11px] text-[var(--text-muted)]">
            {indexReport.projectedEnrolledUC > 0
              ? `Con ${indexReport.projectedEnrolledUC} U.C. cursando`
              : 'Evalúa tus inscritas'}
          </span>
        </div>
      </div>

      {indexReport.standing === 'riesgo' && (
        <div className="mt-3 flex items-start gap-2 rounded-lg border border-rose-500/35 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-300">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Tu índice está por debajo del mínimo reglamentario UNET (
            <strong>{CURRICULUM_META.unetRiskIndexThreshold.toFixed(2)}</strong>). Usa la
            calculadora para planificar tus próximos parciales.
          </span>
        </div>
      )}

      {indexReport.bySemester.length > 0 && (
        <div className="mt-4 space-y-2">
          <span className="text-xs font-bold text-[var(--text-secondary)]">
            Promedio por semestre
          </span>
          {indexReport.bySemester.map((s) => (
            <div key={s.semester} className="flex items-center gap-2.5 text-xs">
              <span className="font-mono w-11 text-[11px] font-semibold text-[var(--text-muted)]">
                Sem {ROMAN_SEMESTERS[s.semester]}
              </span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                <div
                  className="h-full rounded-full bg-[#0F4C64] dark:bg-emerald-400"
                  style={{ width: `${(s.index / 9) * 100}%` }}
                />
              </div>
              <span className="font-mono w-10 text-right font-bold tabular-nums">
                {s.index.toFixed(2)}
              </span>
            </div>
          ))}
        </div>
      )}

      <div className="mt-4 border-t border-[var(--border-subtle)] pt-4">
        <h3 className="text-xs font-bold text-[var(--text-secondary)]">
          Notas definitivas de materias aprobadas
        </h3>
        <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
          Selecciona la definitiva (5–9) para calcular tu Índice Académico Acumulado.
        </p>

        {approvedCourses.length === 0 ? (
          <div className="subtle-panel mt-3 rounded-lg p-4 text-center text-xs text-[var(--text-muted)]">
            Marca materias como aprobadas en <strong>Pensum</strong> para registrar sus definitivas
            aquí.
          </div>
        ) : (
          <div className="mt-3 max-h-96 divide-y divide-[var(--border-subtle)] overflow-y-auto pr-1">
            {approvedCourses.map((c) => {
              const val = finalGrades[c.code];
              return (
                <div
                  key={c.code}
                  className="flex items-center justify-between gap-2 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="truncate font-semibold">{c.name}</div>
                    <div className="font-mono text-[10px] text-[var(--text-muted)]">
                      Sem {ROMAN_SEMESTERS[c.semester]} · {c.uc} U.C.
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    {[5, 6, 7, 8, 9].map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => onSetFinalGrade(c.code, val === g ? null : g)}
                        className={`font-mono h-6 w-6 rounded-md text-[11px] font-bold transition ${
                          val === g
                            ? 'bg-[#0E8A4B] text-white'
                            : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:bg-[#0E8A4B]/20'
                        }`}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
