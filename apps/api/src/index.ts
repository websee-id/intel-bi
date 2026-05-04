import { Hono } from "hono";
import { cors } from "hono/cors";
import { createNeonDatabase } from "./db";
import { provinceGeometryKey, regionGeometryKey, serveGeometry, validateGeoKey } from "./geo";
import { getBootstrap, getOwnerPackages, getProvincePackages, getRegionPackages } from "./repository";
import type { AppVariables, Bindings, Database } from "./types";

type CreateAppOptions = {
  db?: Database;
};

function queryObject(url: string) {
  return Object.fromEntries(new URL(url).searchParams.entries());
}

function getDb(c: { env: Bindings; get: (key: "db") => Database | undefined; set: (key: "db", value: Database) => void }) {
  const existing = c.get("db");
  if (existing) {
    return existing;
  }

  const db = createNeonDatabase(c.env);
  c.set("db", db);
  return db;
}

export function createApp(options: CreateAppOptions = {}) {
  const app = new Hono<{ Bindings: Bindings; Variables: AppVariables }>();

  app.use(
    "*",
    cors({
      origin: "*",
      allowMethods: ["GET", "HEAD", "OPTIONS"],
      maxAge: 86400,
    })
  );

  if (options.db) {
    app.use("*", async (c, next) => {
      c.set("db", options.db as Database);
      await next();
    });
  }

  app.get("/api/health", (c) => c.json({ status: "ok" }));

  app.get("/api/bootstrap", async (c) => {
    const payload = await getBootstrap(getDb(c));
    return c.json(payload, 200, {
      "cache-control": "public, max-age=60, stale-while-revalidate=300",
    });
  });

  app.get("/api/geo/provinces", (c) => serveGeometry(c.env, provinceGeometryKey(c.env)));

  app.get("/api/geo/regions", (c) => {
    const provinceKey = c.req.query("provinceKey") || "";
    if (!validateGeoKey(provinceKey)) {
      return c.json({ error: "Invalid provinceKey" }, 400);
    }

    return serveGeometry(c.env, regionGeometryKey(c.env, provinceKey));
  });

  app.get("/api/regions/:regionKey/packages", async (c) => {
    const payload = await getRegionPackages(getDb(c), c.req.param("regionKey"), queryObject(c.req.url));
    if (!payload) {
      return c.json({ error: "Region not found" }, 404);
    }
    return c.json(payload);
  });

  app.get("/api/provinces/:provinceKey/packages", async (c) => {
    const payload = await getProvincePackages(getDb(c), c.req.param("provinceKey"), queryObject(c.req.url));
    if (!payload) {
      return c.json({ error: "Province not found" }, 404);
    }
    return c.json(payload);
  });

  app.get("/api/owners/packages", async (c) => {
    const payload = await getOwnerPackages(getDb(c), queryObject(c.req.url));
    if (!payload) {
      return c.json({ error: "Owner not found" }, 404);
    }
    return c.json(payload);
  });

  app.onError((error, c) => {
    console.error(error);
    return c.json({ error: "Internal server error" }, 500);
  });

  return app;
}

export default {
  fetch(request: Request, env: Bindings, ctx: ExecutionContext) {
    return createApp().fetch(request, env, ctx);
  },
};
