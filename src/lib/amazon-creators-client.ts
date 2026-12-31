import { AMAZON_TAG_ES } from "./amazon";

export const AMAZON_PRODUCTS_ENDPOINT =
  "https://ehwjvuhbimqakvzqbvvg.supabase.co/functions/v1/amazon-products";

const ASIN_RE = /^[A-Z0-9]{10}$/;
const MEMORY_TTL_MS = 10 * 60 * 1000; // 10 minutes in-memory cache

export interface LiveAmazonItem {
  asin: string;
  country: string;
  partner_tag: string;
  marketplace: string;
  title: string | null;
  detail_page_url: string | null;
  image_large_url: string | null;
  image_medium_url: string | null;
  price_amount: number | null;
  price_currency: string | null;
  price_display: string | null;
  savings_amount: number | null;
  savings_percentage: number | null;
  list_price_display: string | null;
  availability_type: string | null;
  availability_message: string | null;
  is_buy_box_winner: boolean | null;
  merchant_name: string | null;
  in_stock: boolean;
  is_out_of_stock: boolean;
  fetched_at: string;
  expires_at?: string;
}

export interface LiveAmazonVariation {
  asin: string;
  title: string | null;
  label: string;
  attributes: Record<string, string>;
  detail_page_url: string;
  image_url: string | null;
  price_amount: number | null;
  price_display: string | null;
  savings_percentage: number | null;
  list_price_display: string | null;
  in_stock: boolean;
  is_out_of_stock: boolean;
}

export interface AmazonBundleRequest {
  asins?: string[];
  searchQueries?: string[];
  variationAsin?: string;
  partnerTag?: string;
}

export interface AmazonBundleResult {
  ok: boolean;
  live: boolean;
  country: "ES";
  partner_tag: string;
  items: Record<string, LiveAmazonItem>;
  searches: Record<string, LiveAmazonItem[]>;
  dimensions: string[];
  variations: LiveAmazonVariation[];
  reason?: string;
}

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const itemCache = new Map<string, CacheEntry<LiveAmazonItem>>();
const searchCache = new Map<string, CacheEntry<LiveAmazonItem[]>>();
const variationCache = new Map<
  string,
  CacheEntry<{ dimensions: string[]; variations: LiveAmazonVariation[] }>
>();
const inFlightBundles = new Map<string, Promise<AmazonBundleResult>>();
const inFlightVariations = new Map<
  string,
  Promise<{ dimensions: string[]; variations: LiveAmazonVariation[]; live: boolean }>
>();
const inFlightSearches = new Map<string, Promise<LiveAmazonItem[]>>();

function getCached<T>(map: Map<string, CacheEntry<T>>, key: string): T | null {
  const entry = map.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    map.delete(key);
    return null;
  }
  return entry.value;
}

function setCached<T>(map: Map<string, CacheEntry<T>>, key: string, value: T) {
  map.set(key, { value, expiresAt: Date.now() + MEMORY_TTL_MS });
}

function normalizeAsins(asins?: string[]): string[] {
  if (!Array.isArray(asins)) return [];
  return Array.from(
    new Set(
      asins
        .map((a) => String(a || "").trim().toUpperCase())
        .filter((a) => ASIN_RE.test(a))
    )
  )
    .sort()
    .slice(0, 10);
}

function normalizeQueries(queries?: string[]): string[] {
  if (!Array.isArray(queries)) return [];
  return Array.from(
    new Set(
      queries
        .map((q) => String(q || "").trim())
        .filter(Boolean)
    )
  ).slice(0, 6);
}

