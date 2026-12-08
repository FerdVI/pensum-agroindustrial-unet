import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileJson,
  Image as ImageIcon,
  Link2,
  RotateCcw,
  Share2,
  Upload,
  X,
} from 'lucide-react';
import type { ResolvedCurriculum } from '../data';
import { decodeBackupCode, encodeBackupCode, parseFullBackupJson } from '../engine/backup';
import type { ProgressSummary } from '../engine/graph';
import type { AcademicIndexReport } from '../engine/grades';
import type { GraduationProjection } from '../engine/planner';
import { useAcademicStore } from '../store/useAcademicStore';
import { generateProgressShareCard } from '../utils/shareCard';

interface ExportShareModalProps {
  open: boolean;
  onClose: () => void;
  curriculum: ResolvedCurriculum;
  progress: ProgressSummary;
  indexReport: AcademicIndexReport;
  projection: GraduationProjection;
}

export function ExportShareModal({
  open,
  onClose,
  curriculum,
  progress,
  indexReport,
  projection,
}: ExportShareModalProps) {
  const approved = useAcademicStore((s) => s.approved);
  const enrolled = useAcademicStore((s) => s.enrolled);
  const excluded = useAcademicStore((s) => s.excluded);
  const pinned = useAcademicStore((s) => s.pinned);
  const finalGrades = useAcademicStore((s) => s.finalGrades);
  const courseGrades = useAcademicStore((s) => s.courseGrades);
  const limits = useAcademicStore((s) => s.limits);
  const importState = useAcademicStore((s) => s.importState);
  const resetProgress = useAcademicStore((s) => s.resetProgress);

  const [alias, setAlias] = useState('');
  const [inputCode, setInputCode] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [copiedType, setCopiedType] = useState<'code' | 'link' | null>(null);
  const [busyCard, setBusyCard] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (!open) return;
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
  }, [open, onClose]);

  if (!open) return null;

  const backupCode = encodeBackupCode({ approved, enrolled, finalGrades });
  const shareUrl = `${window.location.origin}${window.location.pathname}#share=${backupCode}`;

  const copyText = async (text: string, type: 'code' | 'link') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(type);
      setTimeout(() => setCopiedType(null), 2000);
    } catch {
      setFeedback({ ok: false, text: 'No se pudo copiar automáticamente. Cópialo manualmente.' });
    }
  };

  const handleLoadCode = () => {
    const parsed = decodeBackupCode(inputCode, curriculum);
    if (!parsed) {
      setFeedback({ ok: false, text: 'Código inválido. Debe comenzar por AGRO1-.' });
      return;
    }
    importState(parsed);
    setInputCode('');
    setFeedback({
      ok: true,
      text: `Progreso restaurado: ${parsed.approved.length} aprobadas y ${parsed.enrolled.length} inscritas.`,
    });
  };

  const handleDownloadJson = () => {
    const payload = {
      v: 1,
      career: 'agroindustrial-unet',
      exportedAt: new Date().toISOString(),
      approved,
      enrolled,
      excluded,
      pinned,
      finalGrades,
      courseGrades,
      limits,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pensum-agroindustrial-respaldo-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setFeedback({ ok: true, text: 'Archivo JSON descargado.' });
  };

  const handleUploadJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseFullBackupJson(String(reader.result ?? ''), curriculum);
      if (!parsed) {
        setFeedback({ ok: false, text: 'El archivo JSON no tiene un formato válido.' });
        return;
      }
      importState(parsed);
      setFeedback({
        ok: true,
        text: `Respaldo JSON importado (${parsed.approved?.length ?? 0} aprobadas).`,
      });
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleGenerateCard = async (tryNativeShare: boolean) => {
    setBusyCard(true);
    try {
      const blob = await generateProgressShareCard({
        progress,
        indexReport,
        projection,
        studentAlias: alias,
      });
      if (!blob) {
        setFeedback({ ok: false, text: 'No se pudo generar la tarjeta.' });
        return;
      }
      const file = new File([blob], 'mi-avance-agroindustrial-unet.png', { type: 'image/png' });
      if (tryNativeShare && navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          title: 'Mi Avance · Ingeniería Agroindustrial UNET',
          text: `Llevo ${progress.approvedUC}/${progress.totalUC} U.C. (${progress.completionPct.toFixed(1)}%) en Ingeniería Agroindustrial UNET.`,
          files: [file],
        });
        setFeedback({ ok: true, text: 'Tarjeta compartida.' });
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'mi-avance-agroindustrial-unet.png';
        a.click();
        URL.revokeObjectURL(url);
        setFeedback({ ok: true, text: 'Tarjeta PNG descargada en alta resolución.' });
      }
    } catch {
      setFeedback({ ok: false, text: 'Compartir fue cancelado.' });
    } finally {
      setBusyCard(false);
    }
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
        aria-labelledby="export-modal-title"
        className="surface-card max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-t-2xl p-5 sm:rounded-2xl sm:p-6"
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 id="export-modal-title" className="font-display text-lg font-bold">
              Exportar, Respaldar y Compartir
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              Tu progreso vive en este dispositivo (100% privado y offline). Pásalo a otro equipo o
              compártelo cuando quieras.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {feedback && (
          <div
            className={`mt-3 rounded-xl border px-3 py-2 text-xs font-semibold ${
              feedback.ok
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                : 'border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300'
            }`}
          >
            {feedback.text}
          </div>
        )}

        <div className="mt-4 space-y-4">
          {/* 1. Tarjeta visual PNG */}
          <div className="subtle-panel rounded-xl p-4">
            <div className="flex items-center gap-2 text-sm font-bold">
              <ImageIcon className="h-4 w-4 text-[#0E8A4B]" />
              Tarjeta visual de tu avance (PNG)
            </div>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Genera una imagen lista para WhatsApp o Instagram con tu % de carrera, U.C., índice y
              semestres restantes.
            </p>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={alias}
                onChange={(e) => setAlias(e.target.value)}
                placeholder="Tu nombre o apodo (opcional)"
                maxLength={28}
                className="flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[#0F4C64] focus:outline-none"
              />
              <button
                type="button"
                disabled={busyCard}
                onClick={() => handleGenerateCard(false)}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0F4C64] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#0b3a4d] disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" />
                Descargar PNG
              </button>
              {typeof navigator !== 'undefined' && 'share' in navigator && (
                <button
                  type="button"
                  disabled={busyCard}
                  onClick={() => handleGenerateCard(true)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0E8A4B] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#0b703d] disabled:opacity-50"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  Compartir
                </button>
              )}
            </div>
          </div>

          {/* 2. Enlace y código portable */}
          <div className="subtle-panel rounded-xl p-4">
            <div className="flex items-center gap-2 text-sm font-bold">
              <Link2 className="h-4 w-4 text-[#0F4C64] dark:text-sky-300" />
              Enlace y código de respaldo (AGRO1)
            </div>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Abre el enlace en otro teléfono o pega el código para sincronizar tus materias y notas.
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => copyText(shareUrl, 'link')}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#0F4C64] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#0b3a4d]"
              >
                {copiedType === 'link' ? <Check className="h-3.5 w-3.5" /> : <Link2 className="h-3.5 w-3.5" />}
                {copiedType === 'link' ? 'Enlace copiado' : 'Copiar enlace mágico'}
              </button>
              <button
                type="button"
                onClick={() => copyText(backupCode, 'code')}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] transition hover:bg-[var(--bg-subtle)]"
              >
                {copiedType === 'code' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedType === 'code' ? 'Código copiado' : 'Copiar código AGRO1'}
              </button>
            </div>

            <div className="mt-3 flex gap-2">
              <input
                type="text"
                value={inputCode}
                onChange={(e) => setInputCode(e.target.value)}
                placeholder="Pega aquí un código AGRO1-..."
                spellCheck={false}
                className="flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] focus:border-[#0F4C64] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleLoadCode}
                className="rounded-lg bg-[#0E8A4B] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#0b703d]"
              >
                Cargar
              </button>
            </div>
          </div>

          {/* 3. JSON completo */}
          <div className="subtle-panel rounded-xl p-4">
            <div className="flex items-center gap-2 text-sm font-bold">
              <FileJson className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              Respaldo completo (JSON)
            </div>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Incluye materias aprobadas, cursando, notas parciales, límites e índice académico.
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleDownloadJson}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-semibold transition hover:bg-[var(--bg-subtle)]"
              >
                <Download className="h-3.5 w-3.5" />
                Descargar .json
              </button>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-semibold transition hover:bg-[var(--bg-subtle)]">
                <Upload className="h-3.5 w-3.5" />
                Importar .json
                <input type="file" accept=".json,application/json" onChange={handleUploadJson} className="hidden" />
              </label>
            </div>
          </div>

          {/* 4. Reset */}
          <div className="rounded-xl border border-rose-500/25 bg-rose-500/5 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-bold text-rose-700 dark:text-rose-400">
                  Empezar desde cero
                </div>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Borra materias marcadas y notas guardadas en este dispositivo.
                </p>
              </div>
              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-500/10 dark:text-rose-400"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Borrar progreso
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      resetProgress();
                      setConfirmReset(false);
                      setFeedback({ ok: true, text: 'Progreso reiniciado.' });
                    }}
                    className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                  >
                    Sí, borrar todo
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="rounded-lg border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-semibold"
                  >
                    Cancelar
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
