# PROGRESS — Calorie PWA

Estado tras Fase 1 (commit 1b9ac7b). Stack respetado: React + Vite + TypeScript, Tailwind, Dexie (IndexedDB), zod, recharts, date-fns. Repositorio git inicializado y commitado.

## Tabla de requisitos vs. estado

| # | Requisito | Estado | Archivo(s) donde está / falta |
|---|-----------|--------|-------------------------------|
| 1 | Perfil y objetivo calórico: onboarding (sexo, fecha nacimiento, altura, peso actual y objetivo, actividad, objetivo, ritmo) | hecho | `src/screens/OnboardingScreen.tsx` |
| 1 | BMR Mifflin-St Jeor, TDEE por factor, déficit ~500 / superávit ~300, ritmo configurable | hecho | `src/lib/calculations.ts` |
| 1 | Suelo seguridad 1500 (h) / 1200 (m), pérdida máx 1%/semana con aviso | hecho | `src/lib/calculations.ts` |
| 1 | Macros editables y recálculo al cambiar peso/perfil | hecho | `src/lib/calculations.ts`, `src/screens/SettingsScreen.tsx`, `src/contexts/AppContext.tsx` |
| 2 | Escaneo por foto: input `accept="image/*" capture="environment"` + galería | hecho | `src/screens/ScanScreen.tsx` |
| 2 | Compresión cliente ~1024 px | hecho | `src/utils/image.ts` |
| 2 | Backend OpenRouter sin API key en cliente, modelo configurable por env | hecho | `api/analyze.ts` |
| 2 | Validación zod de respuesta IA | hecho | `src/lib/ai-analysis.ts` |
| 2 | Reintento con backoff | **parcial** | `withRetry` existe en `ai-analysis.ts` pero **no se usa** en `ScanScreen.tsx` |
| 2 | Resultado editable: gramos recalcula kcal/macros, añadir/borrar alimentos | **parcial** | `EditFoodModal` existe; `handleEditFood` en `ScanScreen` solo hace `console.log` |
| 2 | Guardado en diario con tipo, fecha, hora, miniatura | hecho | `src/screens/ScanScreen.tsx`, `src/db/index.ts` |
| 2 | Entrada manual como alternativa | hecho | `ManualFoodEntry` en `src/components/MealComponents.tsx` |
| 3 | Diario "Hoy": progreso kcal/macros, edición y borrado, navegación por días | hecho | `src/screens/TodayScreen.tsx` |
| 3 | Historial semanal y mensual con gráfico | **hecho** | `src/screens/TodayScreen.tsx` (gráfico de barras con recharts) |
| 4 | Peso e IMC: registro, categoría, gráficos peso/IMC, línea objetivo, MA 7d, progreso, sugerencia recalcular | hecho | `src/screens/WeightScreen.tsx` |
| 5 | Ajustes: editar perfil, exportar/importar JSON, borrar datos, claro/oscuro automático | hecho | `src/screens/SettingsScreen.tsx` |
| 6 | PWA: manifest, iconos | hecho | `public/manifest.webmanifest`, `public/icons/` |
| 6 | PWA: service worker, registro, offline (salvo escaneo) | **falta** | No hay `sw.js` ni registro en `main.tsx` |
| 6 | Safe areas iPhone | parcial | `src/index.css` (clases `safe-*`), pantalla usa `safe-all` |
| 6 | Aviso estimaciones orientativas (no sustituto médico) | hecho | Onboarding, Scan, About |
| — | Tests Vitest: BMR, TDEE, objetivo, IMC, límites, parseo IA bueno/mal formado | **hecho** | `tests/calculations.test.ts`, `tests/ai-analysis.test.ts` (50/50 pasan) |
| — | `npm run build` | **hecho** | sin errores TS |
| — | `npm run lint` | **hecho** | solo warnings, sin errores |
| — | `npm test` | **hecho** | 50/50 tests pasan |
| — | Infra: `.env.example`, variable `OPENROUTER_API_KEY`, despliegue serverless | **falta** | No existe `.env.example`; `@vercel/node` no instalado; sin `vercel.json`; sin proxy `/api` en Vite dev |

## Plan de trabajo (fases pendientes, un commit al terminar cada una)

1. ✅ **Cálculos con tests** — COMPLETADO (commit 1b9ac7b)
2. ✅ **Diario con historial semanal/mensual + gráfico** — COMPLETADO (commit d61acc0)
3. **Escaneo por foto**: conectar `withRetry` en `ScanScreen`, conectar edición de alimento escaneado, instalar `@vercel/node`, crear `.env.example`, añadir proxy `/api` en Vite.
4. **Peso e IMC**: verificar que ya cubre todo (está hecho); ajustes mínimos si hiciera falta.
5. **PWA y despliegue**: `sw.js` con caché de shell y offline, registro en `main.tsx`, `vercel.json`, README con pasos de despliegue (Vercel o Cloudflare Pages) y arranque local.

Luego de cada fase: resumen, actualizo este archivo y espero confirmación.
