import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const repoRoot = path.resolve(import.meta.dirname, "../../..");
const sourceRoot = path.join(repoRoot, "backend", "seed", "geo");
const outputRoot = path.join(repoRoot, "apps", "api", "dist", "geo");

const DISTRICT_GEO_MAX_RING_POINTS = 220;
const PROVINCE_GEO_MAX_RING_POINTS = 120;

const PROVINCE_DISPLAY_ALIASES = {
  "Jakarta Raya": "DKI Jakarta",
  Yogyakarta: "DI Yogyakarta",
  "Daerah Istimewa Yogyakarta": "DI Yogyakarta",
  "Bangka Belitung": "Kepulauan Bangka Belitung",
};

const REGION_DISPLAY_ALIASES = {
  bukittinggi: "Bukit Tinggi",
  kepulauanseribu: "Kepulauan Seribu",
  pangkalpinang: "Pangkal Pinang",
  pangkajenedankepulauan: "Pangkajene dan Kepulauan",
  tanjungjabungb: "Tanjung Jabung Barat",
  tanjungjabungt: "Tanjung Jabung Timur",
  tanjungpinang: "Tanjung Pinang",
  tebingtinggi: "Tebing Tinggi",
};

const REGION_KEY_ALIASES = {
  "adm kepulauan seribu": "kepulauanseribu",
  "adm kepulauanseribu": "kepulauanseribu",
  "karang asem": "karangasem",
  "kepulauan siau tagulandang biaro": "siautagulandangbiaro",
  "kep seribu": "kepulauanseribu",
  "bukit tinggi": "bukittinggi",
  "kota sorong": "sorong",
  "pangkal pinang": "pangkalpinang",
  "pangkajene kepulauan": "pangkajenedankepulauan",
  "penajem paser utara": "penajampaserutara",
  "tanjung jabung barat": "tanjungjabungb",
  "tanjung jabung timur": "tanjungjabungt",
  "tanjung pinang": "tanjungpinang",
  "tebing tinggi": "tebingtinggi",
  terenggalek: "trenggalek",
};

function cleanText(value) {
  if (value === null || value === undefined) {
    return null;
  }

  const text = String(value).trim();
  return text || null;
}