export async function fetchAmazonBundleES(
  req: AmazonBundleRequest
): Promise<AmazonBundleResult> {
  const partnerTag = req.partnerTag || AMAZON_TAG_ES;
  const asins = normalizeAsins(req.asins);
  const searchQueries = normalizeQueries(req.searchQueries);
  const variationAsin =
    req.variationAsin && ASIN_RE.test(req.variationAsin.trim().toUpperCase())
      ? req.variationAsin.trim().toUpperCase()
      : "";

  const items: Record<string, LiveAmazonItem> = {};
  const searches: Record<string, LiveAmazonItem[]> = {};
  let dimensions: string[] = [];
  let variations: LiveAmazonVariation[] = [];

  const missingAsins: string[] = [];
  for (const asin of asins) {
    const cached = getCached(itemCache, `${partnerTag}:${asin}`);
    if (cached) {
      items[asin] = cached;
    } else {
      missingAsins.push(asin);
    }
  }

  const missingQueries: string[] = [];
  for (const q of searchQueries) {
    const cached = getCached(searchCache, `${partnerTag}:${q.toLowerCase()}`);
    if (cached) {
      searches[q] = cached;
    } else {
      missingQueries.push(q);
    }
  }

  let needVariations = false;
  if (variationAsin) {
    const cachedVar = getCached(variationCache, `${partnerTag}:${variationAsin}`);
    if (cachedVar) {
      dimensions = cachedVar.dimensions;
      variations = cachedVar.variations;
    } else {
      needVariations = true;
    }
  }

  if (
    missingAsins.length === 0 &&
    missingQueries.length === 0 &&
    !needVariations
  ) {
    const hasAny =
      Object.keys(items).length > 0 ||
      Object.values(searches).some((arr) => arr.length > 0) ||
      variations.length > 0;
    return {
      ok: true,
      live: hasAny,
      country: "ES",
      partner_tag: partnerTag,
      items,
      searches,
      dimensions,
      variations,
    };
  }

  const inflightKey = JSON.stringify({
    t: partnerTag,
    a: missingAsins,
    q: [...missingQueries].sort(),
    v: needVariations ? variationAsin : "",
  });

  let promise = inFlightBundles.get(inflightKey);
  if (!promise) {
    promise = (async (): Promise<AmazonBundleResult> => {
      try {
        const res = await fetch(AMAZON_PRODUCTS_ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "bundle",
            country: "ES",
            partner_tag: partnerTag,
            asins: missingAsins,
            search_queries: missingQueries.slice(0, 6),
            variation_asin: needVariations ? variationAsin : undefined,
          }),
        });

        if (!res.ok) {
          return {
            ok: false,
            live: false,
            country: "ES",
            partner_tag: partnerTag,
            items: {},
            searches: {},
            dimensions: [],
            variations: [],
            reason: `http_${res.status}`,
          };
        }

        const data = await res.json();
        const fetchedItems: Record<string, LiveAmazonItem> =
          data?.items && typeof data.items === "object" ? data.items : {};
        const fetchedSearches: Record<string, LiveAmazonItem[]> =
          data?.searches && typeof data.searches === "object"
            ? data.searches
            : {};
        const fetchedDims: string[] = Array.isArray(data?.dimensions)
          ? data.dimensions
          : [];
        const fetchedVars: LiveAmazonVariation[] = Array.isArray(
          data?.variations
        )
          ? data.variations
          : [];

        for (const [k, item] of Object.entries(fetchedItems)) {
          if (item && item.asin) {
            setCached(itemCache, `${partnerTag}:${k.toUpperCase()}`, item);
          }
        }
        for (const [q, arr] of Object.entries(fetchedSearches)) {
          if (Array.isArray(arr)) {
            setCached(searchCache, `${partnerTag}:${q.toLowerCase()}`, arr);
            for (const item of arr) {
              if (item && item.asin) {
                setCached(itemCache, `${partnerTag}:${item.asin}`, item);
              }
            }
          }
        }
        if (needVariations && variationAsin) {
          setCached(variationCache, `${partnerTag}:${variationAsin}`, {
            dimensions: fetchedDims,
            variations: fetchedVars,
          });
        }

        return {
          ok: Boolean(data?.ok),
          live: Boolean(data?.live),
          country: "ES",
          partner_tag: partnerTag,
          items: fetchedItems,
          searches: fetchedSearches,
          dimensions: fetchedDims,
          variations: fetchedVars,
          reason: data?.reason,
        };
      } catch {
        return {
          ok: false,
          live: false,
          country: "ES",
          partner_tag: partnerTag,
          items: {},
          searches: {},
          dimensions: [],
          variations: [],
          reason: "network_error",
        };
      } finally {
        inFlightBundles.delete(inflightKey);
      }
    })();

    inFlightBundles.set(inflightKey, promise);
  }

  const fetched = await promise;
  const mergedItems = { ...items, ...fetched.items };
  const mergedSearches = { ...searches, ...fetched.searches };
  const mergedDims = needVariations ? fetched.dimensions : dimensions;
  const mergedVars = needVariations ? fetched.variations : variations;

  const hasAny =
    Object.keys(mergedItems).length > 0 ||
    Object.values(mergedSearches).some((arr) => arr.length > 0) ||
    mergedVars.length > 0;

  return {
    ok: fetched.ok || hasAny,
    live: hasAny,
    country: "ES",
    partner_tag: partnerTag,
    items: mergedItems,
    searches: mergedSearches,
    dimensions: mergedDims,
    variations: mergedVars,
    reason: hasAny ? undefined : fetched.reason,
  };
}

