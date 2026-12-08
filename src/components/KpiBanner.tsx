import { Award, BookCheck, Clock, GraduationCap, Sparkles } from 'lucide-react';
import { CURRICULUM_META, SEMESTER_COLORS, type ResolvedCurriculum } from '../data';
import type { ProgressSummary } from '../engine/graph';
import type { AcademicIndexReport } from '../engine/grades';
import type { GraduationProjection } from '../engine/planner';

interface KpiBannerProps {
  curriculum: ResolvedCurriculum;
  approved: Set<string>;
  enrolledCount: number;
  progress: ProgressSummary;
  indexReport: AcademicIndexReport;
  projection: GraduationProjection;
  onGoToNotas: () => void;
  onGoToPlan: () => void;
}

const STANDING_BADGE: Record<
  AcademicIndexReport['standing'],
  { label: string; className: string }
> = {
  'sin-datos': {
    label: 'Sin notas',
    className: 'bg-[var(--bg-subtle)] text-[var(--text-muted)]',
  },
  riesgo: {
    label: 'Alerta (< 5.10)',
    className: 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
  },
  regular: {
    label: 'Regular',
    className: 'bg-sky-500/15 text-sky-800 dark:text-sky-300',
  },
  destacado: {
    label: 'Destacado',
    className: 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300',
  },
  excelencia: {
    label: 'Excelencia',
    className: 'bg-amber-500/15 text-amber-800 dark:text-amber-300',
  },
};

