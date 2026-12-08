import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Clock,
  Eye,
  Info,
  Lock,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import {
  MAX_SEMESTER,
  parsePrerequisitesJson,
  PREREQUISITES_CONFIGURED,
  ROMAN_SEMESTERS,
  SEMESTER_COLORS,
  type ResolvedCurriculum,
} from '../data';
import {
  evaluateCourseStatus,
  getTransitiveAncestors,
  getTransitiveUnlocks,
  type CurriculumGraph,
} from '../engine/graph';
import { useAcademicStore } from '../store/useAcademicStore';
import type { Course } from '../types/academic';

interface PrerequisiteMapViewProps {
  curriculum: ResolvedCurriculum;
  approved: Set<string>;
  enrolled: Set<string>;
  currentUC: number;
  graph: CurriculumGraph;
  onInspectCourse: (course: Course) => void;
}

interface EdgePath {
  id: string;
  d: string;
  kind: 'pre' | 'unlock';
  dashed: boolean;
}

export function PrerequisiteMapView({
  curriculum,
  approved,
  enrolled,
  currentUC,
  graph,
  onInspectCourse,
}: PrerequisiteMapViewProps) {
  const useDemoPrerequisites = useAcademicStore((s) => s.useDemoPrerequisites);
  const setUseDemoPrerequisites = useAcademicStore((s) => s.setUseDemoPrerequisites);
  const customPrerequisites = useAcademicStore((s) => s.customPrerequisites);
  const setCustomPrerequisites = useAcademicStore((s) => s.setCustomPrerequisites);
  const clearCustomPrerequisites = useAcademicStore((s) => s.clearCustomPrerequisites);
  const toggleCourse = useAcademicStore((s) => s.toggleCourse);

  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [importMsg, setImportMsg] = useState<string | null>(null);
  const [edges, setEdges] = useState<EdgePath[]>([]);
  const [svgSize, setSvgSize] = useState({ w: 0, h: 0 });

  const canvasRef = useRef<HTMLDivElement | null>(null);
  const nodeRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const ancestors = useMemo(
    () => (selectedCode ? getTransitiveAncestors(selectedCode, curriculum) : new Set<string>()),
    [selectedCode, curriculum]
  );
  const descendants = useMemo(
    () => (selectedCode ? getTransitiveUnlocks(selectedCode, graph.dependents) : new Set<string>()),
    [selectedCode, graph.dependents]
  );

  const selectedCourse = selectedCode ? curriculum.byCode[selectedCode] : null;
  const customCount = Object.keys(customPrerequisites).length;

  const recomputeEdges = useCallback(() => {
    const container = canvasRef.current;
    if (!container) return;
    setSvgSize({ w: container.scrollWidth, h: container.scrollHeight });

    if (!selectedCode) {
      setEdges([]);
      return;
    }

    const cRect = container.getBoundingClientRect();
    const getPos = (code: string) => {
      const el = nodeRefs.current[code];
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return {
        left: r.left - cRect.left + container.scrollLeft,
        right: r.right - cRect.left + container.scrollLeft,
        top: r.top - cRect.top + container.scrollTop,
        bottom: r.bottom - cRect.top + container.scrollTop,
        midX: r.left - cRect.left + container.scrollLeft + r.width / 2,
        midY: r.top - cRect.top + container.scrollTop + r.height / 2,
      };
    };

    const nextEdges: EdgePath[] = [];
    const seen = new Set<string>();
    const activeNodes = new Set<string>([selectedCode, ...ancestors, ...descendants]);

    const addEdge = (from: string, to: string, kind: 'pre' | 'unlock', dashed: boolean) => {
      const key = `${from}->${to}`;
      if (seen.has(key)) return;
      seen.add(key);
      const a = getPos(from);
      const b = getPos(to);
      if (!a || !b) return;

      const sameColumn = Math.abs(a.left - b.left) < 12;
      let d: string;

      if (sameColumn) {
        // Correquisito o enlace en la misma columna: enrutar limpiamente por el borde derecho
        const arcX = Math.max(a.right, b.right) + 14;
        d = `M ${a.right} ${a.midY} C ${arcX} ${a.midY}, ${arcX} ${b.midY}, ${b.right} ${b.midY}`;
      } else if (a.right <= b.left) {
        const dx = Math.max(24, (b.left - a.right) * 0.45);
        d = `M ${a.right} ${a.midY} C ${a.right + dx} ${a.midY}, ${b.left - dx} ${b.midY}, ${b.left} ${b.midY}`;
      } else {
        // Enlace hacia una columna anterior (caso inusual): arco suave por arriba
        const dx = Math.max(24, (a.left - b.right) * 0.45);
        d = `M ${a.left} ${a.midY} C ${a.left - dx} ${a.midY}, ${b.right + dx} ${b.midY}, ${b.right} ${b.midY}`;
      }

      nextEdges.push({ id: key, d, kind, dashed });
    };

    for (const nodeCode of activeNodes) {
      const node = curriculum.byCode[nodeCode];
      if (!node) continue;
      for (const p of node.pre) {
        if (!activeNodes.has(p)) continue;
        const isIncoming = nodeCode === selectedCode || ancestors.has(nodeCode);
        addEdge(p, nodeCode, isIncoming ? 'pre' : 'unlock', false);
      }
      for (const co of node.co) {
        if (!activeNodes.has(co)) continue;
        const isIncoming = nodeCode === selectedCode || ancestors.has(nodeCode);
        addEdge(co, nodeCode, isIncoming ? 'pre' : 'unlock', true);
      }
    }

    setEdges(nextEdges);
  }, [selectedCode, ancestors, descendants, curriculum]);

  useLayoutEffect(() => {
    recomputeEdges();
    const container = canvasRef.current;
    if (!container) return;
    const ro = new ResizeObserver(() => recomputeEdges());
    ro.observe(container);
    return () => ro.disconnect();
  }, [recomputeEdges]);

  const handleImportPrereqs = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = parsePrerequisitesJson(String(reader.result ?? ''), curriculum);
      if (!res.ok) {
        setImportMsg(res.error);
        return;
      }
      setCustomPrerequisites(res.rules);
      setImportMsg(`Se cargaron reglas de prelación para ${res.count} materias.`);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-4">
      {/* Banner de estado de prelaciones */}
      {!PREREQUISITES_CONFIGURED && (
        <div className="surface-card rounded-2xl border-l-4 border-l-amber-500 p-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
              <div>
                <h3 className="font-display text-sm font-bold">
                  {customCount > 0
                    ? `Prelaciones personalizadas (${customCount} materias)`
                    : useDemoPrerequisites
                      ? 'Vista previa de prelaciones activa'
                      : 'Prelaciones próximamente'}
                </h3>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  {customCount > 0
                    ? 'Mapa de prelaciones cargado localmente desde un archivo JSON.'
                    : useDemoPrerequisites
                      ? 'Mostrando una configuración de ejemplo para explorar el grafo, la ruta crítica y los bloqueos.'
                      : 'Las prelaciones oficiales se incorporarán en una próxima actualización. Puedes activar la vista previa o cargar un mapa en JSON.'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {customCount > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    clearCustomPrerequisites();
                    setImportMsg(null);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-semibold"
                >
                  <X className="h-3.5 w-3.5" />
                  Quitar JSON
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setUseDemoPrerequisites(!useDemoPrerequisites)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                    useDemoPrerequisites
                      ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                      : 'bg-[#0F4C64] text-white hover:bg-[#0b3a4d]'
                  }`}
                >
                  <Eye className="h-3.5 w-3.5" />
                  {useDemoPrerequisites ? 'Desactivar simulación' : 'Probar simulación de prelaciones'}
                </button>
              )}

              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold transition hover:bg-[var(--bg-subtle)]">
                <Upload className="h-3.5 w-3.5" />
                Cargar JSON
                <input type="file" accept=".json,application/json" onChange={handleImportPrereqs} className="hidden" />
              </label>
            </div>
          </div>
          {importMsg && (
            <p className="mt-2 text-xs font-semibold text-[#0E8A4B] dark:text-emerald-300">
              {importMsg}
            </p>
          )}
        </div>
      )}

      {/* Leyenda y barra de foco */}
      <div className="surface-card flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3 text-xs">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
          <span className="font-semibold text-[var(--text-secondary)]">
            Toca una materia para ver su cadena:
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#0F4C64] dark:bg-sky-400" />
            Seleccionada
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
            Requiere (hacia atrás)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#0E8A4B]" />
            Desbloquea (hacia adelante)
          </span>
        </div>

        {selectedCourse && (
          <div className="flex items-center gap-2">
            <span className="rounded-lg bg-[#0F4C64]/10 px-2.5 py-1 font-semibold text-[#0F4C64] dark:bg-sky-400/15 dark:text-sky-300">
              {selectedCourse.name} · {ancestors.size} previas · abre {descendants.size}
            </span>
            <button
              type="button"
              onClick={() => onInspectCourse(selectedCourse)}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] px-2.5 py-1 font-semibold hover:bg-[var(--bg-subtle)]"
            >
              <Info className="h-3.5 w-3.5" />
              Ficha
            </button>
            <button
              type="button"
              onClick={() => setSelectedCode(null)}
              className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
              aria-label="Limpiar selección"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      {/* Malla horizontal + SVG de conexiones */}
      <div className="surface-card overflow-hidden rounded-2xl">
        <div ref={canvasRef} className="nice-scroll relative overflow-x-auto p-4 sm:p-5">
          {/* SVG Overlay */}
          <svg
            aria-hidden="true"
            width={svgSize.w}
            height={svgSize.h}
            className="pointer-events-none absolute top-0 left-0 z-10"
          >
            <defs>
              <marker
                id="arrow-pre"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#E09600" />
              </marker>
              <marker
                id="arrow-unlock"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#0E8A4B" />
              </marker>
            </defs>
            {edges.map((e) => (
              <path
                key={e.id}
                d={e.d}
                fill="none"
                stroke={e.kind === 'pre' ? '#E09600' : '#0E8A4B'}
                strokeWidth={2.2}
                strokeDasharray={e.dashed ? '5 4' : undefined}
                strokeOpacity={0.9}
                markerEnd={e.kind === 'pre' ? 'url(#arrow-pre)' : 'url(#arrow-unlock)'}
              />
            ))}
          </svg>

          {/* Columnas por semestre */}
          <div className="relative z-20 flex gap-5" style={{ minWidth: '1620px' }}>
            {Array.from({ length: MAX_SEMESTER }, (_, idx) => idx + 1).map((sem) => {
              const items = [
                ...curriculum.core.filter((c) => c.semester === sem),
                ...curriculum.electives.filter((e) => e.semester === sem),
              ];
              return (
                <div key={sem} className="flex w-[166px] shrink-0 flex-col gap-2.5">
                  <div
                    className="font-display flex items-center justify-between rounded-xl px-3 py-1.5 text-xs font-bold text-white shadow-xs"
                    style={{ backgroundColor: SEMESTER_COLORS[sem] }}
                  >
                    <span>Semestre {ROMAN_SEMESTERS[sem]}</span>
                    <span className="font-mono text-[10px] opacity-90">
                      {items.reduce((s, c) => s + c.uc, 0)} UC
                    </span>
                  </div>

                  {items.map((course) => {
                    const ev = evaluateCourseStatus(course, curriculum, approved, enrolled, currentUC);
                    const isSelected = selectedCode === course.code;
                    const isAnc = ancestors.has(course.code);
                    const isDesc = descendants.has(course.code);
                    const dimmed = selectedCode !== null && !isSelected && !isAnc && !isDesc;

                    return (
                      <button
                        key={course.code}
                        ref={(el) => {
                          nodeRefs.current[course.code] = el;
                        }}
                        type="button"
                        onClick={() =>
                          setSelectedCode((prev) => (prev === course.code ? null : course.code))
                        }
                        onDoubleClick={() => toggleCourse(course.code)}
                        className={`relative rounded-xl border p-2.5 text-left transition-all ${
                          isSelected
                            ? 'border-[#0F4C64] bg-[#0F4C64]/10 ring-2 ring-[#0F4C64]/40 dark:border-sky-400 dark:bg-sky-400/15 dark:ring-sky-400/30'
                            : isAnc
                              ? 'border-amber-500 bg-amber-500/10 ring-1 ring-amber-500/40'
                              : isDesc
                                ? 'border-[#0E8A4B] bg-[#0E8A4B]/10 ring-1 ring-[#0E8A4B]/40'
                                : ev.status === 'approved'
                                  ? 'border-emerald-500/35 bg-emerald-500/[0.06]'
                                  : ev.status === 'enrolled'
                                    ? 'border-amber-500/45 bg-amber-500/[0.07]'
                                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]'
                        } ${dimmed ? 'opacity-30' : 'opacity-100'}`}
                      >
                        <div className="flex items-center justify-between gap-1 font-mono text-[10px]">
                          <span className="text-[var(--text-muted)]">{course.code}</span>
                          <span className="flex items-center gap-1 font-bold text-[var(--text-secondary)]">
                            {course.isElective && <Sparkles className="h-2.5 w-2.5 text-orange-500" />}
                            {ev.status === 'approved' && <Check className="h-3 w-3 text-[#0E8A4B]" />}
                            {ev.status === 'enrolled' && <Clock className="h-3 w-3 text-amber-500" />}
                            {ev.status === 'locked' && <Lock className="h-3 w-3 text-[var(--text-muted)]" />}
                            {course.uc}UC
                          </span>
                        </div>
                        <div className="mt-1 line-clamp-2 text-[11.5px] font-semibold leading-tight text-[var(--text-primary)]">
                          {course.name}
                        </div>
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
        <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-subtle)]/60 px-4 py-2 text-[11px] text-[var(--text-muted)]">
          Tip: Haz clic en una materia para iluminar sus conexiones; haz doble clic para marcarla como aprobada/inscrita. Desliza horizontalmente para recorrer los 9 semestres.
        </div>
      </div>
    </div>
  );
}
