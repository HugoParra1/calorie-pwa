# AGENTS.md — calorie-pwa

PWA móvil en español (React 19 + TS + Vite, Tailwind, Dexie/IndexedDB, Recharts, Zod, date-fns). No hay base de datos remota: todo se guarda en IndexedDB. Único backend: `api/analyze.ts` (OpenRouter; la API key nunca va al cliente).

## Comandos (PowerShell: usa `;`, no `&&` entre comandos)
- `npm run dev` → http://localhost:5173
- `npm run build` = `tsc -b && vite build`
- `npm run lint` = oxlint (`.oxlintrc.json`: `react/rules-of-hooks` es error; los warnings se toleran)
- `npm test` = vitest run (50 tests). Uno solo: `npx vitest run tests/calculations.test.ts`
- Verificar siempre build + lint + test antes de commit; el usuario pide commits separados por cambio lógico.

## Arquitectura no obvia
- Entrada: `src/main.tsx` (registra `/sw.js`) → `src/App.tsx` → `AppProvider` (`src/contexts/AppContext.tsx`, reducer) → `src/screens/*`.
- `src/App.tsx` es dueño de `activeTab`; `TabBar` es controlado por props (`activeTab`, `onTabChange`). State local de pestañas ya causó que todas las pantallas mostraran "Hoy".
- `.screen` en `src/index.css` es `fixed inset-0`. El contenedor principal de `App.tsx` reserva `calc(5rem + env(safe-area-inset-bottom))` abajo y las pantallas hija usan `flex-1 flex flex-col min-h-0`. No añadir `pb-*` por pantalla para esquivar la barra inferior.
- Datos: `src/db/index.ts` (Dexie); las tablas se consultan por `date` (`YYYY-MM-dd`). `getDailySummary(date)` ya devuelve calorías/macros + comidas + peso + agua.
- Cálculos en `src/lib/calculations.ts`, validación IA en `src/lib/ai-analysis.ts` (zod), compresión de foto en `src/utils/image.ts`.

## Gotchas
- Fechas locales: `format(d, 'yyyy-MM-dd')` de date-fns. `d.toISOString().split('T')[0]` desplaza el día en husos negativos; el historial antiguo lo usa, no copiar el patrón.
- `vite.config.ts` proxía `/api` a `http://localhost:3001`; no hay servidor local incluido, así que el escaneo falla en dev y el resto funciona.
- `public/sw.js` es cache-first con `CACHE_NAME = 'calorie-tracker-v1'`: al cambiar el shell, subir esa versión o los usuarios ven código viejo. `/api/*` siempre va a red.
- `vercel.json`: **no declarar `runtime`** en `functions` (Vercel lo auto-detecta; los valores explícitos dieron `[invalid_function_runtime]`). La ruta de estáticos debe ir antes del catch-all SPA o `manifest.webmanifest`/JS se sirven como `text/html`.
- `tests/setup.ts` mockea crypto, indexedDB, matchMedia y ResizeObserver: no hace falta IndexedDB real. El aviso de `__dirname` en `vitest.config.ts` es esperado.
- No hay CI ni hooks de pre-commit; la verificación es local.

UI en español y unidades métricas.
