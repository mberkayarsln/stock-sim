const MINUTE = 60_000;

export const DEFAULT_LIMIT = { ttl: MINUTE, limit: 120 };
export const STRICT_LIMIT = { default: { ttl: MINUTE, limit: 20 } };
export const SEARCH_LIMIT = { default: { ttl: MINUTE, limit: 60 } };