function toComparableWords(value) {
  return String(value || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function toComparableSlug(value) {
  return toComparableWords(value).replace(/\s+/g, "");
}

function slugify(value) {
  return (
    String(value || "")
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "item"
  );
}

function normalizeProvinceDisplayName(value) {
  const text = cleanText(value);
  return text ? PROVINCE_DISPLAY_ALIASES[text] || text : "Tidak diketahui";
}

function normalizeDistrictRegionType(value) {
  const normalized = toComparableWords(value);
  return normalized.startsWith("kota") ? "Kota" : "Kabupaten";
}

function normalizeRegionKey(value) {
  const normalized = toComparableWords(value)
    .replace(/^kabupaten\s+/, "")
    .replace(/^kab\s+/, "")
    .replace(/^kota\s+/, "")
    .replace(/^adm\.?\s+/, "")
    .trim();

  return REGION_KEY_ALIASES[normalized] || toComparableSlug(normalized);
}

function normalizeRegionDisplayName(value, regionType) {
  const cleaned = cleanText(value) || "Tidak diketahui";
  const withoutPrefix = cleaned
    .replace(/^Kabupaten\s+/i, "")
    .replace(/^Kab\.\s+/i, "")
    .replace(/^Kota\s+/i, "")
    .replace(/^Adm\.?\s+/i, "")
    .trim();
  const key = normalizeRegionKey(withoutPrefix);

  return REGION_DISPLAY_ALIASES[key] || withoutPrefix;
}

function roundPoint(point) {
  return point.slice(0, 2).map((value) => Number(Number(value).toFixed(4)));
}

function samePoint(left, right) {
  return Array.isArray(left) && Array.isArray(right) && left[0] === right[0] && left[1] === right[1];
}

function simplifyRing(ring, maxPoints) {
  if (!Array.isArray(ring) || ring.length <= 10) {
    return ring.map(roundPoint);
  }

  const roundedRing = ring.map(roundPoint);
  const isClosed = samePoint(roundedRing[0], roundedRing[roundedRing.length - 1]);
  const openRing = isClosed ? roundedRing.slice(0, -1) : roundedRing.slice();
  const step = Math.max(1, Math.ceil(openRing.length / maxPoints));
  const simplified = [];

  for (let index = 0; index < openRing.length; index += step) {
    simplified.push(openRing[index]);
  }

  const lastPoint = openRing[openRing.length - 1];

  if (!samePoint(simplified[simplified.length - 1], lastPoint)) {
    simplified.push(lastPoint);
  }

  if (simplified.length < 4) {
    return roundedRing;
  }

  if (isClosed && !samePoint(simplified[0], simplified[simplified.length - 1])) {
    simplified.push(simplified[0].slice());
  }

  return simplified;
}

function simplifyGeometry(geometry, maxRingPoints) {
  if (!geometry || !geometry.type || !Array.isArray(geometry.coordinates)) {
    return geometry;
  }

  if (geometry.type === "Polygon") {
    return {
      ...geometry,
      coordinates: geometry.coordinates.map((ring) => simplifyRing(ring, maxRingPoints)),
    };
  }

  if (geometry.type === "MultiPolygon") {
    return {
      ...geometry,
      coordinates: geometry.coordinates.map((polygon) => polygon.map((ring) => simplifyRing(ring, maxRingPoints))),
    };
  }

  return geometry;
}

function readGeoJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function listGeoJsonFiles(directoryPath) {
  return fs
    .readdirSync(directoryPath, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith(".geojson"))
    .map((entry) => path.join(directoryPath, entry.name))
    .sort((left, right) => left.localeCompare(right));
}

function provinceRecord(feature) {
  const provinceName = normalizeProvinceDisplayName(feature.properties.WADMPR);
  return {
    provinceKey: `province-${slugify(provinceName)}`,
    code: cleanText(feature.properties.OBJECTID),
    provinceName,
    displayName: provinceName,
    regionType: "Provinsi",
  };
}

function districtRecord(feature) {
  const provinceName = normalizeProvinceDisplayName(feature.properties.WADMPR);
  const regionType = normalizeDistrictRegionType(feature.properties.WADMKK);
  const regionName = normalizeRegionDisplayName(feature.properties.WADMKK, regionType);

  return {
    regionKey: `region-${slugify(`${provinceName}-${regionType}-${regionName}`)}`,
    code: cleanText(feature.properties.OBJECTID),
    provinceKey: `province-${slugify(provinceName)}`,
    provinceName,
    regionName,
    regionType,
    displayName: `${regionType === "Kota" ? "Kota" : "Kab."} ${regionName}`,
  };
}

function writeJson(filePath, payload) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const json = `${JSON.stringify(payload)}\n`;
  fs.writeFileSync(filePath, json);
  fs.writeFileSync(`${filePath}.gz`, zlib.gzipSync(json, { level: 9 }));
}

function buildProvinceAsset() {
  const sourceDir = path.join(sourceRoot, "02-provinces", "province-only");
  const features = [];

  for (const filePath of listGeoJsonFiles(sourceDir)) {
    const payload = readGeoJson(filePath);
    for (const feature of payload.features || []) {
      features.push({
        type: "Feature",
        geometry: simplifyGeometry(feature.geometry, PROVINCE_GEO_MAX_RING_POINTS),
        properties: provinceRecord(feature),
      });
    }
  }

  writeJson(path.join(outputRoot, "provinces.geojson"), {
    type: "FeatureCollection",
    features,
  });
}

function buildRegionAssets() {
  const sourceDir = path.join(sourceRoot, "02-provinces", "with-districts");

  for (const filePath of listGeoJsonFiles(sourceDir)) {
    const payload = readGeoJson(filePath);
    const features = (payload.features || []).map((feature) => {
      const record = districtRecord(feature);
      return {
        type: "Feature",
        geometry: simplifyGeometry(feature.geometry, DISTRICT_GEO_MAX_RING_POINTS),
        properties: record,
      };
    });

    if (!features.length) {
      continue;
    }

    const provinceKey = `province-${slugify(features[0].properties.provinceName)}`;
    writeJson(path.join(outputRoot, "regions", `${provinceKey}.geojson`), {
      type: "FeatureCollection",
      features,
    });
  }
}

fs.rmSync(outputRoot, { recursive: true, force: true });
buildProvinceAsset();
buildRegionAssets();

const assets = [
  path.join(outputRoot, "provinces.geojson"),
  ...listGeoJsonFiles(path.join(outputRoot, "regions")),
];

const totalBytes = assets.reduce((sum, filePath) => sum + fs.statSync(filePath).size, 0);
const totalGzipBytes = assets.reduce((sum, filePath) => sum + fs.statSync(`${filePath}.gz`).size, 0);
console.log(`Built ${assets.length} geo assets in ${path.relative(repoRoot, outputRoot)}`);
console.log(`Total uncompressed size: ${(totalBytes / 1024 / 1024).toFixed(2)} MB`);
console.log(`Total gzip size: ${(totalGzipBytes / 1024 / 1024).toFixed(2)} MB`);
