# Repository overview

The product is a Spanish-language interprovincial travel platform for PEDROCARR. [srs.md](../srs.md) is the detailed functional and business requirements source; [README.md](../README.md) gives the short project description.

The chosen architecture is Django for the backend and React for the frontend. The frontend is implemented in `frontend/`; reserve `backend/` for the Django application. The Django API has not been implemented yet.

# Frontend commands

The root `mise.toml` pins Node.js. Use `mise` for Node.js and Python runtimes only; run unrelated tools such as Git and curl directly.

From the repository root:

- Install frontend dependencies: `cd frontend && mise exec -- npm ci`
- Start development server: `cd frontend && mise exec -- npm run dev`
- Production build and TypeScript check: `cd frontend && mise exec -- npm run build`
- Lint: `cd frontend && mise exec -- npm run lint` (runs Oxlint)

There is no test script or single-test runner yet. The build runs `tsc -b` before Vite. In the current environment, Oxlint exits with `Illegal instruction`; the TypeScript and production build complete successfully.

# Application structure

- `frontend/src/App.tsx` defines React Router routes and shared page layout. `ScrollToHash` keeps links to homepage sections working from other routes.
- `frontend/src/components/` contains the shared responsive header and footer.
- `frontend/src/pages/` contains the home page and temporary pages for routes planned by later issues.
- `frontend/src/App.css` holds the site-specific responsive layout; `frontend/src/index.css` loads Tailwind CSS v4 and defines global theme tokens.
- `frontend/public/images/` contains temporary illustrative images. Their source links and license are recorded in `SOURCES.md`.

The current home page is static/demo content and does not call a backend. Keep route, fare, availability, reservation, and payment state server-authoritative when Django APIs are added.

# Product and UI conventions

- Keep UI and product-facing content in Spanish. Preserve SRS identifiers (`RF-*`, `RNF-*`) when editing requirements.
- Match the official site's dark navy and bright cyan palette (`#0f1629`, `#181f38`, `#00c8ff`) while keeping contrast and keyboard focus visible.
- Use the hamburger navigation on every viewport; it opens as a floating rounded panel. The homepage header is transparent at scroll position zero and gains a solid background after scrolling. The gallery uses a native dialog, supports Escape and arrow keys, and needs descriptive image alt text.
- The language control currently indicates Spanish only. The login control is intentionally disabled until the account/reservation work is implemented.
- Images in the gallery are temporary stock illustrations, not PEDROCARR vehicles or destinations. Replace them with authorized brand photography before production; keep asset source/license records.
- The footer's contact values are explicitly marked, nonfunctional placeholders requested for this prototype. Replace them with verified company channels before publication; do not present placeholders as real contact details.
- The SRS's booking rules matter for future work: a reservation is confirmed only after payment is recorded and the ticket is issued; check `srs.md` before changing cancellation, refund, passenger, or booking-window behavior.