export async function fetchAmazonVariationsES(
  asin: string,
  partnerTag: string = AMAZON_TAG_ES
): Promise<{
  dimensions: string[];
  variations: LiveAmazonVariation[];
  live: boolean;
}> {
  const cleanAsin = String(asin || "").trim().toUpperCase();
  if (!ASIN_RE.test(cleanAsin)) {
    return { dimensions: [], variations: [], live: false };
  }

  const cacheKey = `${partnerTag}:${cleanAsin}`;
  const cached = getCached(variationCache, cacheKey);
  if (cached) {
    return {
      dimensions: cached.dimensions,
      variations: cached.variations,
      live: cached.variations.length > 0,
    };
  }

  let promise = inFlightVariations.get(cacheKey);
  if (!promise) {
    promise = (async () => {
      try {
        const res = await fetch(AMAZON_PRODUCTS_ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "variations",
            country: "ES",
            partner_tag: partnerTag,
            variation_asin: cleanAsin,
          }),
        });
        if (!res.ok) {
          return { dimensions: [], variations: [], live: false };
        }
        const data = await res.json();
        const dimensions: string[] = Array.isArray(data?.dimensions)
          ? data.dimensions
          : [];
        const variations: LiveAmazonVariation[] = Array.isArray(
          data?.variations
        )
          ? data.variations
          : [];
        setCached(variationCache, cacheKey, { dimensions, variations });
        return {
          dimensions,
          variations,
          live: variations.length > 0,
        };
      } catch {
        return { dimensions: [], variations: [], live: false };
      } finally {
        inFlightVariations.delete(cacheKey);
      }
    })();
    inFlightVariations.set(cacheKey, promise);
  }

  return promise;
}

export async function fetchAmazonSearchES(
  keywords: string,
  limit = 3,
  partnerTag: string = AMAZON_TAG_ES
): Promise<LiveAmazonItem[]> {
  const cleanQuery = String(keywords || "").trim();
  if (!cleanQuery) return [];

  const cacheKey = `${partnerTag}:${cleanQuery.toLowerCase()}`;
  const cached = getCached(searchCache, cacheKey);
  if (cached) return cached.slice(0, limit);

  let promise = inFlightSearches.get(cacheKey);
  if (!promise) {
    promise = (async () => {
      try {
        const res = await fetch(AMAZON_PRODUCTS_ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "search",
            country: "ES",
            partner_tag: partnerTag,
            keywords: cleanQuery,
            limit: Math.min(Math.max(limit, 1), 6),
          }),
        });
        if (!res.ok) return [];
        const data = await res.json();
        const results: LiveAmazonItem[] = Array.isArray(data?.results)
          ? data.results
          : [];
        setCached(searchCache, cacheKey, results);
        for (const item of results) {
          if (item && item.asin) {
            setCached(itemCache, `${partnerTag}:${item.asin}`, item);
          }
        }
        return results;
      } catch {
        return [];
      } finally {
        inFlightSearches.delete(cacheKey);
      }
    })();
    inFlightSearches.set(cacheKey, promise);
  }

  const all = await promise;
  return all.slice(0, limit);
}

export function formatAmazonFetchedAt(iso?: string | null): string | null {
  if (!iso) return null;
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return null;
    return new Intl.DateTimeFormat("es-ES", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(d);
  } catch {
    return null;
  }
}
