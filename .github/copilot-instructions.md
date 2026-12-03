# Repository overview

PEDROCARR is a Spanish-language interprovincial travel platform for Cuba. The root [README.md](../README.md) summarizes the project; [srs.md](../srs.md) is the source of truth for product requirements and business rules. Preserve its `RF-*` and `RNF-*` identifiers when referring to requirements.

The chosen architecture is Django for the backend and React for the frontend. The React app is in `frontend/`; reserve `backend/` for the planned Django application. The API and frontend API-client infrastructure do not exist yet.

# Build, test, and lint

The root `mise.toml` pins Node.js. Use `mise` for Node.js and Python runtimes; run unrelated tools such as Git and curl directly. From the repository root:

- Install frontend dependencies: `cd frontend && mise exec -- npm ci`
- Start the dev server: `cd frontend && mise exec -- npm run dev`
- Type-check and create a production build: `cd frontend && mise exec -- npm run build` (`tsc -b && vite build`)
- Lint all frontend files: `cd frontend && mise exec -- npm run lint` (Oxlint)
- Lint one file or directory: `cd frontend && mise exec -- npm run lint -- src/path/to/file.tsx`

There is no test script or test runner, so no single-test command is available. In the current environment, Oxlint exits with `Illegal instruction`; the TypeScript check and production build complete successfully.

# Architecture

- `frontend/src/main.tsx` mounts the app inside `BrowserRouter`. `App.tsx` owns route composition and the shared header/footer; its `ScrollToHash` effect supports links to homepage sections from other routes.
- Pages live in `frontend/src/pages/`; reusable site-wide UI lives in `frontend/src/components/`. The route shells in `PlaceholderPage.tsx` are temporary: implement planned pages at their existing paths in `App.tsx`.
- `HomePage` owns trip-search state and passes it to `TripSearchBar`. The destinations catalog passes a selected destination through React Router location state; the home page uses it to prefill the search destination.
- `frontend/src/data/destinations.ts` is the canonical typed list of public destinations and provinces. Reuse it in both search and catalog UI; keep the list aligned with RF-023–RF-026 and the SRS.
- `frontend/src/index.css` loads Tailwind CSS v4 and defines global theme tokens; `frontend/src/App.css` contains site-specific layout and responsive styles.
- The home page and search are currently static/demo UI, not backed by Django. Keep route availability, fares, reservations, and payment decisions server-authoritative when APIs are introduced; do not simulate authoritative responses or persist those values in browser storage.

# Repository conventions

- Keep UI and product-facing content in Spanish. Consult `srs.md` before changing booking, cancellation, refund, passenger, payment, or booking-window behavior.
- Preserve search validation in `TripSearchBar`: origin and destination are required and distinct, and a travel date is required. Destination selection should only prefill the search; it must not imply route availability or pricing.
- Match the site's dark navy and bright cyan palette (`#0f1629`, `#181f38`, `#00c8ff`), with visible keyboard focus and sufficient contrast. Keep the responsive hamburger menu on every viewport. The homepage header is transparent at the top and solid after scrolling.
- The image gallery uses a native dialog with Escape and arrow-key support. Keep image alt text descriptive. Temporary illustrative image sources and license details are recorded in `frontend/public/images/SOURCES.md`; these images do not represent PEDROCARR vehicles or destinations.
- The language control currently indicates Spanish only. Login is intentionally disabled until account and reservation functionality is implemented. Footer contact details are explicitly marked, nonfunctional placeholders; do not present them as verified company channels.
- Use Git-flow: do feature work on `feature/<slug>` branches based on `develop`, then merge through a pull request into `develop`. `main` is the release branch.
