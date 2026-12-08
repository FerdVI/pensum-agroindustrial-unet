# Pensum Ingeniería Agroindustrial · UNET

Aplicación web progresiva (PWA) para el seguimiento académico de estudiantes de Ingeniería Agroindustrial de la Universidad Nacional Experimental del Táchira (UNET), desarrollada junto al Centro de Estudiantes de Ingeniería Agroindustrial.

## Características

- **Malla curricular interactiva**: 10 semestres (160 U.C.), búsqueda instantánea por código o nombre, filtros por estado y área de conocimiento, registro de materias aprobadas e inscritas y seguimiento del TAP (Proyecto Especial de Grado y Pasantías).
- **Mapa visual de prelaciones**: grafo horizontal interactivo con conexiones SVG Bézier para inspeccionar prelaciones y cadenas de desbloqueo, con soporte para vista previa e importación de reglas en JSON.
- **Recomendador de inscripción y proyección al grado**: priorización por ruta crítica dinámica, fijado manual de prioridades, exclusión de materias no ofertadas y simulador de semestres intensivos.
- **Calculadora de notas UNET e Índice Académico (IRA)**: conversión oficial de escala 1–100 a 1–9, seguimiento independiente de parciales por materia inscrita, proyección del índice acumulado y desglose por semestre.
- **Respaldo y exportación**: tarjeta visual de avance en PNG (Canvas), enlace compartible, código portable (`AGRO1`), exportación/importación JSON e impresión en PDF.
- **Modo offline (PWA)**: soporte completo sin conexión mediante Service Worker (Workbox) y tema claro/oscuro.

## Stack

- React 19 + TypeScript (strict)
- Vite 6 + Tailwind CSS v4
- Zustand (`persist`)
- Vitest
- Lucide React + `vite-plugin-pwa`

## Estructura del proyecto

```text
src/
├── data/          # Materias, áreas de conocimiento y reglas de prelación
├── engine/        # Lógica pura: grafo, planificador, notas UNET, IRA y respaldos
├── store/         # Estado global persistente con Zustand
├── components/    # Vistas, mapa SVG y modales
└── utils/         # Generador de tarjeta PNG compartible
```

## Desarrollo local

```bash
pnpm install
pnpm run dev        # Servidor de desarrollo
pnpm test           # Pruebas unitarias
pnpm run typecheck  # Verificación de tipos
pnpm run build      # Compilación de producción (./dist)
```

## Créditos

Centro de Estudiantes de Ingeniería Agroindustrial — UNET.
