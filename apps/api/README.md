# Nemesis Hono API

This is the lightweight Cloudflare Worker API for the map dashboard.

## Runtime layout

- Hono runs in Cloudflare Workers.
- Neon Postgres stores tabular dashboard data and metrics.
- Cloudflare R2 stores map geometry chunks.
- `/api/bootstrap` deliberately excludes geometry.

## Environment

Set these bindings before deploy:

```txt
DATABASE_URL=postgres://...
GEO_BUCKET=<R2 bucket binding>
GEO_PREFIX=geo
GEO_FORMAT=geojson
GEO_ENCODING=gzip
```

`GEO_FORMAT` supports `geojson` or `topojson`.
`GEO_ENCODING=gzip` is used when R2 stores gzip-compressed objects under their normal `.geojson` keys. The Worker streams them through `DecompressionStream`, so clients still receive normal JSON.

## R2 keys

Default keys:

```txt
geo/provinces.geojson
geo/regions/<provinceKey>.geojson
```

If `GEO_FORMAT=topojson`, the suffix becomes `.topojson`.

## Commands

```bash
npm install
npm test
npm run typecheck
npm run dev
```

Create the Neon schema with:

```bash
psql "$DATABASE_URL" -f schema.sql
```
