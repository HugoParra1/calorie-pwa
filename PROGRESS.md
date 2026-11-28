# PROGRESS — Calorie PWA

Estado tras Fase 5 (commit 8400362). Proyecto COMPLETO.
Stack respetado: React + Vite + TypeScript, Tailwind, Dexie (IndexedDB), zod, recharts, date-fns.
Repositorio git en `master` con 4 commits.

## Tabla de requisitos vs. estado final

| # | Requisito | Estado | Archivo(s) |
|---|-----------|--------|------------|
| 1 | Perfil y objetivo calórico (onboarding) | hecho | `src/screens/OnboardingScreen.tsx` |
| 1 | BMR Mifflin-St Jeor, TDEE, déficit ~500 / superávit ~300, ritmo configurable | hecho | `src/lib/calculations.ts` |
| 1 | Suelo seguridad 1500 (h) / 1200 (m), pérdida máx 1%/semana con aviso | hecho | `src/lib/calculations.ts` |
| 1 | Macros editables y recálculo al cambiar peso/perfil | hecho | `src/lib/calculations.ts`, `src/screens/SettingsScreen.tsx` |
| 2 | Escaneo por foto: input `capture="environment"` + galería | hecho | `src/screens/ScanScreen.tsx` |
| 2 | Compresión cliente ~1024 px | hecho | `src/utils/image.ts` |
| 2 | Backend OpenRouter sin API key en cliente, modelo configurable por env | hecho | `api/analyze.ts`, `.env.example` |
| 2 | Validación zod de respuesta IA | hecho | `src/lib/ai-analysis.ts` |
| 2 | Reintento con backoff | hecho | `withRetry` conectado en `ScanScreen.tsx` |
| 2 | Resultado editable: gramos recalcula kcal/macros, añadir/borrar alimentos | hecho | `EditScanFoodModal` en `ScanScreen.tsx` |
| 2 | Guardado en diario con tipo, fecha, hora, miniatura | hecho | `src/screens/ScanScreen.tsx`, `src/db/index.ts` |
| 2 | Entrada manual como alternativa | hecho | `ManualFoodEntry` en `src/components/MealComponents.tsx` |
| 3 | Diario "Hoy": progreso kcal/macros, edición y borrado, navegación por días | hecho | `src/screens/TodayScreen.tsx` |
| 3 | Historial semanal y mensual con gráfico | hecho | `src/screens/TodayScreen.tsx` (recharts) |
| 4 | Peso e IMC: registro, categoría, gráficos, línea objetivo, MA 7d, progreso, sugerencia recalcular | hecho | `src/screens/WeightScreen.tsx` |
| 5 | Ajustes: editar perfil, exportar/importar JSON, borrar datos, claro/oscuro automático | hecho | `src/screens/SettingsScreen.tsx` |
| 6 | PWA: manifest, iconos | hecho | `public/manifest.webmanifest`, `public/icons/` |
| 6 | PWA: service worker, registro, offline (salvo escaneo) | hecho | `public/sw.js`, `src/main.tsx` |
| 6 | Safe areas iPhone | hecho | `src/index.css` (clases `safe-*`) |
| 6 | Aviso estimaciones orientativas (no sustituto médico) | hecho | Onboarding, Scan, About |
| — | Tests Vitest: BMR, TDEE, objetivo, IMC, límites, parseo IA | hecho | `tests/calculations.test.ts`, `tests/ai-analysis.test.ts` (50/50) |
| — | `npm run build` | hecho | sin errores |
| — | `npm run lint` | hecho | solo warnings |
| — | `npm test` | hecho | 50/50 tests pasan |
| — | Infra: `.env.example`, `OPENROUTER_API_KEY`, despliegue serverless | hecho | `.env.example`, `vercel.json`, `@vercel/node` |

## Histórico de commits

- `1b9ac7b` — Fase 1: cálculos y tests verdes
- `d61acc0` — Fase 2: diario con historial semanal y mensual con gráfico
- `d920ba1` — Fase 3: escaneo por foto con retry, edición y backend serverless
- `8400362` — Fase 5: PWA y despliegue

## Cómo arrancar en local

1. `npm install`
2. `Copy-Item .env.example .env` y rellenar `OPENROUTER_API_KEY`
3. `npm run dev` → http://localhost:5173
4. `npm test`, `npm run lint`, `npm run build` deben pasar

## Cómo desplegar gratis (Vercel o Cloudflare Pages)

Subir a GitHub, importar en Vercel o Cloudflare Pages, configurar variables de
entorno `OPENROUTER_API_KEY` y `AI_MODEL`, desplegar. Abrir en Safari del
iPhone → "Añadir a pantalla de inicio". Ver README.md para detalles.
