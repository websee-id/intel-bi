import { describe, expect, it, vi } from "vitest";
import { createApp } from "./index";
import type { Bindings, Database } from "./types";

function createDb(rowsByToken: Record<string, unknown[]>): Database {
  const query: Database["query"] = async <T = Record<string, unknown>>(sql: string) => {
    const token = Object.keys(rowsByToken).find((key) => sql.includes(key));
    return (token ? rowsByToken[token] : []) as T[];
  };

  return {
    query: vi.fn(query) as Database["query"],
  };
}

function createGeoBucket(objects: Record<string, string>): R2Bucket {
  return {
    get: vi.fn(async (key: string) => {
      const body = objects[key];
      if (body === undefined) {
        return null;
      }

      return new Response(body, {
        headers: {
          etag: `"${key}"`,
          "content-type": "application/geo+json",
        },
      }) as unknown as R2ObjectBody;
    }),
  } as unknown as R2Bucket;
}

function createEnv(overrides: Partial<Bindings> = {}): Bindings {
  return {
    DATABASE_URL: "postgres://example",
    GEO_BUCKET: createGeoBucket({}),
    GEO_PREFIX: "geo",
    GEO_FORMAT: "geojson",
    ...overrides,
  };
}

describe("Nemesis Hono API", () => {
  it("returns a lightweight bootstrap payload without geometry", async () => {
    const db = createDb({
      "FROM national_summary": [
        {
          total_packages: 10,
          total_priority_packages: 2,
          total_potential_waste: 5000000,
          total_budget: 9000000,
          unmapped_packages: 1,
          multi_location_packages: 3,
        },
      ],
      "FROM regions": [
        {
          region_key: "jawa-barat__bandung",
          code: "3204",
          province_key: "jawa-barat",
          province_name: "Jawa Barat",
          region_name: "Bandung",
          region_type: "Kabupaten",
          display_name: "Kabupaten Bandung",
          total_packages: 7,
          total_priority_packages: 1,
          total_flagged_packages: 2,
          total_potential_waste: 3000000,
          total_budget: 8000000,
          avg_risk_score: 72.34,
          max_risk_score: 95,
          central_packages: 1,
          provincial_packages: 2,
          local_packages: 4,
          other_packages: 0,
          central_priority_packages: 0,
          provincial_priority_packages: 1,
          local_priority_packages: 0,
          other_priority_packages: 0,
          central_potential_waste: 100,
          provincial_potential_waste: 200,
          local_potential_waste: 300,
          other_potential_waste: 0,
          central_budget: 1000,
          provincial_budget: 2000,
          local_budget: 3000,
          other_budget: 0,
          med_severity_packages: 1,
          high_severity_packages: 1,
          absurd_severity_packages: 0,
        },
      ],
      "FROM provinces": [
        {
          province_key: "jawa-barat",
          code: "32",
          province_name: "Jawa Barat",
          display_name: "Jawa Barat",
          total_packages: 5,
          total_priority_packages: 1,
          total_flagged_packages: 2,
          total_potential_waste: 1000000,
          total_budget: 2000000,
          avg_risk_score: 66.1,
          max_risk_score: 90,
          med_severity_packages: 1,
          high_severity_packages: 1,
          absurd_severity_packages: 0,
        },
      ],
      "FROM owner_metrics": [
        {
          owner_type: "central",
          owner_name: "Kementerian X",
          total_packages: 2,
          total_priority_packages: 1,
          total_flagged_packages: 1,
          total_potential_waste: 100000,
          total_budget: 200000,
          med_severity_packages: 0,
          high_severity_packages: 1,
          absurd_severity_packages: 0,
        },
      ],
    });
    const app = createApp({ db });

    const response = await app.request("/api/bootstrap", {}, createEnv());
    const payload = (await response.json()) as {
      regions: Array<{ regionKey: string }>;
      provinceView: Record<string, unknown>;
      ownerLists: { central: Array<{ ownerName: string }> };
    };

    expect(response.status).toBe(200);
    expect(payload).not.toHaveProperty("geo");
    expect(payload.provinceView).not.toHaveProperty("geo");
    expect(payload.regions[0].regionKey).toBe("jawa-barat__bandung");
    expect(payload.ownerLists.central[0].ownerName).toBe("Kementerian X");
  });

  it("serves province geometry from R2 with long-lived cache headers", async () => {
    const app = createApp({ db: createDb({}) });
    const env = createEnv({
      GEO_BUCKET: createGeoBucket({
        "geo/provinces.geojson": '{"type":"FeatureCollection","features":[]}',
      }),
    });

    const response = await app.request("/api/geo/provinces", {}, env);
    const text = await response.text();

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toContain("max-age=31536000");
    expect(response.headers.get("content-type")).toContain("application/geo+json");
    expect(text).toContain("FeatureCollection");
  });

  it("uses province-scoped geometry chunks for region maps", async () => {
    const app = createApp({ db: createDb({}) });
    const bucket = createGeoBucket({
      "geo/regions/jawa-barat.geojson": '{"type":"FeatureCollection","features":[]}',
    });

    const response = await app.request("/api/geo/regions?provinceKey=jawa-barat", {}, createEnv({ GEO_BUCKET: bucket }));

    expect(response.status).toBe(200);
    expect(bucket.get).toHaveBeenCalledWith("geo/regions/jawa-barat.geojson");
  });

  it("rejects invalid geometry keys before touching R2", async () => {
    const app = createApp({ db: createDb({}) });
    const bucket = createGeoBucket({});

    const response = await app.request("/api/geo/regions?provinceKey=../secret", {}, createEnv({ GEO_BUCKET: bucket }));
    const payload = (await response.json()) as { error: string };

    expect(response.status).toBe(400);
    expect(payload.error).toBe("Invalid provinceKey");
    expect(bucket.get).not.toHaveBeenCalled();
  });
});
