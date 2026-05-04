import fs from "node:fs";
import path from "node:path";
import { neon } from "@neondatabase/serverless";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is required.");
}

const repoRoot = path.resolve(import.meta.dirname, "../../..");
const geoRoot = path.join(repoRoot, "apps", "api", "dist", "geo");
const sql = neon(databaseUrl);

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function listGeoJsonFiles(directoryPath) {
  return fs
    .readdirSync(directoryPath, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith(".geojson"))
    .map((entry) => path.join(directoryPath, entry.name))
    .sort((left, right) => left.localeCompare(right));
}

const provincesGeo = readJson(path.join(geoRoot, "provinces.geojson"));
const provinces = provincesGeo.features.map((feature) => feature.properties);
const regions = [];

for (const filePath of listGeoJsonFiles(path.join(geoRoot, "regions"))) {
  const geo = readJson(filePath);
  for (const feature of geo.features) {
    regions.push(feature.properties);
  }
}

await sql`BEGIN`;

try {
  for (const province of provinces) {
    await sql`
      INSERT INTO provinces (province_key, code, province_name, display_name)
      VALUES (${province.provinceKey}, ${province.code}, ${province.provinceName}, ${province.displayName})
      ON CONFLICT (province_key) DO UPDATE SET
        code = EXCLUDED.code,
        province_name = EXCLUDED.province_name,
        display_name = EXCLUDED.display_name
    `;

    await sql`
      INSERT INTO province_metrics (province_key)
      VALUES (${province.provinceKey})
      ON CONFLICT (province_key) DO NOTHING
    `;
  }

  for (const region of regions) {
    await sql`
      INSERT INTO regions (
        region_key, code, province_key, province_name, region_name, region_type, display_name
      )
      VALUES (
        ${region.regionKey}, ${region.code}, ${region.provinceKey}, ${region.provinceName},
        ${region.regionName}, ${region.regionType}, ${region.displayName}
      )
      ON CONFLICT (region_key) DO UPDATE SET
        code = EXCLUDED.code,
        province_key = EXCLUDED.province_key,
        province_name = EXCLUDED.province_name,
        region_name = EXCLUDED.region_name,
        region_type = EXCLUDED.region_type,
        display_name = EXCLUDED.display_name
    `;

    await sql`
      INSERT INTO region_metrics (region_key)
      VALUES (${region.regionKey})
      ON CONFLICT (region_key) DO NOTHING
    `;
  }

  await sql`COMMIT`;
} catch (error) {
  await sql`ROLLBACK`;
  throw error;
}

console.log(`Seeded ${provinces.length} provinces and ${regions.length} regions from geometry assets.`);
