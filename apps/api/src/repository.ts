import type { Database } from "./types";
import { buildLegend, mapOwner, mapPackage, mapProvince, mapRegion, mapSummary } from "./mappers";

const REGION_SELECT = `
  SELECT
    regions.region_key,
    regions.code,
    regions.province_key,
    regions.province_name,
    regions.region_name,
    regions.region_type,
    regions.display_name,
    region_metrics.total_packages,
    region_metrics.total_priority_packages,
    region_metrics.total_flagged_packages,
    region_metrics.total_potential_waste,
    region_metrics.total_budget,
    region_metrics.avg_risk_score,
    region_metrics.max_risk_score,
    region_metrics.central_packages,
    region_metrics.provincial_packages,
    region_metrics.local_packages,
    region_metrics.other_packages,
    region_metrics.central_priority_packages,
    region_metrics.provincial_priority_packages,
    region_metrics.local_priority_packages,
    region_metrics.other_priority_packages,
    region_metrics.central_potential_waste,
    region_metrics.provincial_potential_waste,
    region_metrics.local_potential_waste,
    region_metrics.other_potential_waste,
    region_metrics.central_budget,
    region_metrics.provincial_budget,
    region_metrics.local_budget,
    region_metrics.other_budget,
    region_metrics.med_severity_packages,
    region_metrics.high_severity_packages,
    region_metrics.absurd_severity_packages,
    region_metrics.dominant_owner_type
  FROM regions
  INNER JOIN region_metrics ON region_metrics.region_key = regions.region_key
`;

const PROVINCE_SELECT = `
  SELECT
    provinces.province_key,
    provinces.code,
    provinces.province_name,
    provinces.display_name,
    province_metrics.total_packages,
    province_metrics.total_priority_packages,
    province_metrics.total_flagged_packages,
    province_metrics.total_potential_waste,
    province_metrics.total_budget,
    province_metrics.avg_risk_score,
    province_metrics.max_risk_score,
    province_metrics.med_severity_packages,
    province_metrics.high_severity_packages,
    province_metrics.absurd_severity_packages
  FROM provinces
  INNER JOIN province_metrics ON province_metrics.province_key = provinces.province_key
`;

const PACKAGE_SELECT = `
  SELECT
    packages.id,
    packages.source_id,
    packages.schema_version,
    packages.owner_name,
    packages.owner_type,
    packages.satker,
    packages.package_name,
    packages.location_raw,
    packages.budget,
    packages.funding_source,
    packages.procurement_type,
    packages.procurement_method,
    packages.selection_date,
    packages.potential_waste,
    packages.severity,
    packages.reason,
    packages.is_mencurigakan,
    packages.is_pemborosan,
    packages.risk_score,
    packages.active_tag_count,
    packages.is_priority,
    packages.is_flagged,
    packages.mapped_region_count
`;

const VALID_OWNER_TYPES = new Set(["central", "provinsi", "kabkota", "other"]);
const VALID_SEVERITIES = new Set(["low", "med", "high", "absurd"]);

type Query = Record<string, string | undefined>;

function integer(value: string | undefined, fallback: number, min: number, max: number) {
  const parsed = Number.parseInt(value || "", 10);
  if (!Number.isFinite(parsed)) {
    return fallback;
  }
  return Math.min(Math.max(parsed, min), max);
}

function booleanQuery(value: string | undefined) {
  return ["1", "true", "yes", "ya"].includes(String(value || "").trim().toLowerCase());
}

function scopedQuery(query: Query) {
  return {
    page: integer(query.page, 1, 1, Number.MAX_SAFE_INTEGER),
    pageSize: integer(query.pageSize, 25, 1, 100),
    search: String(query.search || "").trim(),
    ownerType: String(query.ownerType || "").trim(),
    severity: String(query.severity || "").trim(),
    priorityOnly: booleanQuery(query.priorityOnly),
  };
}

function packageWhere(baseSql: string, baseParams: unknown[], query: ReturnType<typeof scopedQuery>, forcedOwnerType?: string) {
  const clauses = [baseSql];
  const params = baseParams.slice();

  if (query.search) {
    const value = `%${query.search.replace(/[\\%_]/g, (match) => `\\${match}`)}%`;
    clauses.push(
      "(packages.package_name ILIKE $SEARCH OR packages.owner_name ILIKE $SEARCH OR COALESCE(packages.satker, '') ILIKE $SEARCH)"
    );
    params.push(value);
    const index = params.length;
    clauses[clauses.length - 1] = clauses[clauses.length - 1].replace(/\$SEARCH/g, `$${index}`);
  }

  const ownerType = forcedOwnerType || query.ownerType;
  if (VALID_OWNER_TYPES.has(ownerType)) {
    params.push(ownerType);
    clauses.push(`packages.owner_type = $${params.length}`);
  }

  if (VALID_SEVERITIES.has(query.severity)) {
    params.push(query.severity);
    clauses.push(`packages.severity = $${params.length}`);
  }

  if (query.priorityOnly) {
    clauses.push("packages.is_priority = true");
  }

  return {
    sql: clauses.join(" AND "),
    params,
  };
}

function pagination(totalItems: number, query: ReturnType<typeof scopedQuery>) {
  const totalPages = totalItems ? Math.ceil(totalItems / query.pageSize) : 1;
  const page = Math.min(query.page, totalPages);
  return {
    page,
    pageSize: query.pageSize,
    totalItems,
    totalPages,
    offset: (page - 1) * query.pageSize,
  };
}

