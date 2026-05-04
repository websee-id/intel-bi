const LEGEND_COLORS = ["#7b86a3", "#b5a882", "#d4a999", "#8b7332", "#a83c2e"];

type Row = Record<string, unknown>;
type LegendRange = {
  key: string;
  color: string;
  min: number;
  max: number;
};

function numberValue(value: unknown): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function stringValue(value: unknown): string {
  return value === null || value === undefined ? "" : String(value);
}

function rounded(value: unknown): number {
  return Number(numberValue(value).toFixed(2));
}

export function buildLegend(values: number[]) {
  const positiveValues = values.filter((value) => value > 0).sort((left, right) => left - right);
  const ranges: LegendRange[] = [];

  if (!positiveValues.length) {
    return {
      zeroColor: "#243155",
      ranges,
    };
  }

  const quantiles = [0.2, 0.4, 0.6, 0.8, 1].map((ratio) => {
    const index = Math.min(positiveValues.length - 1, Math.floor((positiveValues.length - 1) * ratio));
    return positiveValues[index];
  });

  let minimum = positiveValues[0];

  for (let index = 0; index < quantiles.length; index += 1) {
    const maximum = quantiles[index];

    if (maximum < minimum) {
      continue;
    }

    if (ranges.length && maximum === ranges[ranges.length - 1].max) {
      continue;
    }

    ranges.push({
      key: `band-${index + 1}`,
      color: LEGEND_COLORS[Math.min(index, LEGEND_COLORS.length - 1)],
      min: minimum,
      max: maximum,
    });

    minimum = maximum + 0.01;
  }

  return {
    zeroColor: "#243155",
    ranges,
  };
}

export function mapSummary(row: Row = {}) {
  return {
    totalPackages: numberValue(row.total_packages),
    totalPriorityPackages: numberValue(row.total_priority_packages),
    totalPotentialWaste: numberValue(row.total_potential_waste),
    totalBudget: numberValue(row.total_budget),
    unmappedPackages: numberValue(row.unmapped_packages),
    multiLocationPackages: numberValue(row.multi_location_packages),
  };
}

export function mapOwner(row: Row) {
  return {
    ownerType: stringValue(row.owner_type),
    ownerName: stringValue(row.owner_name),
    totalPackages: numberValue(row.total_packages),
    totalPriorityPackages: numberValue(row.total_priority_packages),
    totalFlaggedPackages: numberValue(row.total_flagged_packages),
    totalPotentialWaste: numberValue(row.total_potential_waste),
    totalBudget: numberValue(row.total_budget),
    severityCounts: {
      med: numberValue(row.med_severity_packages),
      high: numberValue(row.high_severity_packages),
      absurd: numberValue(row.absurd_severity_packages),
    },
  };
}

export function mapRegion(row: Row) {
  return {
    regionKey: stringValue(row.region_key),
    code: stringValue(row.code),
    provinceKey: stringValue(row.province_key),
    provinceName: stringValue(row.province_name),
    regionName: stringValue(row.region_name),
    regionType: stringValue(row.region_type),
    displayName: stringValue(row.display_name),
    totalPackages: numberValue(row.total_packages),
    totalPriorityPackages: numberValue(row.total_priority_packages),
    totalFlaggedPackages: numberValue(row.total_flagged_packages),
    totalPotentialWaste: numberValue(row.total_potential_waste),
    totalBudget: numberValue(row.total_budget),
    avgRiskScore: rounded(row.avg_risk_score),
    maxRiskScore: numberValue(row.max_risk_score),
    ownerMix: {
      central: numberValue(row.central_packages),
      provinsi: numberValue(row.provincial_packages),
      kabkota: numberValue(row.local_packages),
      other: numberValue(row.other_packages),
    },
    ownerMetrics: {
      central: {
        totalPackages: numberValue(row.central_packages),
        totalPriorityPackages: numberValue(row.central_priority_packages),
        totalPotentialWaste: numberValue(row.central_potential_waste),
        totalBudget: numberValue(row.central_budget),
      },
      provinsi: {
        totalPackages: numberValue(row.provincial_packages),
        totalPriorityPackages: numberValue(row.provincial_priority_packages),
        totalPotentialWaste: numberValue(row.provincial_potential_waste),
        totalBudget: numberValue(row.provincial_budget),
      },
      kabkota: {
        totalPackages: numberValue(row.local_packages),
        totalPriorityPackages: numberValue(row.local_priority_packages),
        totalPotentialWaste: numberValue(row.local_potential_waste),
        totalBudget: numberValue(row.local_budget),
      },
      other: {
        totalPackages: numberValue(row.other_packages),
        totalPriorityPackages: numberValue(row.other_priority_packages),
        totalPotentialWaste: numberValue(row.other_potential_waste),
        totalBudget: numberValue(row.other_budget),
      },
    },
    severityCounts: {
      med: numberValue(row.med_severity_packages),
      high: numberValue(row.high_severity_packages),
      absurd: numberValue(row.absurd_severity_packages),
    },
    dominantOwnerType: stringValue(row.dominant_owner_type) || null,
  };
}

