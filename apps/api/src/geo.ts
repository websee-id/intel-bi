import type { Bindings } from "./types";

const VALID_KEY = /^[a-z0-9][a-z0-9-]{0,80}$/;

function geoFormat(env: Bindings) {
  return env.GEO_FORMAT === "topojson" ? "topojson" : "geojson";
}

function geoContentType(env: Bindings) {
  return geoFormat(env) === "topojson" ? "application/topo+json" : "application/geo+json";
}

function geoPrefix(env: Bindings) {
  return (env.GEO_PREFIX || "geo").replace(/^\/+|\/+$/g, "");
}

export function validateGeoKey(value: string) {
  return VALID_KEY.test(value);
}

export function provinceGeometryKey(env: Bindings) {
  return `${geoPrefix(env)}/provinces.${geoFormat(env)}`;
}

export function regionGeometryKey(env: Bindings, provinceKey: string) {
  return `${geoPrefix(env)}/regions/${provinceKey}.${geoFormat(env)}`;
}

export async function serveGeometry(env: Bindings, key: string) {
  const object = await env.GEO_BUCKET.get(key);

  if (!object) {
    return Response.json({ error: "Geometry not found" }, { status: 404 });
  }

  const headers = new Headers();
  if ("writeHttpMetadata" in object && typeof object.writeHttpMetadata === "function") {
    object.writeHttpMetadata(headers);
  }
  headers.set("content-type", headers.get("content-type") || geoContentType(env));
  headers.set("cache-control", "public, max-age=31536000, immutable");
  if (object.httpEtag) {
    headers.set("etag", object.httpEtag);
  }

  const body =
    env.GEO_ENCODING === "gzip" && object.body
      ? object.body.pipeThrough(new DecompressionStream("gzip"))
      : object.body;

  return new Response(body, {
    headers,
  });
}
