# Pedrocarr — Frontend

SPA del panel de administración: React 19, Vite, TypeScript, Tailwind CSS 4 y
shadcn/ui. Consume la API DRF en `/api/v1/`.

## Comandos

```bash
npm install
npm run dev        # http://localhost:5173 (proxy /api -> http://localhost:8000)
npm run lint
npm run typecheck
npm test
npm run build
```

Copia `.env.example` a `.env` si necesitas apuntar a otra API con
`VITE_API_URL`.

## Estructura

```
src/
  components/ui/   Componentes shadcn/ui
  lib/             Cliente de API y utilidades
  pages/           Pantallas
  test/            Configuración de Vitest
```
