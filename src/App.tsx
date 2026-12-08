import { useEffect, useMemo, useState } from 'react';
import { CURRICULUM_META } from './data';
import { decodeBackupCode } from './engine/backup';
import { calculateAcademicIndex, computeEnrolledExpectedGrades } from './engine/grades';
import { buildCurriculumGraph, computeProgressSummary } from './engine/graph';
import { projectGraduationPlan } from './engine/planner';
import { selectCurriculum, useAcademicStore } from './store/useAcademicStore';
import type { Course } from './types/academic';
import { CourseDetailModal } from './components/CourseDetailModal';
import { CurriculumView } from './components/CurriculumView';
import { ExportShareModal } from './components/ExportShareModal';
import { GradesView } from './components/GradesView';
import { Header } from './components/Header';
import { KpiBanner } from './components/KpiBanner';
import { PlannerView } from './components/PlannerView';
import { PrerequisiteMapView } from './components/PrerequisiteMapView';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface PendingSharePayload {
  approved: string[];
  enrolled: string[];
  finalGrades: Record<string, number>;
}

export function App() {
  const activeTab = useAcademicStore((s) => s.activeTab);
  const setActiveTab = useAcademicStore((s) => s.setActiveTab);
  const theme = useAcademicStore((s) => s.theme);
  const approvedArr = useAcademicStore((s) => s.approved);
  const enrolledArr = useAcademicStore((s) => s.enrolled);
  const excludedArr = useAcademicStore((s) => s.excluded);
  const finalGrades = useAcademicStore((s) => s.finalGrades);
  const courseGrades = useAcademicStore((s) => s.courseGrades);
  const limits = useAcademicStore((s) => s.limits);
  const includeIntensives = useAcademicStore((s) => s.includeIntensives);
  const useDemoPrerequisites = useAcademicStore((s) => s.useDemoPrerequisites);
  const customPrerequisites = useAcademicStore((s) => s.customPrerequisites);
  const importState = useAcademicStore((s) => s.importState);

  const [inspectedCourse, setInspectedCourse] = useState<Course | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [shareToast, setShareToast] = useState<string | null>(null);
  const [pendingShare, setPendingShare] = useState<PendingSharePayload | null>(null);

  const curriculum = useMemo(
    () => selectCurriculum({ useDemoPrerequisites, customPrerequisites }),
    [useDemoPrerequisites, customPrerequisites]
  );

  const approved = useMemo(() => new Set(approvedArr), [approvedArr]);
  const enrolled = useMemo(() => new Set(enrolledArr), [enrolledArr]);
  const excluded = useMemo(() => new Set(excludedArr), [excludedArr]);

  const progress = useMemo(
    () => computeProgressSummary(curriculum, approved, enrolled),
    [curriculum, approved, enrolled]
  );

  const graph = useMemo(() => buildCurriculumGraph(curriculum, approved), [curriculum, approved]);

  const enrolledExpectedGrades = useMemo(
    () => computeEnrolledExpectedGrades(curriculum, enrolled, courseGrades),
    [curriculum, enrolled, courseGrades]
  );

  const indexReport = useMemo(
    () =>
      calculateAcademicIndex(curriculum, approved, enrolled, finalGrades, enrolledExpectedGrades),
    [curriculum, approved, enrolled, finalGrades, enrolledExpectedGrades]
  );

  const projection = useMemo(
    () =>
      projectGraduationPlan(curriculum, approved, enrolled, limits, excluded, includeIntensives),
    [curriculum, approved, enrolled, limits, excluded, includeIntensives]
  );

  // Sync dark mode class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  // Capture PWA install prompt
  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  // Safe import from magic share URL (#share=AGRO1-...) with confirmation if local progress exists
  useEffect(() => {
    const hash = window.location.hash;
    if (!hash.startsWith('#share=')) return;

    let code = '';
    try {
      code = decodeURIComponent(hash.slice('#share='.length));
    } catch {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
      return;
    }

    const parsed = decodeBackupCode(code, curriculum);
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
    if (!parsed) return;

    const current = useAcademicStore.getState();
    const hasLocalProgress =
      current.approved.length > 0 ||
      current.enrolled.length > 0 ||
      Object.keys(current.finalGrades).length > 0;

    if (hasLocalProgress) {
      setPendingShare(parsed);
    } else {
      importState(parsed);
      setShareToast(
        `Progreso cargado desde el enlace: ${parsed.approved.length} materias aprobadas.`
      );
      setTimeout(() => setShareToast(null), 5000);
    }
  }, [curriculum, importState]);

  const handleConfirmShare = () => {
    if (!pendingShare) return;
    importState(pendingShare);
    setShareToast(
      `Progreso reemplazado desde el enlace: ${pendingShare.approved.length} materias aprobadas.`
    );
    setPendingShare(null);
    setTimeout(() => setShareToast(null), 5000);
  };

  const handleInstallPwa = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  return (
    <div className="flex min-h-dvh flex-col pb-20 md:pb-8">
      <Header
        onOpenExport={() => setExportOpen(true)}
        canInstallPwa={Boolean(installPrompt)}
        onInstallPwa={handleInstallPwa}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-5 px-4 pt-5 sm:px-6">
        {pendingShare && (
          <div
            role="alert"
            className="surface-card flex flex-col gap-3 rounded-xl border-l-4 border-l-amber-500 p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <p className="text-sm font-bold">Enlace de progreso detectado</p>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                Contiene {pendingShare.approved.length} materias aprobadas y{' '}
                {pendingShare.enrolled.length} inscritas. Ya tienes progreso guardado en este
                dispositivo.
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={handleConfirmShare}
                className="rounded-lg bg-[#0F4C64] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#0b3a4d]"
              >
                Reemplazar mi progreso
              </button>
              <button
                type="button"
                onClick={() => setPendingShare(null)}
                className="rounded-lg border border-[var(--border-strong)] px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
              >
                Mantener el mío
              </button>
            </div>
          </div>
        )}

        {shareToast && (
          <div
            role="status"
            className="rounded-xl border border-emerald-500/35 bg-emerald-500/12 px-4 py-2.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300"
          >
            {shareToast}
          </div>
        )}

        <KpiBanner
          curriculum={curriculum}
          approved={approved}
          enrolledCount={enrolled.size}
          progress={progress}
          indexReport={indexReport}
          projection={projection}
          onGoToNotas={() => setActiveTab('notas')}
          onGoToPlan={() => setActiveTab('plan')}
        />

        {activeTab === 'materias' && (
          <CurriculumView
            curriculum={curriculum}
            approved={approved}
            enrolled={enrolled}
            progress={progress}
            onInspectCourse={setInspectedCourse}
          />
        )}

        {activeTab === 'mapa' && (
          <PrerequisiteMapView
            curriculum={curriculum}
            approved={approved}
            enrolled={enrolled}
            currentUC={progress.approvedUC}
            graph={graph}
            onInspectCourse={setInspectedCourse}
          />
        )}

        {activeTab === 'plan' && (
          <PlannerView
            curriculum={curriculum}
            approved={approved}
            enrolled={enrolled}
            projection={projection}
            onInspectCourse={setInspectedCourse}
          />
        )}

        {activeTab === 'notas' && (
          <GradesView
            curriculum={curriculum}
            approved={approved}
            enrolled={enrolled}
            indexReport={indexReport}
          />
        )}
      </main>

      <footer className="no-print mx-auto mt-10 flex w-full max-w-6xl flex-col items-center gap-2 border-t border-[var(--border-subtle)] px-4 py-6 text-center text-xs text-[var(--text-muted)]">
        <div className="flex items-center gap-2.5">
          <img
            src="./icons/logo-agroindustrial.png"
            alt={CURRICULUM_META.organization}
            className="h-8 w-8 rounded-lg bg-[#F7FAF8] object-contain p-0.5"
          />
          <span className="font-display font-semibold text-[var(--text-secondary)]">
            {CURRICULUM_META.organization}
          </span>
        </div>
        <p className="max-w-xl text-[11px]">
          {CURRICULUM_META.university}. Herramienta de orientación académica; confirma siempre la
          oferta, cupos y normativa vigente en Control de Estudios.
        </p>
      </footer>

      <CourseDetailModal
        course={inspectedCourse}
        curriculum={curriculum}
        approved={approved}
        enrolled={enrolled}
        currentUC={progress.approvedUC}
        graph={graph}
        onClose={() => setInspectedCourse(null)}
      />

      <ExportShareModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        curriculum={curriculum}
        progress={progress}
        indexReport={indexReport}
        projection={projection}
      />
    </div>
  );
}