export function KpiBanner({
  curriculum,
  approved,
  enrolledCount,
  progress,
  indexReport,
  projection,
  onGoToNotas,
  onGoToPlan,
}: KpiBannerProps) {
  const standing = STANDING_BADGE[indexReport.standing];

  // Segmentos de la barra por semestre usando constantes del currículo
  const segments: Array<{ key: string; pct: number; color: string; title: string }> = [];
  for (let s = 1; s <= 9; s++) {
    const semUC = curriculum.core
      .filter((c) => c.semester === s && approved.has(c.code))
      .reduce((sum, c) => sum + c.uc, 0);
    if (semUC > 0) {
      segments.push({
        key: `s-${s}`,
        pct: (semUC / progress.totalUC) * 100,
        color: SEMESTER_COLORS[s],
        title: `Semestre ${s}: ${semUC} U.C.`,
      });
    }
  }
  const electUC = progress.approvedElectivesCount * CURRICULUM_META.electiveUC;
  if (electUC > 0) {
    segments.push({
      key: 'elect',
      pct: (electUC / progress.totalUC) * 100,
      color: SEMESTER_COLORS[0],
      title: `Electivas: ${electUC} U.C.`,
    });
  }
  const tapApproved = curriculum.tap.some((t) => approved.has(t.code));
  if (tapApproved) {
    segments.push({
      key: 'tap',
      pct: (CURRICULUM_META.tapUC / progress.totalUC) * 100,
      color: SEMESTER_COLORS[10],
      title: `TAP: ${CURRICULUM_META.tapUC} U.C.`,
    });
  }

  return (
    <section
      aria-label="Resumen de avance académico"
      className="hero-sheet overflow-hidden rounded-xl"
    >
      {/* Bloque superior: créditos y barra segmentada */}
      <div className="p-4 sm:p-5">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium text-[var(--text-secondary)]">
              Progreso acumulado del pensum
            </p>
            <div className="mt-0.5 flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
              <span className="font-display text-3xl font-bold tracking-tight text-[#0F4C64] tabular-nums sm:text-4xl dark:text-white">
                {progress.approvedUC}
              </span>
              <span className="text-sm text-[var(--text-secondary)]">
                de {progress.totalUC} U.C. aprobadas
              </span>
              <span className="rounded bg-[#0E8A4B]/12 px-2 py-0.5 font-mono text-xs font-bold text-[#0B703D] dark:bg-emerald-400/15 dark:text-emerald-300">
                {progress.completionPct.toFixed(1)}%
              </span>
            </div>
          </div>

          {enrolledCount > 0 && (
            <div className="inline-flex items-center gap-2 self-start rounded-lg border border-amber-500/35 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-900 sm:self-auto dark:text-amber-300">
              <span className="h-2 w-2 rounded-full bg-amber-500" />
              Cursando {enrolledCount} {enrolledCount === 1 ? 'materia' : 'materias'} (
              {progress.enrolledUC} U.C.)
            </div>
          )}
        </div>

        <div
          className="mt-3.5 flex h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]"
          role="progressbar"
          aria-valuenow={progress.completionPct}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          {segments.map((seg) => (
            <div
              key={seg.key}
              title={seg.title}
              style={{ width: `${seg.pct}%`, backgroundColor: seg.color }}
              className="h-full transition-all duration-300"
            />
          ))}
        </div>
      </div>

      {/* Ledger de 4 indicadores separados por reglas finas (sin tarjetas anidadas repetitivas) */}
      <div className="grid grid-cols-2 divide-x divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)] bg-[var(--bg-subtle)]/45 lg:grid-cols-4 lg:divide-y-0">
        <div className="px-4 py-3">
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>Materias aprobadas</span>
            <BookCheck className="h-3.5 w-3.5 text-[#0E8A4B] dark:text-emerald-400" />
          </div>
          <div className="font-display mt-1 text-xl font-bold tabular-nums">
            {progress.approvedCoreCount}
            <span className="text-sm font-medium text-[var(--text-muted)]">
              /{progress.totalCoreCount}
            </span>
          </div>
          <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
            Electivas: {progress.approvedElectivesCount} de {progress.requiredElectivesCount}
          </p>
        </div>

        <div className="px-4 py-3">
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>Disponibles ahora</span>
            <Sparkles className="h-3.5 w-3.5 text-[#0F4C64] dark:text-sky-300" />
          </div>
          <div className="font-display mt-1 text-xl font-bold tabular-nums">
            {progress.availableCount}
          </div>
          <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
            {progress.lockedCount > 0
              ? `${progress.lockedCount} bloqueadas por prelación`
              : 'Sin bloqueos activos'}
          </p>
        </div>

        <button
          type="button"
          onClick={onGoToNotas}
          className="px-4 py-3 text-left transition-colors hover:bg-[var(--bg-subtle)]"
        >
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>Índice acumulado</span>
            <Award className="h-3.5 w-3.5 text-[#C98600] dark:text-amber-400" />
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-display text-xl font-bold tabular-nums">
              {indexReport.accumulatedIndex !== null
                ? indexReport.accumulatedIndex.toFixed(2)
                : '—'}
            </span>
            <span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${standing.className}`}>
              {standing.label}
            </span>
          </div>
          <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
            {indexReport.projectedIndex !== null && indexReport.projectedEnrolledUC > 0
              ? `Proyectado: ${indexReport.projectedIndex.toFixed(2)}`
              : indexReport.gradedUC > 0
                ? `Base de ${indexReport.gradedUC} U.C. (escala 1–9)`
                : 'Registrar notas definitivas'}
          </p>
        </button>

        <button
          type="button"
          onClick={onGoToPlan}
          className="px-4 py-3 text-left transition-colors hover:bg-[var(--bg-subtle)]"
        >
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>Ruta al grado</span>
            {progress.allCoursesCompleted ? (
              <GraduationCap className="h-3.5 w-3.5 text-[#0E8A4B]" />
            ) : (
              <Clock className="h-3.5 w-3.5 text-[#0F4C64] dark:text-sky-300" />
            )}
          </div>
          <div className="font-display mt-1 text-xl font-bold tabular-nums">
            {projection.complete ? (
              <>
                {projection.regularTermCount + 1}{' '}
                <span className="text-xs font-medium text-[var(--text-muted)]">semestres</span>
              </>
            ) : (
              '—'
            )}
          </div>
          <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
            {progress.allCoursesCompleted ? 'Lista para inscribir TAP' : 'Incluye TAP en semestre X'}
          </p>
        </button>
      </div>
    </section>
  );
}
