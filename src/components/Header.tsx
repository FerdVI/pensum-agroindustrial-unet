import {
  BookOpen,
  Calculator,
  Compass,
  Download,
  Moon,
  Network,
  Share2,
  Sun,
} from 'lucide-react';
import { CURRICULUM_META, PREREQUISITES_CONFIGURED } from '../data';
import { useAcademicStore, type AppTab } from '../store/useAcademicStore';

interface HeaderProps {
  onOpenExport: () => void;
  canInstallPwa: boolean;
  onInstallPwa: () => void;
}

const NAV_ITEMS: Array<{ id: AppTab; label: string; short: string; icon: typeof BookOpen }> = [
  { id: 'materias', label: 'Pensum', short: 'Pensum', icon: BookOpen },
  { id: 'mapa', label: 'Mapa visual', short: 'Mapa', icon: Network },
  { id: 'plan', label: 'Inscribir y plan', short: 'Plan', icon: Compass },
  { id: 'notas', label: 'Notas e índice', short: 'Notas', icon: Calculator },
];

export function Header({ onOpenExport, canInstallPwa, onInstallPwa }: HeaderProps) {
  const activeTab = useAcademicStore((s) => s.activeTab);
  const setActiveTab = useAcademicStore((s) => s.setActiveTab);
  const theme = useAcademicStore((s) => s.theme);
  const toggleTheme = useAcademicStore((s) => s.toggleTheme);
  const useDemoPrerequisites = useAcademicStore((s) => s.useDemoPrerequisites);
  const customCount = useAcademicStore((s) => Object.keys(s.customPrerequisites).length);

  return (
    <>
      <header className="no-print sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/92 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          {/* Brand */}
          <button
            type="button"
            onClick={() => setActiveTab('materias')}
            className="flex min-w-0 items-center gap-3 text-left focus-visible:rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F4C64]"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[#F7FAF8] p-1">
              <img
                src="./icons/logo-agroindustrial.png"
                alt={CURRICULUM_META.organization}
                className="h-full w-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="font-display truncate text-base font-bold tracking-tight text-[var(--text-primary)] sm:text-lg">
                  Ingeniería Agroindustrial
                </h1>
                <span className="hidden rounded border border-[var(--border-strong)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--text-secondary)] sm:inline-block">
                  UNET
                </span>
              </div>
              <p className="truncate text-xs text-[var(--text-muted)]">
                {CURRICULUM_META.organization}
              </p>
            </div>
          </button>

          {/* Desktop navigation */}
          <nav
            aria-label="Navegación principal"
            className="hidden items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-1 md:flex"
          >
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-[var(--bg-surface)] text-[#0F4C64] shadow-xs dark:text-sky-300'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right actions */}
          <div className="flex shrink-0 items-center gap-1.5">
            {!PREREQUISITES_CONFIGURED && (
              <button
                type="button"
                onClick={() => setActiveTab('mapa')}
                title="Configurar o simular prelaciones"
                className={`hidden items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors lg:inline-flex ${
                  useDemoPrerequisites || customCount > 0
                    ? 'border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    useDemoPrerequisites || customCount > 0 ? 'bg-amber-500' : 'bg-slate-400'
                  }`}
                />
                {customCount > 0
                  ? 'Prelaciones JSON'
                  : useDemoPrerequisites
                    ? 'Simulación activa'
                    : 'Prelaciones pendientes'}
              </button>
            )}

            {canInstallPwa && (
              <button
                type="button"
                onClick={onInstallPwa}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0E8A4B] px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#0b703d]"
              >
                <Download className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Instalar</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenExport}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)]"
              title="Respaldar, exportar o compartir tu avance"
            >
              <Share2 className="h-3.5 w-3.5 text-[#0F4C64] dark:text-sky-300" />
              <span className="hidden sm:inline">Respaldar</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile bottom navigation */}
      <nav
        aria-label="Navegación móvil"
        className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-md md:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-4 gap-1">
          {NAV_ITEMS.map(({ id, short, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`flex flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 text-[11px] font-semibold transition ${
                  active
                    ? 'bg-[#0F4C64]/10 text-[#0F4C64] dark:bg-sky-400/15 dark:text-sky-300'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? 'stroke-[2.4]' : ''}`} />
                <span>{short}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
