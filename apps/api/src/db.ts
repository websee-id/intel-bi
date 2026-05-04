import { neon } from "@neondatabase/serverless";
import type { Bindings, Database } from "./types";

export function createNeonDatabase(env: Bindings): Database {
  if (!env.DATABASE_URL) {
    throw new Error("DATABASE_URL is required.");
  }

  if (env.DATABASE_URL.startsWith("mock://")) {
    return createMockDatabase();
  }

  const sql = neon(env.DATABASE_URL);

  return {
    query<T = Record<string, unknown>>(statement: string, params: unknown[] = []) {
      return sql.query(statement, params) as Promise<T[]>;
    },
  };
}

function createMockDatabase(): Database {
  return {
    async query<T = Record<string, unknown>>(statement: string, params: unknown[] = []) {
      try {
        const sql = statement.toLowerCase().replace(/\s+/g, " ");
        
        if (sql.includes("national_summary")) {
          return [
            {
              total_packages: 1250430,
              total_priority_packages: 45020,
              total_potential_waste: 12500000000,
              total_budget: 850000000000,
              unmapped_packages: 12000,
              multi_location_packages: 5000,
            },
          ] as unknown as T[];
        }

        if (sql.includes("from regions") || sql.includes("from region_metrics")) {
          return [
            {
              region_key: "jawa-barat",
              display_name: "Jawa Barat",
              total_packages: 15000,
              total_priority_packages: 500,
              total_flagged_packages: 0,
              total_potential_waste: 1000000000,
              total_budget: 50000000000,
              avg_risk_score: 45,
              max_risk_score: 0,
              province_key: "jawa-barat",
              province_name: "Jawa Barat",
              region_name: "Bandung",
              region_type: "Kota",
              central_packages: 0,
              provincial_packages: 0,
              local_packages: 0,
              other_packages: 0,
              central_priority_packages: 0,
              provincial_priority_packages: 0,
              local_priority_packages: 0,
              other_priority_packages: 0,
              central_potential_waste: 0,
              provincial_potential_waste: 0,
              local_potential_waste: 0,
              other_potential_waste: 0,
              central_budget: 0,
              provincial_budget: 0,
              local_budget: 0,
              other_budget: 0,
              med_severity_packages: 0,
              high_severity_packages: 0,
              absurd_severity_packages: 0,
              dominant_owner_type: null
            },
          ] as unknown as T[];
        }

        if (sql.includes("from provinces") || sql.includes("from province_metrics")) {
          return [
            {
              province_key: "jawa-barat",
              display_name: "Jawa Barat",
              province_name: "Jawa Barat",
              total_packages: 15000,
              total_priority_packages: 0,
              total_flagged_packages: 0,
              total_potential_waste: 1000000000,
              total_budget: 50000000000,
              avg_risk_score: 0,
              max_risk_score: 0,
              med_severity_packages: 0,
              high_severity_packages: 0,
              absurd_severity_packages: 0
            },
          ] as unknown as T[];
        }

        if (sql.includes("from owner_metrics")) {
          return [
            {
              owner_name: "Kementerian Kesehatan",
              owner_type: "central",
              total_packages: 5000,
              total_priority_packages: 0,
              total_flagged_packages: 0,
              total_potential_waste: 500000000,
              total_budget: 10000000000,
              med_severity_packages: 0,
              high_severity_packages: 0,
              absurd_severity_packages: 0
            },
          ] as unknown as T[];
        }

        if (sql.includes("select count(*)::int as total")) {
          return [{ total: 1 }] as unknown as T[];
        }

        if (sql.includes("packages.id, packages.source_id")) {
           return [
             {
               id: 1,
               source_id: "123",
               package_name: "Contoh Paket Mock",
               owner_name: "Dinas Kesehatan",
               owner_type: "provinsi",
               budget: 1000000,
               potential_waste: 100000,
               severity: "high",
               is_priority: true,
               schema_version: "1.0",
               satker: "Satker A",
               location_raw: "Jakarta",
               funding_source: "APBD",
               procurement_type: "Pengadaan Barang",
               procurement_method: "Tender",
               selection_date: "2026-01-01",
               reason: "Alasan audit",
               is_mencurigakan: false,
               is_pemborosan: true,
               risk_score: 80,
               active_tag_count: 2,
               is_flagged: false,
               mapped_region_count: 1
             }
           ] as unknown as T[];
        }

        return [] as T[];
      } catch (e) {
        console.error("Mock DB Error:", e);
        return [] as T[];
      }
    },
  };
}
