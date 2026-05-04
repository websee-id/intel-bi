# Nemesis
Nemesis is the public-facing investigative interface as the result of Operation Diponegoro, initiated by Abil Sudarman School of Artificial Intelligence. We ingest millions of rows of procurement data, surface anomalies, and make the findings legible to citizens, journalists, and policymakers.

Live dashboard: https://assai.id/nemesis


> End the vampire ball.


## Release Status

| Asset | Status | ETA |
|-------|--------|-----|
| Fine-tuned model | 🟡 In progress | ? |
| Scraping & Analyze source code | 🟡 In progress | ? |



Stay tuned.

## Downloads

### Dataset

[Download SIRUP raw jsonl dataset (analyzed by GPT-5.4)](https://contenflowstorage.blob.core.windows.net/shared/gpt-5.4-analyzed-sirup.zip?sp=r&st=2026-04-16T12:00:08Z&se=2029-04-16T20:15:08Z&spr=https&sv=2025-11-05&sr=b&sig=m%2FATynnnZq5gSdP8xWWw2ew41EMJZz09fDQRwpbWolk%3D)

[Download SIRUP dataset SQL Ver (analyzed by GPT-5.4-mini)](https://contenflowstorage.blob.core.windows.net/shared/datasets/dashboard.sql?sp=r&st=2026-04-16T12:16:15Z&se=2029-04-16T20:31:15Z&spr=https&sv=2025-11-05&sr=b&sig=sKPH9uazyLcYcSwhARcEwVSG%2FTld9VnGJgZ2mOZIxrA%3D)


### Model
Stay tuned

## Cloudflare/Neon API

The new lightweight API lives in `apps/api`.

Runtime split:

```txt
Cloudflare Worker + Hono -> API
Neon Postgres            -> tabular data, metrics, package pagination
Cloudflare R2            -> map geometry chunks
Frontend static files    -> MapLibre UI
```

The important rule is that `/api/bootstrap` does not include GeoJSON. Geometry is loaded separately from R2:

```txt
GET /api/geo/provinces
GET /api/geo/regions?provinceKey=<provinceKey>
```

The frontend is province-first in production: it loads `geo/provinces.geojson` initially, then loads one province's kab/kota chunk only after a province is selected. It does not request every `geo/regions/*.geojson` chunk on first load.

Set up the API:

```bash
cd apps/api
npm install
psql "$DATABASE_URL" -f schema.sql
npm test
npm run typecheck
npm run dev
```

Required Worker bindings:

```txt
DATABASE_URL=postgres://...
GEO_BUCKET=<R2 bucket binding>
GEO_PREFIX=geo
GEO_FORMAT=geojson
```

Default R2 object keys:

```txt
geo/provinces.geojson
geo/regions/jawa-barat.geojson
geo/regions/jawa-timur.geojson
```

## Legacy SQLite Backend

The old Express/SQLite backend remains under `backend/` for local reference and migration.

### 1. Prepare the Database

Download and unzip the raw dataset, then convert it to SQLite and place it at:

```bash
mv dashboard.sqlite backend/data/dashboard.sqlite
```

### 2. Run the Application

**1. Start the backend**

```bash
cd backend
npm start
```

The backend runs on `http://127.0.0.1:3000`.

**2. Serve the frontend** (in a second terminal)

```bash
cd frontend
python3 -m http.server 8080
```

Then open `http://127.0.0.1:8080` in your browser.

For the new Worker API, the frontend defaults to `http://127.0.0.1:8787/api` on localhost. Override with `window.DASHBOARD_API_BASE_URL` if needed.

## Notes

- No frontend build step required — plain HTML/CSS/JS.
- If `backend/node_modules` is missing, install dependencies:
```bash
  cd backend
  npm install
```
- For development mode with hot reload:
```bash
  cd backend
  npm run dev
```

## Environment

Backend config is loaded from `backend/.env`. Default values:

```env
PORT=3000
CORS_ORIGIN=*
SQLITE_PATH=data/dashboard.sqlite
AUDIT_DATASET_DIR=dataset
GEO_ROOT_PATH=seed/geo
```
