import { Check, Clock, FlaskConical, Info, Lock } from 'lucide-react';
import { AREA_META } from '../data';
import type { CourseEvaluation } from '../engine/graph';
import type { Course, ThemeMode } from '../types/academic';

interface CourseRowProps {
  course: Course;
  evaluation: CourseEvaluation;
  recordedGrade?: number;
  theme: ThemeMode;
  onToggle: (code: string) => void;
  onInspect: (course: Course) => void;
}

export function CourseRow({
  course,
  evaluation,
  recordedGrade,
  theme,
  onToggle,
  onInspect,
}: CourseRowProps) {
  const isApproved = evaluation.status === 'approved';
  const isEnrolled = evaluation.status === 'enrolled';
  const isLocked = evaluation.status === 'locked';
  const area = AREA_META[course.area];
  const isDark = theme === 'dark';

  return (
    <div
      className={`group flex items-center gap-3 border-t border-[var(--border-subtle)] px-3.5 py-2.5 transition-colors first:border-t-0 hover:bg-[var(--bg-subtle)]/65 ${
        isEnrolled ? 'bg-amber-500/[0.05]' : ''
      }`}
    >
      <button
        type="button"
        onClick={() => onToggle(course.code)}
        className="flex min-w-0 flex-1 items-center gap-3 text-left focus-visible:rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F4C64]"
        aria-pressed={isApproved || isEnrolled}
      >
        <span
          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
            isApproved
              ? 'border-[#0E8A4B] bg-[#0E8A4B] text-white'
              : isEnrolled
                ? 'border-amber-500 bg-amber-500 text-slate-950'
                : isLocked
                  ? 'border-[var(--border-strong)] bg-[var(--bg-subtle)] text-[var(--text-muted)]'
                  : 'border-[var(--border-strong)] bg-[var(--bg-surface)] group-hover:border-[#0F4C64]'
          }`}
        >
          {isApproved && <Check className="h-3.5 w-3.5 stroke-[3]" />}
          {isEnrolled && <Clock className="h-3 w-3 stroke-[2.8]" />}
          {isLocked && <Lock className="h-3 w-3" />}
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span
              className={`text-sm font-semibold leading-snug ${
                isApproved
                  ? 'text-[var(--text-muted)] line-through decoration-[#0E8A4B]/50'
                  : 'text-[var(--text-primary)]'
              }`}
            >
              {course.name}
            </span>
            {course.isLab && (
              <span className="inline-flex items-center gap-0.5 rounded bg-emerald-500/12 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800 dark:text-emerald-300">
                <FlaskConical className="h-2.5 w-2.5" />
                Lab
              </span>
            )}
          </div>

          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="font-mono text-[var(--text-muted)]">{course.code}</span>
            <span
              className="rounded px-1.5 py-0.5 text-[10px] font-semibold"
              style={{
                color: isDark ? area.colorDark : area.color,
                backgroundColor: isDark ? area.bgDark : area.bgLight,
              }}
            >
              {area.short}
            </span>

            {isApproved && (
              <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-semibold text-emerald-800 dark:text-emerald-300">
                Aprobada
              </span>
            )}
            {isEnrolled && (
              <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-semibold text-amber-900 dark:text-amber-300">
                Cursando
              </span>
            )}
            {evaluation.status === 'available' && (
              <span className="rounded bg-sky-500/12 px-1.5 py-0.5 font-semibold text-[#0F4C64] dark:text-sky-300">
                Disponible
              </span>
            )}
            {evaluation.status === 'available' && evaluation.pendingCoreqs.length > 0 && (
              <span className="text-[var(--text-muted)]">
                junto con {evaluation.pendingCoreqs.map((c) => c.name).join(', ')}
              </span>
            )}
            {isLocked && (
              <>
                <span className="rounded bg-slate-500/15 px-1.5 py-0.5 font-semibold text-[var(--text-secondary)]">
                  Bloqueada
                </span>
                <span className="text-[var(--text-muted)]">
                  Falta: {evaluation.missing.join(', ')}
                </span>
              </>
            )}
          </div>
        </div>
      </button>

      <div className="flex shrink-0 items-center gap-2">
        {isApproved && course.uc > 0 && (
          <button
            type="button"
            onClick={() => onInspect(course)}
            title="Registrar o editar nota definitiva (1–9)"
            className={`rounded-md border px-2 py-0.5 font-mono text-[11px] font-bold transition ${
              recordedGrade
                ? 'border-[#0E8A4B]/40 bg-[#0E8A4B]/10 text-[#0B703D] dark:text-emerald-300'
                : 'border-dashed border-[var(--border-strong)] text-[var(--text-muted)] hover:border-[#0F4C64] hover:text-[var(--text-primary)]'
            }`}
          >
            {recordedGrade ? `Nota ${recordedGrade}` : '+ Nota'}
          </button>
        )}
        <span className="min-w-[44px] text-right font-mono text-xs font-semibold text-[var(--text-secondary)] tabular-nums">
          {course.uc} U.C.
        </span>
        <button
          type="button"
          onClick={() => onInspect(course)}
          aria-label={`Detalles de ${course.name}`}
          className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-muted)] transition hover:bg-[var(--bg-subtle)] hover:text-[#0F4C64] dark:hover:text-sky-300"
        >
          <Info className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
