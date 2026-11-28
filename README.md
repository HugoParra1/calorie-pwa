# Calorie Tracker PWA

PWA mobile-first en español (kcal, kg, cm) para iPhone ("Añadir a pantalla de
inicio"). Seguimiento de calorías, peso e IMC con escaneo de comida por foto
(vía IA de visión en backend serverless sin exponer la API key).

Stack: React 19 + TypeScript + Vite, Tailwind CSS, Dexie (IndexedDB),
Recharts (gráficos), Zod (validación), OpenRouter (visión IA).

## Requisitos

- Node.js 18+
- Una clave de API de OpenRouter (gratuita): https://openrouter.ai

## Arranque en local

1. Instalar dependencias:
   ```powershell
   npm install
   ```

2. Copiar el ejemplo de variables de entorno y rellenar la clave:
   ```powershell
   Copy-Item .env.example .env
   # Editar .env y poner tu OPENROUTER_API_KEY
   ```

3. Ejecutar en desarrollo:
   ```powershell
   npm run dev
   ```

   La app está en http://localhost:5173. El escaneo por foto usa el proxy
   `/api` (configurado en `vite.config.ts`) que apunta al backend local en
   el puerto 3001. En desarrollo local sin servidor real, el escaneo
   devolverá error de conexión; el resto de la app funciona sin backend.

4. Ejecutar pruebas, lint y build:
   ```powershell
   npm test
   npm run lint
   npm run build
   ```

   Los tres deben pasar sin errores.

## Despliegue gratis (Vercel o Cloudflare Pages)

### Vercel (recomendado para las funciones /api)

1. Subir el repositorio a GitHub.
2. Importar el proyecto en Vercel (https://vercel.com).
3. Configurar las variables de entorno en Vercel (Settings → Environment
   Variables):
   - `OPENROUTER_API_KEY`: tu clave de OpenRouter (no se sube al repo).
   - `AI_MODEL`: modelo de visión, ej. `google/gemini-2.0-flash-exp:free`
     (opcional, por defecto usa el primero de la lista).
   - `VERCEL_URL`: se rellena automáticamente por Vercel.
4. Desplegar. La función `/api/analyze` se despliega automáticamente gracias
   a `vercel.json` y `@vercel/node`.
5. Abrir la URL de Vercel en Safari del iPhone y usar "Añadir a pantalla de
   inicio". Requiere HTTPS (Vercel lo da por defecto).

### Cloudflare Pages

1. Subir el repositorio a GitHub.
2. Conectar el repositorio en Cloudflare Pages.
3. Configuración de build:
   - Build command: `npm run build`
   - Build output directory: `dist`
4. Agregar las variables de entorno `OPENROUTER_API_KEY` y `AI_MODEL`.
5. Desplegar. Abrir en Safari del iPhone → "Añadir a pantalla de inicio".

## Estructura

- `src/` — código fuente de la app (React + Vite)
- `api/analyze.ts` — función serverless que llama a OpenRouter con la API key
- `public/sw.js` — service worker (offline salvo escaneo)
- `public/manifest.webmanifest` — manifiesto PWA
- `vercel.json` — rutas y funciones para despliegue en Vercel
- `.env.example` — plantilla de variables de entorno (la clave real NUNCA va
  en el repositorio)

## Privacidad y descargo de responsabilidad

- Todos los datos se guardan localmente en tu dispositivo (IndexedDB). No hay
  cuentas de usuario ni servidores de base de datos.
- La API key de IA nunca sale de tu dispositivo: el cliente llama al backend
  serverless, que añade la clave y llama a OpenRouter.
- Las estimaciones calóricas y de IMC son orientativas y no sustituyen el
  consejo de un médico, dietista o nutricionista.
