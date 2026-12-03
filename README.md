# PedrocarrClon

Sitio web de PEDROCARR SRL para presentar sus servicios de transporte interprovincial en Cuba.

## Frontend

La aplicación de interfaz está en `frontend/` y usa React, TypeScript, Vite, Tailwind CSS y React Router. El backend Django está planificado para `backend/`, pero todavía no está implementado.

El proyecto fija Node.js mediante el `mise.toml` de la raíz. Desde la raíz:

```sh
cd frontend
mise exec -- npm ci
mise exec -- npm run dev
```

Para validar la aplicación:

```sh
cd frontend
mise exec -- npm run build
mise exec -- npm run lint
```

La página actual usa contenido demostrativo y no se conecta aún con una API.

## Requisitos

Consulta [srs.md](./srs.md) para los requisitos funcionales, reglas de negocio y criterios de aceptación.
