export type Bindings = {
  DATABASE_URL: string;
  GEO_BUCKET: R2Bucket;
  GEO_PREFIX?: string;
  GEO_FORMAT?: string;
  GEO_ENCODING?: string;
};

export type Database = {
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
};

export type AppVariables = {
  db: Database;
};

export type GeoJson = {
  type: "FeatureCollection";
  features: unknown[];
};