export async function getBootstrap(db: Database) {
  const [summaryRows, regionRows, provinceRows, ownerRows] = await Promise.all([
    db.query("SELECT * FROM national_summary LIMIT 1"),
    db.query(`${REGION_SELECT} ORDER BY region_metrics.total_potential_waste DESC, regions.display_name ASC`),
    db.query(`${PROVINCE_SELECT} ORDER BY province_metrics.total_potential_waste DESC, provinces.display_name ASC`),
    db.query(`
      SELECT *
      FROM owner_metrics
      WHERE owner_type = 'central'
      ORDER BY total_potential_waste DESC, owner_name ASC
    `),
  ]);

  const regions = regionRows.map(mapRegion);
  const provinces = provinceRows.map(mapProvince);

  return {
    summary: mapSummary(summaryRows[0]),
    legend: buildLegend(regions.map((region) => region.totalPotentialWaste)),
    regions,
    provinceView: {
      legend: buildLegend(provinces.map((province) => province.totalPotentialWaste)),
      provinces,
    },
    ownerLists: {
      central: ownerRows.map(mapOwner),
    },
  };
}

async function packagesPage(
  db: Database,
  relationTable: "package_regions" | "package_provinces",
  relationColumn: "region_key" | "province_key",
  key: string,
  queryInput: Query,
  forcedOwnerType?: string
) {
  const query = scopedQuery(queryInput);
  const where = packageWhere(`${relationTable}.${relationColumn} = $1`, [key], query, forcedOwnerType);
  const countRows = await db.query<{ total: number }>(
    `
      SELECT COUNT(*)::int AS total
      FROM ${relationTable}
      INNER JOIN packages ON packages.id = ${relationTable}.package_id
      WHERE ${where.sql}
    `,
    where.params
  );
  const page = pagination(Number(countRows[0]?.total || 0), query);
  const rows = await db.query(
    `
      ${PACKAGE_SELECT}
      FROM ${relationTable}
      INNER JOIN packages ON packages.id = ${relationTable}.package_id
      WHERE ${where.sql}
      ORDER BY
        packages.is_priority DESC,
        packages.potential_waste DESC,
        packages.risk_score DESC,
        COALESCE(packages.budget, 0) DESC,
        packages.inserted_order ASC
      LIMIT $${where.params.length + 1} OFFSET $${where.params.length + 2}
    `,
    [...where.params, page.pageSize, page.offset]
  );

  return {
    totalItems: page.totalItems,
    page: page.page,
    pageSize: page.pageSize,
    totalPages: page.totalPages,
    rows: rows.map(mapPackage),
    filters: query,
  };
}

export async function getRegionPackages(db: Database, regionKey: string, query: Query) {
  const rows = await db.query(`${REGION_SELECT} WHERE regions.region_key = $1`, [regionKey]);
  if (!rows.length) {
    return null;
  }

  const page = await packagesPage(db, "package_regions", "region_key", regionKey, query);
  return {
    region: mapRegion(rows[0]),
    summary: { totalItems: page.totalItems, filteredItems: page.totalItems },
    pagination: {
      page: page.page,
      pageSize: page.pageSize,
      totalItems: page.totalItems,
      totalPages: page.totalPages,
    },
    filters: {
      search: page.filters.search,
      ownerType: page.filters.ownerType,
      severity: page.filters.severity,
      priorityOnly: page.filters.priorityOnly,
    },
    items: page.rows,
  };
}

export async function getProvincePackages(db: Database, provinceKey: string, query: Query) {
  const rows = await db.query(`${PROVINCE_SELECT} WHERE provinces.province_key = $1`, [provinceKey]);
  if (!rows.length) {
    return null;
  }

  const page = await packagesPage(db, "package_provinces", "province_key", provinceKey, query, "provinsi");
  return {
    province: mapProvince(rows[0]),
    summary: { totalItems: page.totalItems, filteredItems: page.totalItems },
    pagination: {
      page: page.page,
      pageSize: page.pageSize,
      totalItems: page.totalItems,
      totalPages: page.totalPages,
    },
    filters: {
      search: page.filters.search,
      severity: page.filters.severity,
      priorityOnly: page.filters.priorityOnly,
    },
    items: page.rows,
  };
}

export async function getOwnerPackages(db: Database, queryInput: Query) {
  const ownerType = String(queryInput.ownerType || "").trim();
  const ownerName = String(queryInput.ownerName || "").trim();

  if (!VALID_OWNER_TYPES.has(ownerType) || !ownerName) {
    return null;
  }

  const ownerRows = await db.query("SELECT * FROM owner_metrics WHERE owner_type = $1 AND owner_name = $2", [
    ownerType,
    ownerName,
  ]);

  if (!ownerRows.length) {
    return null;
  }

  const query = scopedQuery(queryInput);
  const where = packageWhere("packages.owner_type = $1 AND packages.owner_name = $2", [ownerType, ownerName], query);
  const countRows = await db.query<{ total: number }>(
    `SELECT COUNT(*)::int AS total FROM packages WHERE ${where.sql}`,
    where.params
  );
  const page = pagination(Number(countRows[0]?.total || 0), query);
  const rows = await db.query(
    `
      ${PACKAGE_SELECT}
      FROM packages
      WHERE ${where.sql}
      ORDER BY
        packages.is_priority DESC,
        packages.potential_waste DESC,
        packages.risk_score DESC,
        COALESCE(packages.budget, 0) DESC,
        packages.inserted_order ASC
      LIMIT $${where.params.length + 1} OFFSET $${where.params.length + 2}
    `,
    [...where.params, page.pageSize, page.offset]
  );

  return {
    owner: mapOwner(ownerRows[0]),
    summary: { totalItems: page.totalItems, filteredItems: page.totalItems },
    pagination: {
      page: page.page,
      pageSize: page.pageSize,
      totalItems: page.totalItems,
      totalPages: page.totalPages,
    },
    filters: {
      search: query.search,
      severity: query.severity,
      priorityOnly: query.priorityOnly,
    },
    items: rows.map(mapPackage),
  };
}
