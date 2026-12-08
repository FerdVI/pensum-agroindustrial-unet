import { CURRICULUM_META } from '../data';
import type { ProgressSummary } from '../engine/graph';
import type { AcademicIndexReport } from '../engine/grades';
import type { GraduationProjection } from '../engine/planner';

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/**
 * Genera una tarjeta visual PNG (1200x630) lista para compartir en WhatsApp,
 * Instagram o portafolio con el avance real del estudiante.
 */
export async function generateProgressShareCard(params: {
  progress: ProgressSummary;
  indexReport: AcademicIndexReport;
  projection: GraduationProjection;
  studentAlias?: string;
}): Promise<Blob | null> {
  const { progress, indexReport, projection, studentAlias } = params;
  const W = 1200;
  const H = 630;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Fondo degradado petróleo industrial
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#071B24');
  bg.addColorStop(0.55, '#0C3547');
  bg.addColorStop(1, '#092B24');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Líneas topográficas decorativas sutiles
  ctx.strokeStyle = 'rgba(242, 169, 0, 0.08)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.arc(W - 90, 90, 110 + i * 52, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(14, 138, 75, 0.12)';
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(90, H - 40, 90 + i * 56, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Tarjeta interior glass
  roundRect(ctx, 44, 44, W - 88, H - 88, 28);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Logo badge
  const logo = await loadImage('./icons/logo-agroindustrial.png');
  roundRect(ctx, 80, 78, 92, 92, 20);
  ctx.fillStyle = '#F7FAF8';
  ctx.fill();
  if (logo) {
    ctx.drawImage(logo, 88, 86, 76, 76);
  }

  // Encabezado
  ctx.fillStyle = '#F2A900';
  ctx.font = '700 18px "JetBrains Mono", monospace';
  ctx.fillText('UNET · INGENIERÍA AGROINDUSTRIAL', 194, 110);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 38px "Space Grotesk", "Plus Jakarta Sans", sans-serif';
  ctx.fillText(studentAlias?.trim() ? `Avance de ${studentAlias.trim()}` : 'Mi Avance Académico', 194, 152);

  ctx.fillStyle = '#94B8C7';
  ctx.font = '500 17px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(CURRICULUM_META.organization, 194, 180);

  // Barra de progreso grande
  const barX = 80;
  const barY = 236;
  const barW = W - 160;
  const barH = 26;

  ctx.fillStyle = '#E2F1F7';
  ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`Progreso de la carrera: ${progress.approvedUC} / ${progress.totalUC} U.C.`, barX, barY - 14);

  ctx.fillStyle = '#34D399';
  ctx.font = '700 28px "Space Grotesk", sans-serif';
  const pctText = `${progress.completionPct.toFixed(1)}%`;
  const pctW = ctx.measureText(pctText).width;
  ctx.fillText(pctText, barX + barW - pctW, barY - 14);

  roundRect(ctx, barX, barY, barW, barH, 13);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.fill();

  const fillW = Math.max(26, (barW * Math.min(100, progress.completionPct)) / 100);
  roundRect(ctx, barX, barY, fillW, barH, 13);
  const barGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
  barGrad.addColorStop(0, '#0E8A4B');
  barGrad.addColorStop(0.65, '#34D399');
  barGrad.addColorStop(1, '#F2A900');
  ctx.fillStyle = barGrad;
  ctx.fill();

  // 4 KPIs cards
  const kpis = [
    {
      label: 'MATERIAS APROBADAS',
      value: `${progress.approvedCoreCount}/${progress.totalCoreCount}`,
      sub: `+ ${progress.approvedElectivesCount}/${progress.requiredElectivesCount} electivas`,
      accent: '#34D399',
    },
    {
      label: 'CURSANDO ACTUALMENTE',
      value: `${progress.enrolledUC} U.C.`,
      sub: progress.enrolledUC > 0 ? 'Semestre en curso' : 'Sin inscritas aún',
      accent: '#F2A900',
    },
    {
      label: 'ÍNDICE ACUMULADO (IRA)',
      value: indexReport.accumulatedIndex !== null ? indexReport.accumulatedIndex.toFixed(2) : '—',
      sub: indexReport.gradedUC > 0 ? `Base: ${indexReport.gradedUC} U.C.` : 'Escala UNET 1–9',
      accent: '#38BDF8',
    },
    {
      label: 'SEMESTRES PARA GRADO',
      value: projection.complete ? `${projection.regularTermCount + 1}` : '—',
      sub: projection.complete ? 'Incluyendo TAP (Sem. X)' : 'Configura tu plan',
      accent: '#A7F3D0',
    },
  ];

  const gap = 22;
  const cardW = (barW - gap * 3) / 4;
  const cardY = 304;
  const cardH = 176;

  kpis.forEach((k, idx) => {
    const x = barX + idx * (cardW + gap);
    roundRect(ctx, x, cardY, cardW, cardH, 18);
    ctx.fillStyle = 'rgba(7, 22, 30, 0.65)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = k.accent;
    roundRect(ctx, x + 20, cardY + 20, 36, 5, 3);
    ctx.fill();

    ctx.fillStyle = '#9BB8C7';
    ctx.font = '600 12px "JetBrains Mono", monospace';
    ctx.fillText(k.label, x + 20, cardY + 52);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 42px "Space Grotesk", sans-serif';
    ctx.fillText(k.value, x + 20, cardY + 112);

    ctx.fillStyle = '#9BB8C7';
    ctx.font = '500 14px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(k.sub, x + 20, cardY + 148);
  });

  // Footer
  ctx.fillStyle = '#86A8B8';
  ctx.font = '500 15px "JetBrains Mono", monospace';
  const dateStr = new Date().toLocaleDateString('es-VE', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
  ctx.fillText(`Generado el ${dateStr} · Pensum Agroindustrial UNET`, 80, H - 72);

  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), 'image/png', 0.95));
}