export function mapProvince(row: Row) {
  const totalPackages = numberValue(row.total_packages);

  return {
    provinceKey: stringValue(row.province_key),
    code: stringValue(row.code),
    provinceName: stringValue(row.province_name),
    regionName: stringValue(row.province_name),
    regionType: "Provinsi",
    displayName: stringValue(row.display_name),
    totalPackages,
    totalPriorityPackages: numberValue(row.total_priority_packages),
    totalFlaggedPackages: numberValue(row.total_flagged_packages),
    totalPotentialWaste: numberValue(row.total_potential_waste),
    totalBudget: numberValue(row.total_budget),
    avgRiskScore: rounded(row.avg_risk_score),
    maxRiskScore: numberValue(row.max_risk_score),
    ownerMix: {
      central: 0,
      provinsi: totalPackages,
      kabkota: 0,
      other: 0,
    },
    ownerMetrics: {
      central: { totalPackages: 0, totalPriorityPackages: 0, totalPotentialWaste: 0, totalBudget: 0 },
      provinsi: {
        totalPackages,
        totalPriorityPackages: numberValue(row.total_priority_packages),
        totalPotentialWaste: numberValue(row.total_potential_waste),
        totalBudget: numberValue(row.total_budget),
      },
      kabkota: { totalPackages: 0, totalPriorityPackages: 0, totalPotentialWaste: 0, totalBudget: 0 },
      other: { totalPackages: 0, totalPriorityPackages: 0, totalPotentialWaste: 0, totalBudget: 0 },
    },
    severityCounts: {
      med: numberValue(row.med_severity_packages),
      high: numberValue(row.high_severity_packages),
      absurd: numberValue(row.absurd_severity_packages),
    },
    dominantOwnerType: totalPackages > 0 ? "provinsi" : null,
  };
}

export function mapPackage(row: Row) {
  const nullableBoolean = (value: unknown) => (value === null || value === undefined ? null : Boolean(value));

  return {
    id: numberValue(row.id),
    sourceId: row.source_id === null || row.source_id === undefined ? null : String(row.source_id),
    packageName: stringValue(row.package_name),
    ownerName: stringValue(row.owner_name),
    ownerType: stringValue(row.owner_type),
    satker: stringValue(row.satker),
    locationRaw: stringValue(row.location_raw),
    budget: numberValue(row.budget),
    fundingSource: stringValue(row.funding_source),
    procurementType: stringValue(row.procurement_type),
    procurementMethod: stringValue(row.procurement_method),
    selectionDate: stringValue(row.selection_date),
    audit: {
      schemaVersion: stringValue(row.schema_version),
      severity: stringValue(row.severity),
      potensiPemborosan: numberValue(row.potential_waste),
      reason: stringValue(row.reason),
      flags: {
        isMencurigakan: nullableBoolean(row.is_mencurigakan),
        isPemborosan: nullableBoolean(row.is_pemborosan),
      },
    },
    meta: {
      isPriority: Boolean(row.is_priority),
      isFlagged: Boolean(row.is_flagged),
      riskScore: numberValue(row.risk_score),
      activeTagCount: numberValue(row.active_tag_count),
      mappedRegionCount: numberValue(row.mapped_region_count),
    },
  };
}
