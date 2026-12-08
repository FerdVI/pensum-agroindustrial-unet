import { useMemo, useState } from 'react';
import {
  Ban,
  ChevronDown,
  Flame,
  GraduationCap,
  Minus,
  Pin,
  PinOff,
  Plus,
  Printer,
  RotateCcw,
  Sparkles,
  Zap,
} from 'lucide-react';
import { ROMAN_SEMESTERS, SEMESTER_COLORS, type ResolvedCurriculum } from '../data';
import { getTransitiveUnlocks } from '../engine/graph';
import { recommendCourses, type GraduationProjection } from '../engine/planner';
import { useAcademicStore } from '../store/useAcademicStore';
import type { Course } from '../types/academic';

interface PlannerViewProps {
  curriculum: ResolvedCurriculum;
  approved: Set<string>;
  enrolled: Set<string>;
  projection: GraduationProjection;
  onInspectCourse: (course: Course) => void;
}

export function PlannerView({
  curriculum,
  approved,
  enrolled,
  projection,
  onInspectCourse,
}: PlannerViewProps) {
  const mode = useAcademicStore((s) => s.mode);
  const setMode = useAcademicStore((s) => s.setMode);
  const limits = useAcademicStore((s) => s.limits);
  const bumpLimit = useAcademicStore((s) => s.bumpLimit);
  const excludedArr = useAcademicStore((s) => s.excluded);
  const pinnedArr = useAcademicStore((s) => s.pinned);
  const toggleExcluded = useAcademicStore((s) => s.toggleExcluded);
  const togglePinned = useAcademicStore((s) => s.togglePinned);
  const includeIntensives = useAcademicStore((s) => s.includeIntensives);
  const setIncludeIntensives = useAcademicStore((s) => s.setIncludeIntensives);

  const [expandedCode, setExpandedCode] = useState<string | null>(null);

  const excluded = useMemo(() => new Set(excludedArr), [excludedArr]);
  const pinned = useMemo(() => new Set(pinnedArr), [pinnedArr]);
  const approvedPlusEnrolled = useMemo(
    () => new Set([...approved, ...enrolled]),
    [approved, enrolled]
  );

  const activeLimit = limits[mode];
  const rec = useMemo(
    () => recommendCourses(curriculum, approvedPlusEnrolled, activeLimit, excluded, pinned),
    [curriculum, approvedPlusEnrolled, activeLimit, excluded, pinned]
  );

  const otherAvailable = useMemo(
    () => rec.candidates.filter((c) => !rec.pickedCodes.has(c.code)),
    [rec]
  );

  const excludedCourses = useMemo(
    () => excludedArr.map((k) => curriculum.byCode[k]).filter((c): c is Course => Boolean(c)),
    [excludedArr, curriculum]
  );

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      {/* Left column: Recommender */}
      <div className="space-y-4 lg:col-span-7">
        {/* Controls card */}
        <div className="surface-card rounded-2xl p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold">¿Qué te conviene inscribir?</h2>
            <div className="inline-grid grid-cols-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-1">
              <button
                type="button"
                onClick={() => setMode('sem')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  mode === 'sem'
                    ? 'bg-[#0F4C64] text-white shadow-xs dark:bg-sky-500 dark:text-slate-950'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                Semestre regular
              </button>
              <button
                type="button"
                onClick={() => setMode('int')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  mode === 'int'
                    ? 'bg-amber-500 text-slate-950 shadow-xs'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                Intensivo
              </button>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="subtle-panel rounded-xl p-3">
              <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                Máximo de U.C.
              </span>
              <div className="mt-1.5 flex items-center justify-between">
                <button
                  type="button"
                  aria-label="Reducir máximo de U.C."
                  onClick={() => bumpLimit(mode, 'uc', -1)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)]"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="font-display text-2xl font-bold text-[#0F4C64] tabular-nums dark:text-sky-300">
                  {activeLimit.uc}
                </span>
                <button
                  type="button"
                  aria-label="Aumentar máximo de U.C."
                  onClick={() => bumpLimit(mode, 'uc', 1)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)]"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="subtle-panel rounded-xl p-3">
              <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                Máximo de materias
              </span>
              <div className="mt-1.5 flex items-center justify-between">
                <button
                  type="button"
                  aria-label="Reducir máximo de materias"
                  onClick={() => bumpLimit(mode, 'maxCourses', -1)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)]"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="font-display text-2xl font-bold text-[#0F4C64] tabular-nums dark:text-sky-300">
                  {activeLimit.maxCourses}
                </span>
                <button
                  type="button"
                  aria-label="Aumentar máximo de materias"
                  onClick={() => bumpLimit(mode, 'maxCourses', 1)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)]"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Recommended list */}
        <div className="surface-card rounded-2xl p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-bold">Inscripción recomendada</h3>
              {enrolled.size > 0 && (
                <p className="text-xs text-[var(--text-muted)]">
                  Proyectado para el próximo periodo asumiendo que apruebas las {enrolled.size}{' '}
                  materias que estás cursando.
                </p>
              )}
            </div>
            {rec.picked.length > 0 && (
              <span className="rounded-full bg-[#0E8A4B]/12 px-3 py-1 font-mono text-xs font-bold text-[#0E8A4B] dark:text-emerald-300">
                {rec.countedCourses} mat. · {rec.totalUC} U.C.
              </span>
            )}
          </div>

          {rec.picked.length === 0 ? (
            <div className="subtle-panel mt-3 rounded-xl p-5 text-center text-xs text-[var(--text-secondary)]">
              {curriculum.core.every((c) => approvedPlusEnrolled.has(c.code))
                ? '¡Ya completaste todas las materias! Solo te resta el Trabajo de Aplicación Profesional (TAP).'
                : 'No hay materias disponibles con estos límites. Sube el máximo de U.C. o revisa tus exclusiones.'}
            </div>
          ) : (
            <div className="mt-3.5 space-y-2.5">
              {rec.picked.map((item) => {
                const c = item.course;
                const isOpen = expandedCode === c.code;
                const directDeps = (rec.graph.dependents[c.code] ?? [])
                  .filter((k) => !approvedPlusEnrolled.has(k))
                  .map((k) => curriculum.byCode[k])
                  .filter(Boolean);
                const directSet = new Set(directDeps.map((d) => d.code));
                const laterDeps = [
                  ...getTransitiveUnlocks(c.code, rec.graph.dependents, approvedPlusEnrolled),
                ]
                  .filter((k) => !directSet.has(k))
                  .map((k) => curriculum.byCode[k])
                  .filter(Boolean)
                  .sort((a, b) => a.semester - b.semester);

                return (
                  <div
                    key={c.code}
                    className="rounded-xl border border-[var(--border-subtle)] border-l-4 bg-[var(--bg-subtle)]/45 p-3"
                    style={{
                      borderLeftColor: item.isCritical
                        ? '#E09600'
                        : item.isElectiveSlot
                          ? '#C2410C'
                          : '#0E8A4B',
                    }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className="font-display rounded px-1.5 py-0.5 text-[10px] font-bold text-white"
                            style={{
                              backgroundColor: item.isElectiveSlot
                                ? SEMESTER_COLORS[0]
                                : SEMESTER_COLORS[c.semester],
                            }}
                          >
                            {item.isElectiveSlot ? 'EL' : ROMAN_SEMESTERS[c.semester]}
                          </span>
                          <button
                            type="button"
                            onClick={() => !item.isElectiveSlot && onInspectCourse(c)}
                            className="text-left text-sm font-bold hover:underline"
                          >
                            {c.name}
                          </button>
                          {!item.isElectiveSlot && (
                            <span className="font-mono text-[11px] text-[var(--text-muted)]">
                              {c.code}
                            </span>
                          )}
                        </div>

                        {/* Reason chips */}
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                          {item.pinned && (
                            <span className="inline-flex items-center gap-1 rounded bg-[#0F4C64]/15 px-1.5 py-0.5 font-semibold text-[#0F4C64] dark:text-sky-300">
                              <Pin className="h-3 w-3" />
                              Fijada por ti
                            </span>
                          )}
                          {item.isCritical && (
                            <span className="inline-flex items-center gap-1 rounded bg-amber-500/15 px-1.5 py-0.5 font-semibold text-amber-800 dark:text-amber-300">
                              <Flame className="h-3 w-3" />
                              Ruta crítica
                            </span>
                          )}
                          {!item.isElectiveSlot && item.unlocks > 0 && (
                            <button
                              type="button"
                              onClick={() => setExpandedCode(isOpen ? null : c.code)}
                              className="inline-flex items-center gap-1 rounded bg-emerald-500/12 px-1.5 py-0.5 font-semibold text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300"
                            >
                              Abre {item.unlocks} {item.unlocks === 1 ? 'materia' : 'materias'}
                              <ChevronDown
                                className={`h-3 w-3 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                              />
                            </button>
                          )}
                          {c.co.length > 0 && (
                            <span className="rounded bg-slate-500/15 px-1.5 py-0.5 text-[var(--text-secondary)]">
                              Correquisito: {c.co.map((k) => curriculum.byCode[k]?.name ?? k).join(', ')}
                            </span>
                          )}
                        </div>

                        {/* Elective options */}
                        {item.isElectiveSlot && item.electiveOptions && (
                          <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
                            Opciones disponibles:{' '}
                            <strong>{item.electiveOptions.map((e) => e.name).join(' · ')}</strong>
                          </p>
                        )}

                        {/* Expanded unlock chain */}
                        {isOpen && directDeps.length > 0 && (
                          <div className="mt-2.5 rounded-lg border border-dashed border-[#0E8A4B]/35 bg-[#0E8A4B]/[0.05] p-2.5 text-xs">
                            <p className="font-mono text-[10px] font-bold text-[var(--text-muted)] uppercase">
                              Desbloquea directamente:
                            </p>
                            <ul className="mt-1 space-y-1">
                              {directDeps.map((d) => (
                                <li key={d.code} className="flex items-center gap-1.5">
                                  <span className="font-mono text-[10px] font-bold text-[#0E8A4B]">
                                    S{ROMAN_SEMESTERS[d.semester]}
                                  </span>
                                  <span className="font-semibold">{d.name}</span>
                                </li>
                              ))}
                            </ul>
                            {laterDeps.length > 0 && (
                              <>
                                <p className="mt-2 font-mono text-[10px] font-bold text-[var(--text-muted)] uppercase">
                                  Y más adelante en cadena ({laterDeps.length}):
                                </p>
                                <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                                  {laterDeps.map((d) => d.name).join(' · ')}
                                </p>
                              </>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Right: UC + Pin/Exclude */}
                      <div className="flex shrink-0 flex-col items-end gap-1.5">
                        <span className="font-mono text-xs font-bold text-[var(--text-secondary)]">
                          {c.uc} U.C.
                        </span>
                        {!item.isElectiveSlot && (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => togglePinned(c.code)}
                              title={item.pinned ? 'Quitar prioridad' : 'Fijar como prioridad'}
                              className={`rounded-lg p-1 text-xs transition ${
                                item.pinned
                                  ? 'bg-[#0F4C64] text-white'
                                  : 'text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[#0F4C64]'
                              }`}
                            >
                              {item.pinned ? <PinOff className="h-3.5 w-3.5" /> : <Pin className="h-3.5 w-3.5" />}
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleExcluded(c.code)}
                              title="Marcar como no ofertada"
                              className="rounded-lg p-1 text-[var(--text-muted)] transition hover:bg-rose-500/10 hover:text-rose-600"
                            >
                              <Ban className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Other available + excluded */}
        <div className="surface-card rounded-2xl p-4 sm:p-5">
          <h3 className="font-display text-sm font-bold">
            Otras materias disponibles ({otherAvailable.length})
          </h3>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            Fija cualquier materia para darle prioridad en la recomendación o márcala como no
            ofertada este periodo.
          </p>

          {otherAvailable.length === 0 ? (
            <p className="mt-3 text-xs text-[var(--text-muted)]">
              No quedan otras materias disponibles fuera de la recomendación.
            </p>
          ) : (
            <div className="mt-3 max-h-72 divide-y divide-[var(--border-subtle)] overflow-y-auto pr-1">
              {otherAvailable.map((c) => (
                <div key={c.code} className="flex items-center justify-between gap-2 py-2 text-xs">
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className="font-display shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold text-white"
                      style={{ backgroundColor: SEMESTER_COLORS[c.semester] }}
                    >
                      {ROMAN_SEMESTERS[c.semester]}
                    </span>
                    <span className="truncate font-semibold">{c.name}</span>
                    <span className="shrink-0 font-mono text-[11px] text-[var(--text-muted)]">
                      {c.uc} UC
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => togglePinned(c.code)}
                      className="rounded-lg border border-[var(--border-subtle)] px-2 py-1 text-[11px] font-semibold hover:border-[#0F4C64] hover:text-[#0F4C64]"
                    >
                      Fijar
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleExcluded(c.code)}
                      className="rounded-lg border border-[var(--border-subtle)] px-2 py-1 text-[11px] font-semibold text-[var(--text-muted)] hover:border-rose-400 hover:text-rose-600"
                    >
                      No ofertada
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {excludedCourses.length > 0 && (
            <div className="mt-4 border-t border-[var(--border-subtle)] pt-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[var(--text-secondary)]">
                  Marcadas como no ofertadas ({excludedCourses.length})
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {excludedCourses.map((c) => (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => toggleExcluded(c.code)}
                    className="inline-flex items-center gap-1 rounded-full border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    <RotateCcw className="h-3 w-3" />
                    {c.name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right column: Graduation Route + Intensive Simulator */}
      <div className="space-y-4 lg:col-span-5">
        <div className="surface-card rounded-2xl p-4 sm:p-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold">Tu ruta hasta el grado</h2>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                {projection.complete
                  ? `${projection.regularTermCount} ${
                      projection.regularTermCount === 1 ? 'semestre regular' : 'semestres regulares'
                    }${
                      projection.intensiveTermCount > 0
                        ? ` + ${projection.intensiveTermCount} intensivos`
                        : ''
                    } + TAP (Semestre X).`
                  : 'Ajusta el máximo de U.C. para completar la proyección.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="no-print inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs font-semibold hover:bg-[var(--bg-subtle)]"
              title="Imprimir o guardar ruta en PDF"
            >
              <Printer className="h-3.5 w-3.5" />
              PDF
            </button>
          </div>

          {/* Intensive simulator toggle */}
          <div className="subtle-panel mt-3.5 flex items-center justify-between gap-3 rounded-xl p-3">
            <div className="flex items-start gap-2">
              <Zap className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
              <div>
                <div className="text-xs font-bold">Simulador de intensivos</div>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Incluye intensivos ({limits.int.uc} U.C. / {limits.int.maxCourses} mat.) entre
                  semestres.
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={includeIntensives}
              onClick={() => setIncludeIntensives(!includeIntensives)}
              className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                includeIntensives ? 'bg-[#0E8A4B]' : 'bg-[var(--border-strong)]'
              }`}
            >
              <span
                className={`block h-5 w-5 translate-y-0.5 rounded-full bg-white shadow-xs transition-transform ${
                  includeIntensives ? 'translate-x-5.5' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>

          {includeIntensives && (projection.semestersSavedByIntensive ?? 0) > 0 && (
            <div className="mt-2.5 flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              <Sparkles className="h-4 w-4 shrink-0" />
              Haciendo intensivos ahorras{' '}
              <strong>
                {projection.semestersSavedByIntensive}{' '}
                {projection.semestersSavedByIntensive === 1 ? 'semestre regular' : 'semestres regulares'}
              </strong>{' '}
              hasta llegar al TAP.
            </div>
          )}

          {/* Timeline */}
          <div className="mt-4 space-y-3">
            {projection.terms.map((term, idx) => (
              <div
                key={`${term.label}-${idx}`}
                className={`overflow-hidden rounded-xl border ${
                  term.isCurrent
                    ? 'border-amber-500/45 bg-amber-500/[0.04]'
                    : term.isIntensive
                      ? 'border-sky-500/35 bg-sky-500/[0.04]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
                }`}
              >
                <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)]/70 px-3.5 py-2">
                  <span className="font-display text-xs font-bold">{term.label}</span>
                  <span className="font-mono text-[11px] text-[var(--text-muted)]">
                    {term.countedCourses} mat. · {term.totalUC} U.C.
                  </span>
                </div>
                <ul className="divide-y divide-[var(--border-subtle)]/60 px-3.5 py-1.5">
                  {term.items.map((item) => (
                    <li
                      key={item.course.code}
                      className="flex items-center justify-between gap-2 py-1.5 text-xs"
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{
                            backgroundColor: item.isElectiveSlot
                              ? SEMESTER_COLORS[0]
                              : SEMESTER_COLORS[item.course.semester],
                          }}
                        />
                        <span className="truncate">{item.course.name}</span>
                      </span>
                      <span className="shrink-0 font-mono text-[11px] text-[var(--text-muted)]">
                        {item.course.uc} UC
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}

            {projection.complete && (
              <div className="overflow-hidden rounded-xl border border-[#0E8A4B]/50 bg-[#0E8A4B]/10">
                <div className="flex items-center justify-between bg-[#0E8A4B] px-3.5 py-2 text-white">
                  <span className="font-display inline-flex items-center gap-1.5 text-xs font-bold">
                    <GraduationCap className="h-4 w-4" />
                    Trabajo de Aplicación Profesional (TAP)
                  </span>
                  <span className="font-mono text-[11px] opacity-90">12 U.C.</span>
                </div>
                <p className="px-3.5 py-2.5 text-xs text-[var(--text-secondary)]">
                  Proyecto Especial de Grado o Pasantías Profesionales · ¡Listo para graduarte de
                  Ingeniero Agroindustrial UNET!
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
