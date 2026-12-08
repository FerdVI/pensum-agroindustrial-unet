import { useMemo, useState } from 'react';
import { Calculator, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { hasCourse, type ResolvedCurriculum } from '../data';
import {
  calculateCourseGrade,
  convertUnetScore,
  createDefaultCourseGrades,
  type AcademicIndexReport,
} from '../engine/grades';
import { useAcademicStore } from '../store/useAcademicStore';
import type { Course } from '../types/academic';
import { AcademicIndexPanel } from './AcademicIndexPanel';

interface GradesViewProps {
  curriculum: ResolvedCurriculum;
  approved: Set<string>;
  enrolled: Set<string>;
  indexReport: AcademicIndexReport;
}

export function GradesView({ curriculum, approved, enrolled, indexReport }: GradesViewProps) {
  const courseGrades = useAcademicStore((s) => s.courseGrades);
  const selectedGradeKey = useAcademicStore((s) => s.selectedGradeKey);
  const setSelectedGradeKey = useAcademicStore((s) => s.setSelectedGradeKey);
  const updateEvaluation = useAcademicStore((s) => s.updateEvaluation);
  const addEvaluation = useAcademicStore((s) => s.addEvaluation);
  const removeEvaluation = useAcademicStore((s) => s.removeEvaluation);
  const setEvaluationCount = useAcademicStore((s) => s.setEvaluationCount);
  const setGradeGoal = useAcademicStore((s) => s.setGradeGoal);
  const resetCourseGrades = useAcademicStore((s) => s.resetCourseGrades);
  const finalGrades = useAcademicStore((s) => s.finalGrades);
  const setFinalGrade = useAcademicStore((s) => s.setFinalGrade);

  const [quickConvert, setQuickConvert] = useState('');

  const enrolledCourses = useMemo(
    () =>
      [...enrolled]
        .map((code) => curriculum.byCode[code])
        .filter((c): c is Course => Boolean(c && c.uc > 0)),
    [enrolled, curriculum]
  );

  const approvedGradedCandidates = useMemo(
    () =>
      [...approved]
        .map((code) => curriculum.byCode[code])
        .filter((c): c is Course => Boolean(c && c.uc > 0))
        .sort((a, b) => a.semester - b.semester || a.name.localeCompare(b.name)),
    [approved, curriculum]
  );

  const activeKey =
    selectedGradeKey === 'libre' || hasCourse(curriculum, selectedGradeKey)
      ? selectedGradeKey
      : 'libre';
  const activeState = courseGrades[activeKey] ?? createDefaultCourseGrades();
  const calc = useMemo(() => calculateCourseGrade(activeState.evaluations), [activeState.evaluations]);

  const neededSelected = calc.neededForGoal(activeState.goal);
  const quickNum = quickConvert === '' ? null : Number(quickConvert);

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      {/* Izquierda: Calculadora por materia */}
      <div className="space-y-4 lg:col-span-7">
        <div className="surface-card rounded-xl p-4 sm:p-5">
          <h2 className="font-display flex items-center gap-2 text-base font-bold">
            <Calculator className="h-4 w-4 text-[#0F4C64] dark:text-sky-300" />
            Calculadora UNET: ¿Cuánto me falta?
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            Escala oficial 1–100 a 1–9. Guarda tus parciales de forma independiente para cada
            materia inscrita.
          </p>

          <div className="mt-3.5">
            <label
              htmlFor="grade-course-select"
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              Materia a calcular
            </label>
            <select
              id="grade-course-select"
              value={activeKey}
              onChange={(e) => setSelectedGradeKey(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] focus:border-[#0F4C64] focus:outline-none"
            >
              <option value="libre" className="bg-[var(--bg-surface)]">
                Cálculo libre (sin materia)
              </option>
              {enrolledCourses.length > 0 && (
                <optgroup label="Inscritas este semestre">
                  {enrolledCourses.map((c) => (
                    <option key={c.code} value={c.code} className="bg-[var(--bg-surface)]">
                      {c.name} ({c.uc} U.C.)
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
          </div>

          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-[var(--text-secondary)]">
              Cantidad de parciales:
            </span>
            <div className="flex gap-1.5">
              {[2, 3, 4, 5, 6].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setEvaluationCount(activeKey, n)}
                  className={`font-display h-8 w-8 rounded-lg border text-sm font-bold transition ${
                    activeState.evaluations.length === n
                      ? 'border-[#0F4C64] bg-[#0F4C64] text-white dark:border-sky-400 dark:bg-sky-500 dark:text-slate-950'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-3.5 space-y-2">
            <div className="grid grid-cols-[1fr_72px_74px_46px_30px] gap-1.5 px-1 text-[11px] font-medium text-[var(--text-muted)]">
              <span>Evaluación</span>
              <span className="text-center">Peso %</span>
              <span className="text-center">Nota 1–100</span>
              <span className="text-center">1–9</span>
              <span />
            </div>

            {activeState.evaluations.map((ev, idx) => {
              const scoreNum = ev.score === '' ? null : Number(ev.score);
              return (
                <div
                  key={ev.id}
                  className="grid grid-cols-[1fr_72px_74px_46px_30px] items-center gap-1.5"
                >
                  <input
                    type="text"
                    value={ev.label}
                    onChange={(e) => updateEvaluation(activeKey, ev.id, 'label', e.target.value)}
                    placeholder={`Parcial ${idx + 1}`}
                    aria-label="Nombre de evaluación"
                    className="min-w-0 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-2 text-xs font-medium focus:border-[#0F4C64] focus:outline-none"
                  />
                  <div className="relative">
                    <input
                      type="number"
                      inputMode="decimal"
                      min={0}
                      max={100}
                      value={ev.weight}
                      onChange={(e) =>
                        updateEvaluation(
                          activeKey,
                          ev.id,
                          'weight',
                          e.target.value === '' ? '' : Number(e.target.value)
                        )
                      }
                      aria-label="Porcentaje"
                      className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-2 pr-5 pl-2 text-center font-mono text-xs focus:border-[#0F4C64] focus:outline-none"
                    />
                    <span className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 text-[11px] text-[var(--text-muted)]">
                      %
                    </span>
                  </div>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={100}
                    placeholder="—"
                    value={ev.score}
                    onChange={(e) =>
                      updateEvaluation(
                        activeKey,
                        ev.id,
                        'score',
                        e.target.value === '' ? '' : Number(e.target.value)
                      )
                    }
                    aria-label="Nota sobre 100"
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-2 text-center font-mono text-xs focus:border-[#0F4C64] focus:outline-none"
                  />
                  <div className="text-center font-mono text-xs font-bold text-[#0B703D] dark:text-emerald-300">
                    {scoreNum !== null && Number.isFinite(scoreNum)
                      ? convertUnetScore(scoreNum).toFixed(1)
                      : '–'}
                  </div>
                  <button
                    type="button"
                    onClick={() => removeEvaluation(activeKey, ev.id)}
                    aria-label="Eliminar parcial"
                    className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-rose-500/10 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => addEvaluation(activeKey)}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-semibold hover:bg-[var(--bg-surface)]"
            >
              <Plus className="h-3.5 w-3.5" />
              Agregar parcial
            </button>
            <button
              type="button"
              onClick={() => resetCourseGrades(activeKey)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reiniciar
            </button>
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-semibold">
            <span
              className={`rounded-md px-2.5 py-0.5 ${
                calc.weightValid
                  ? 'bg-emerald-500/12 text-emerald-800 dark:text-emerald-300'
                  : 'bg-amber-500/15 text-amber-900 dark:text-amber-300'
              }`}
            >
              Total: {+calc.sumWeight.toFixed(1)}%{calc.weightValid ? '' : ' (debe sumar 100%)'}
            </span>
            <span className="rounded-md bg-[var(--bg-subtle)] px-2.5 py-0.5 text-[var(--text-secondary)]">
              Evaluado: {+calc.evaluatedWeight.toFixed(1)}%
            </span>
            <span className="rounded-md bg-[var(--bg-subtle)] px-2.5 py-0.5 text-[var(--text-secondary)]">
              Pendiente: {+calc.pendingWeight.toFixed(1)}%
            </span>
          </div>

          <div className="mt-4 border-t border-[var(--border-subtle)] pt-4">
            <span className="text-xs font-bold text-[var(--text-secondary)]">
              Meta de nota definitiva (1–9)
            </span>
            <div className="mt-2 grid grid-cols-5 gap-2">
              {[5, 6, 7, 8, 9].map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGradeGoal(activeKey, g)}
                  className={`font-display flex flex-col items-center rounded-lg border py-2 text-lg font-bold transition ${
                    activeState.goal === g
                      ? 'border-[#0E8A4B] bg-[#0E8A4B] text-white'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:border-[#0E8A4B]'
                  }`}
                >
                  <span>{g}</span>
                  {g === 5 && <span className="text-[10px] font-medium opacity-85">Aprobar</span>}
                </button>
              ))}
            </div>

            <div className="mt-4 flex items-baseline justify-between">
              <span className="text-xs text-[var(--text-secondary)]">Acumulado actual</span>
              <span className="font-display text-2xl font-bold tabular-nums">
                {calc.accumulated.toFixed(2)}{' '}
                <span className="text-xs font-medium text-[var(--text-muted)]">/ 9.00</span>
              </span>
            </div>
            <div className="relative mt-1.5 h-2.5 w-full rounded-full bg-[var(--bg-subtle)]">
              <div
                className="h-full rounded-full bg-[#0E8A4B] transition-all"
                style={{ width: `${Math.min(100, (calc.accumulated / 9) * 100)}%` }}
              />
              <div
                title="4.50 puntos = aprueba con 5"
                style={{ left: '50%' }}
                className="absolute -top-1 -bottom-1 w-0.5 bg-amber-500"
              />
            </div>

            <div className="mt-3.5">
              {!calc.weightValid ? (
                <div className="rounded-lg border border-amber-500/35 bg-amber-500/10 p-4 text-center text-xs font-semibold text-amber-900 dark:text-amber-300">
                  Ajusta los porcentajes para que sumen exactamente 100%.
                </div>
              ) : calc.pendingWeight <= 0 ? (
                <div
                  className={`rounded-lg border p-4 text-center ${
                    calc.currentRoundedFinal >= 5
                      ? 'border-emerald-500/35 bg-emerald-500/10'
                      : 'border-rose-500/35 bg-rose-500/10'
                  }`}
                >
                  <div className="text-xs font-medium text-[var(--text-secondary)]">
                    Nota definitiva
                  </div>
                  <div className="font-display text-4xl font-bold">{calc.currentRoundedFinal}</div>
                  <div className="mt-0.5 text-xs font-semibold">
                    {calc.accumulated.toFixed(2)} redondeado (
                    {calc.currentRoundedFinal >= 5 ? 'Aprobada' : 'Reprobada'})
                  </div>
                </div>
              ) : neededSelected === 0 ? (
                <div className="rounded-lg border border-emerald-500/35 bg-emerald-500/10 p-4 text-center">
                  <div className="text-xs font-medium text-emerald-800 dark:text-emerald-300">
                    Meta: {activeState.goal}
                  </div>
                  <div className="font-display text-3xl font-bold text-[#0B703D] dark:text-emerald-300">
                    Ya la aseguraste
                  </div>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    Con lo que llevas ya alcanzas {activeState.goal} de definitiva.
                  </p>
                </div>
              ) : neededSelected === null ? (
                <div className="rounded-lg border border-rose-500/35 bg-rose-500/10 p-4 text-center">
                  <div className="text-xs font-medium text-rose-700 dark:text-rose-400">
                    Meta: {activeState.goal}
                  </div>
                  <div className="font-display text-3xl font-bold text-rose-700 dark:text-rose-400">
                    No alcanza
                  </div>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    Incluso con 100 en lo restante, lo máximo alcanzable es{' '}
                    <strong>{calc.maxFinal}</strong>.
                  </p>
                </div>
              ) : (
                <div className="rounded-lg border border-[#0F4C64]/30 bg-[#0F4C64]/[0.06] p-4 text-center dark:border-sky-400/30 dark:bg-sky-400/10">
                  <div className="text-xs font-medium text-[var(--text-secondary)]">
                    Para sacar {activeState.goal} necesitas
                  </div>
                  <div className="font-display text-4xl font-bold text-[#0F4C64] dark:text-sky-300">
                    {neededSelected}
                    <span className="text-lg font-medium text-[var(--text-muted)]">/100</span>
                  </div>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    {calc.pendingCount > 1
                      ? `En cada uno de los ${calc.pendingCount} parciales pendientes`
                      : 'En el parcial pendiente'}{' '}
                    ({+calc.pendingWeight.toFixed(1)}% restante, equivale a{' '}
                    <strong>{convertUnetScore(neededSelected).toFixed(1)}</strong> de 9).
                  </p>
                </div>
              )}

              {calc.weightValid && calc.pendingWeight > 0 && (
                <div className="mt-3 grid grid-cols-5 gap-1.5">
                  {[5, 6, 7, 8, 9].map((g) => {
                    const req = calc.neededForGoal(g);
                    return (
                      <div
                        key={g}
                        className={`rounded-lg border p-2 text-center ${
                          g === activeState.goal
                            ? 'border-[#0E8A4B] bg-[#0E8A4B]/10'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)]'
                        }`}
                      >
                        <div className="font-mono text-[10px] text-[var(--text-muted)]">
                          Def. {g}
                        </div>
                        <div className="font-display text-base font-bold">
                          {req === 0 ? '✓' : req === null ? '✗' : req}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Conversor rápido */}
        <div className="surface-card flex flex-wrap items-center justify-between gap-3 rounded-xl p-4">
          <div>
            <h3 className="font-display text-sm font-bold">Conversor rápido UNET</h3>
            <p className="text-xs text-[var(--text-muted)]">Escala base 100 a escala 1–9</p>
          </div>
          <div className="flex items-center gap-2.5">
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={100}
              value={quickConvert}
              onChange={(e) => setQuickConvert(e.target.value)}
              placeholder="1 a 100"
              aria-label="Nota sobre 100 para convertir"
              className="w-24 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 py-2 text-center font-mono text-sm font-bold focus:border-[#0F4C64] focus:outline-none"
            />
            <span className="text-xs text-[var(--text-muted)]">=</span>
            <span className="font-display min-w-[52px] text-center text-2xl font-bold text-[#0B703D] dark:text-emerald-300">
              {quickNum !== null && Number.isFinite(quickNum)
                ? convertUnetScore(quickNum).toFixed(1)
                : '–'}
            </span>
          </div>
        </div>
      </div>

      {/* Derecha: Índice Académico (IRA) unificado */}
      <div className="lg:col-span-5">
        <AcademicIndexPanel
          indexReport={indexReport}
          approvedCourses={approvedGradedCandidates}
          finalGrades={finalGrades}
          onSetFinalGrade={setFinalGrade}
        />
      </div>
    </div>
  );
}
