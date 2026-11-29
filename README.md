# BusBuddy Frontend (Angular 19 + TypeScript)

Modern, responsive Travel & Bus Business Management web application.

## Features
- **Public Website:** Landing hero, dynamic city search, popular destinations, featured routes, upcoming trips, About & Contact pages.
- **Customer Portal:** Filterable & sortable bus search, interactive Lower/Upper deck seat map, OpenStreetMap corridor map (Leaflet) with demo GPS preview, validated passenger checkout, demo payment mode, QR-code printable ticket (`qrcode`), My Bookings (Upcoming / Completed / Cancelled) with safe cancellation.
- **Staff Counter Desk:** Walk-in customer registration, trip availability check, counter booking, and permitted status updates.
- **Admin Console:** Live PostgreSQL KPI cards, Chart.js Booking Trends & Monthly Revenue charts, Bus Fleet CRUD, Route & Stops CRUD with Leaflet map, Trip Scheduling with bus overlap protection, Customer Directory, Booking & PNR Operations, and Daily/Monthly/Annual Reports with CSV Export.

## Folder Structure
```text
src/app/
├── core/         # guards, JWT interceptor, models, API services
├── shared/       # logo, toast container, confirm dialog, Leaflet route map
├── layout/       # responsive navbar, footer, dashboard sidebar shell
└── features/     # home, auth, trips, booking, customer, admin, staff, reports, pages
```

## Local Development
```bash
npm install
npm start
```
Uses `proxy.conf.json` to forward `/api/*` to the Spring Boot backend (`http://localhost:8085` by default in dev).

## Build & Test
```bash
npm run build
npm test
```

## Deployment (Vercel / Netlify)
- **Vercel:** Connect `busbuddy-frontend` GitHub repo (`vercel.json` handles SPA routing).
- **Netlify:** `netlify.toml` sets build command `npm run build` and publish dir `dist/busbuddy-frontend/browser`.
- Update `src/environments/environment.prod.ts` with your deployed Render backend API URL before building.
