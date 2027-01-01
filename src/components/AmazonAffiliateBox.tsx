"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AmazonProductRecommendation,
  AmazonStoreRegion,
  AMAZON_TAG_ES,
  AMAZON_TAG_US,
  buildAmazonUrl,
  detectUserAmazonRegion,
} from "@/lib/amazon";
import {
  fetchAmazonBundleES,
  fetchAmazonSearchES,
  fetchAmazonVariationsES,
  formatAmazonFetchedAt,
  type LiveAmazonItem,
  type LiveAmazonVariation,
} from "@/lib/amazon-creators-client";
import { trackClick } from "@/lib/client-constants";

const REGION_SYNC_EVENT = "atd:amazon-region-change";

interface AmazonAffiliateBoxProps {
  variant: "verdict" | "vs" | "inline" | "showcase" | "sidebar";
  sectionTitle: string;
  sectionSubtitle: string;
  products: [
    AmazonProductRecommendation,
    AmazonProductRecommendation,
    AmazonProductRecommendation,
  ];
  vsCompetitor?: AmazonProductRecommendation;
  source?: string;
}

interface ResolvedLiveState {
  item: LiveAmazonItem | null;
  alternatives: LiveAmazonItem[];
}

function CategoryIcon({
  type,
  size = "md",
}: {
  type: AmazonProductRecommendation["categoryType"];
  size?: "sm" | "md" | "lg";
}) {
  const dim =
    size === "sm"
      ? "h-10 w-10 text-xl"
      : size === "lg"
        ? "h-20 w-20 text-3xl"
        : "h-12 w-12 text-2xl";

  if (type === "hammer-drill") {
    return (
      <div
        className={`flex ${dim} shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-900 border border-amber-300/70`}
      >
        🧱
      </div>
    );
  }
  if (type === "electric-screwdriver") {
    return (
      <div
        className={`flex ${dim} shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-900 border border-sky-300/70`}
      >
        🪛
      </div>
    );
  }
  if (type === "tool-kit") {
    return (
      <div
        className={`flex ${dim} shrink-0 items-center justify-center rounded-xl bg-orange-500/15 text-orange-900 border border-orange-300/70`}
      >
        🧰
      </div>
    );
  }
  if (type === "battery-charger") {
    return (
      <div
        className={`flex ${dim} shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-900 border border-emerald-300/70`}
      >
        🔋
      </div>
    );
  }
  if (type === "bits-accessories") {
    return (
      <div
        className={`flex ${dim} shrink-0 items-center justify-center rounded-xl bg-slate-800 text-amber-400 border border-slate-700`}
      >
        🔩
      </div>
    );
  }
  return (
    <div
      className={`flex ${dim} shrink-0 items-center justify-center rounded-xl bg-[#0f172a] text-[#f59e0b] border border-[#d97706]/50 shadow-2xs`}
    >
      🛠️
    </div>
  );
}

function ProductMedia({
  imageUrl,
  alt,
  categoryType,
  boxClassName,
  fallbackSize = "md",
}: {
  imageUrl?: string | null;
  alt: string;
  categoryType: AmazonProductRecommendation["categoryType"];
  boxClassName: string;
  fallbackSize?: "sm" | "md" | "lg";
}) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [imageUrl]);

  if (!imageUrl || imgFailed) {
    return <CategoryIcon type={categoryType} size={fallbackSize} />;
  }

  return (
    <div
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white p-2 shadow-2xs ${boxClassName}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={imageUrl}
        alt={alt}
        loading="lazy"
        decoding="async"
        onError={() => setImgFailed(true)}
        className="h-full w-full object-contain"
      />
    </div>
  );
}

export default function AmazonAffiliateBox({
  variant,
  sectionTitle,
  sectionSubtitle,
  products,
  vsCompetitor,
  source = "article",
}: AmazonAffiliateBoxProps) {
  const [region, setRegion] = useState<AmazonStoreRegion>("ES");
  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");
  const [bundleLive, setBundleLive] = useState(false);
  const [liveItemsByAsin, setLiveItemsByAsin] = useState<
    Record<string, LiveAmazonItem>
  >({});
  const [liveSearches, setLiveSearches] = useState<
    Record<string, LiveAmazonItem[]>
  >({});
  const [variationDimensions, setVariationDimensions] = useState<string[]>([]);
  const [variations, setVariations] = useState<LiveAmazonVariation[]>([]);
  const [selectedVariationAsin, setSelectedVariationAsin] = useState<
    string | null
  >(null);
  const [oosFallbackAlts, setOosFallbackAlts] = useState<
    Record<string, LiveAmazonItem[]>
  >({});

  const visibleProducts = useMemo(() => {
    if (variant === "vs") {
      const rival = vsCompetitor || products[1];
      return [products[0], rival];
    }
    return [...products];
  }, [products, variant, vsCompetitor]);

  const primaryProduct = products[0];

  useEffect(() => {
    setRegion(detectUserAmazonRegion());
    const onRegionSync = (ev: Event) => {
      const next = (ev as CustomEvent<AmazonStoreRegion>).detail;
      if (next === "US" || next === "ES") {
        setRegion(next);
      }
    };
    window.addEventListener(REGION_SYNC_EVENT, onRegionSync);
    return () => window.removeEventListener(REGION_SYNC_EVENT, onRegionSync);
  }, []);

  const changeRegion = (next: AmazonStoreRegion) => {
    setRegion(next);
    try {
      window.localStorage.setItem("atd_amazon_region_v2", next);
    } catch {
      // ignore
    }
    try {
      window.dispatchEvent(new CustomEvent(REGION_SYNC_EVENT, { detail: next }));
    } catch {
      // ignore
    }
  };

  // Stable key for visible products to trigger ES Creators API bundle fetch
  const productsKey = useMemo(
    () =>
      visibleProducts
        .map((p) => `${p.id}|${p.asinES || ""}|${p.queryES || ""}`)
        .join("::"),
    [visibleProducts]
  );

  useEffect(() => {
    if (region !== "ES") {
      setBundleLive(false);
      setVariations([]);
      setVariationDimensions([]);
      setSelectedVariationAsin(null);
      return;
    }

    let cancelled = false;

    const asins = visibleProducts
      .map((p) => p.asinES)
      .filter((a): a is string => Boolean(a));
    const searchQueries = Array.from(
      new Set(
        visibleProducts
          .map((p) => p.queryES)
          .filter((q): q is string => Boolean(q && q.trim()))
      )
    ).slice(0, 6);

    const initialVariationAsin = primaryProduct.asinES || undefined;

    (async () => {
      const res = await fetchAmazonBundleES({
        asins,
        searchQueries,
        variationAsin: initialVariationAsin,
        partnerTag: AMAZON_TAG_ES,
      });

      if (cancelled) return;

      setBundleLive(res.live);
      setLiveItemsByAsin(res.items || {});
      setLiveSearches(res.searches || {});

      if (res.variations && res.variations.length > 0) {
        setVariationDimensions(res.dimensions || []);
        setVariations(res.variations);
      } else {
        // Resolve primary ASIN from search result so GetVariations works even without static asinES
        const primaryItem =
          (primaryProduct.asinES
            ? res.items[primaryProduct.asinES.toUpperCase()]
            : null) ||
          (primaryProduct.queryES
            ? res.searches[primaryProduct.queryES]?.[0]
            : null) ||
          null;

        if (
          primaryItem?.asin &&
          (variant === "verdict" ||
            variant === "inline" ||
            variant === "vs" ||
            variant === "showcase")
        ) {
          const varRes = await fetchAmazonVariationsES(
            primaryItem.asin,
            AMAZON_TAG_ES
          );
          if (!cancelled && varRes.variations.length > 0) {
            setVariationDimensions(varRes.dimensions);
            setVariations(varRes.variations);
          }
        }
      }

      // Ensure OOS items have in-stock alternatives via SearchItems
      const altsToFetch: Array<{ id: string; query: string; excludeAsin: string }> =
        [];
      for (const prod of visibleProducts) {
        const byAsin = prod.asinES
          ? res.items[prod.asinES.toUpperCase()] || null
          : null;
        const fromSearch = prod.queryES ? res.searches[prod.queryES] || [] : [];
        const resolved = byAsin || fromSearch[0] || null;
        if (resolved?.is_out_of_stock) {
          const existingInStock = fromSearch.filter(
            (s) => s.in_stock && !s.is_out_of_stock && s.asin !== resolved.asin
          );
          if (existingInStock.length === 0 && prod.queryES) {
            altsToFetch.push({
              id: prod.id,
              query: prod.queryES,
              excludeAsin: resolved.asin,
            });
          }
        }
      }

      if (altsToFetch.length > 0) {
        const nextAlts: Record<string, LiveAmazonItem[]> = {};
        for (const reqAlt of altsToFetch.slice(0, 3)) {
          const found = await fetchAmazonSearchES(
            reqAlt.query,
            4,
            AMAZON_TAG_ES
          );
          if (cancelled) return;
          nextAlts[reqAlt.id] = found
            .filter(
              (s) =>
                s.in_stock && !s.is_out_of_stock && s.asin !== reqAlt.excludeAsin
            )
            .slice(0, 2);
        }
        if (!cancelled) {
          setOosFallbackAlts(nextAlts);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [region, productsKey, primaryProduct.asinES, primaryProduct.queryES, variant, visibleProducts]);

  const resolveProductLive = (
    prod: AmazonProductRecommendation,
    isPrimaryCard = false
  ): ResolvedLiveState => {
    if (region !== "ES" || !bundleLive) {
      return { item: null, alternatives: [] };
    }

    const fromAsin = prod.asinES
      ? liveItemsByAsin[prod.asinES.toUpperCase()] || null
      : null;
    const searchList = prod.queryES ? liveSearches[prod.queryES] || [] : [];
    const baseItem = fromAsin || searchList[0] || null;

    let effectiveItem = baseItem;

    // Apply selected variation override on primary product card
    if (isPrimaryCard && selectedVariationAsin && variations.length > 0) {
      const chosen = variations.find((v) => v.asin === selectedVariationAsin);
      if (chosen) {
        effectiveItem = {
          asin: chosen.asin,
          country: "ES",
          partner_tag: AMAZON_TAG_ES,
          marketplace: "www.amazon.es",
          title: chosen.title || baseItem?.title || prod.title,
          detail_page_url: chosen.detail_page_url || baseItem?.detail_page_url || null,
          image_large_url: chosen.image_url || baseItem?.image_large_url || null,
          image_medium_url:
            chosen.image_url || baseItem?.image_medium_url || null,
          price_amount: chosen.price_amount,
          price_currency: "EUR",
          price_display: chosen.price_display,
          savings_amount: null,
          savings_percentage: chosen.savings_percentage,
          list_price_display: chosen.list_price_display,
          availability_type: chosen.is_out_of_stock
            ? "OUT_OF_STOCK"
            : chosen.in_stock
              ? "IN_STOCK"
              : null,
          availability_message: chosen.is_out_of_stock
            ? "Temporalmente sin stock"
            : chosen.in_stock
              ? "En stock"
              : null,
          is_buy_box_winner: true,
          merchant_name: baseItem?.merchant_name || null,
          in_stock: chosen.in_stock,
          is_out_of_stock: chosen.is_out_of_stock,
          fetched_at: baseItem?.fetched_at || new Date().toISOString(),
        };
      }
    }

    const searchAlts = searchList.filter(
      (s) =>
        s.in_stock &&
        !s.is_out_of_stock &&
        (!effectiveItem || s.asin !== effectiveItem.asin)
    );
    const alternatives =
      searchAlts.length > 0
        ? searchAlts.slice(0, 2)
        : (oosFallbackAlts[prod.id] || []).slice(0, 2);

    return { item: effectiveItem, alternatives };
  };

  const latestFetchedAt = useMemo(() => {
    if (region !== "ES" || !bundleLive) return null;
    for (const prod of visibleProducts) {
      const byAsin = prod.asinES
        ? liveItemsByAsin[prod.asinES.toUpperCase()]
        : null;
      const fromSearch = prod.queryES ? liveSearches[prod.queryES]?.[0] : null;
      const candidate = byAsin || fromSearch;
      if (candidate?.fetched_at && candidate?.price_display) {
        return formatAmazonFetchedAt(candidate.fetched_at);
      }
    }
    return null;
  }, [region, bundleLive, visibleProducts, liveItemsByAsin, liveSearches]);

  const storeName =
    region === "US" ? "Amazon.com (EE. UU.)" : "Amazon.es (España)";
  const shortStore = region === "US" ? "Amazon.com" : "Amazon.es";
  const activeTag = region === "US" ? AMAZON_TAG_US : AMAZON_TAG_ES;

  const getEffectiveUrl = (
    prod: AmazonProductRecommendation,
    liveItem: LiveAmazonItem | null
  ): string => {
    if (region === "ES" && bundleLive && liveItem?.detail_page_url) {
      return liveItem.detail_page_url;
    }
    return buildAmazonUrl(prod, region);
  };

  const onAmazonClick = (
    prod: AmazonProductRecommendation,
    pos: string,
    overrideUrl?: string,
    overrideTitle?: string
  ) => {
    const url = overrideUrl || buildAmazonUrl(prod, region);
    trackClick(`${source}-${variant}-${pos}`, {
      article_slug: prod.id,
      article_title: overrideTitle || prod.title,
      category: "amazon",
      target_url: url,
    });
  };

  const RegionSwitch = () => (
    <div className="inline-flex items-center gap-1 rounded-full bg-white border border-[var(--line)] px-2.5 py-1 text-[11px] font-bold text-slate-600">
      <span>Tienda:</span>
      <button
        type="button"
        onClick={() => changeRegion("US")}
        className={`px-2 py-0.5 rounded-full transition cursor-pointer ${
          region === "US"
            ? "bg-[#d97706] text-white font-extrabold"
            : "hover:text-slate-900"
        }`}
      >
        🇺🇸 Amazon.com
      </button>
      <button
        type="button"
        onClick={() => changeRegion("ES")}
        className={`px-2 py-0.5 rounded-full transition cursor-pointer ${
          region === "ES"
            ? "bg-[#d97706] text-white font-extrabold"
            : "hover:text-slate-900"
        }`}
      >
        🇪🇸 Amazon.es
      </button>
    </div>
  );

  const ViewModeToggle = ({ dark = false }: { dark?: boolean }) => (
    <div
      className={`inline-flex items-center gap-1 rounded-full p-1 text-[11px] font-bold ${
        dark
          ? "bg-white/10 border border-white/15 text-slate-200"
          : "bg-slate-100 border border-slate-200 text-slate-700"
      }`}
      role="tablist"
      aria-label="Cambiar vista entre tarjetas y tabla comparativa"
    >
      <button
        type="button"
        role="tab"
        aria-selected={viewMode === "cards"}
        onClick={() => setViewMode("cards")}
        className={`rounded-full px-2.5 py-1 transition cursor-pointer ${
          viewMode === "cards"
            ? "bg-[#d97706] text-white font-extrabold shadow-xs"
            : dark
              ? "hover:text-white"
              : "hover:text-slate-950"
        }`}
      >
        🗂️ Tarjetas
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={viewMode === "table"}
        onClick={() => setViewMode("table")}
        className={`rounded-full px-2.5 py-1 transition cursor-pointer ${
          viewMode === "table"
            ? "bg-[#d97706] text-white font-extrabold shadow-xs"
            : dark
              ? "hover:text-white"
              : "hover:text-slate-950"
        }`}
      >
        📊 Tabla Comparativa
      </button>
    </div>
  );

  const renderLivePriceBlock = (
    liveItem: LiveAmazonItem | null,
    alternatives: LiveAmazonItem[],
    prod: AmazonProductRecommendation,
    dark = false,
    compact = false
  ) => {
    if (region !== "ES" || !bundleLive || !liveItem) return null;

    const showPrice = Boolean(liveItem.price_display);
    const showListPrice =
      Boolean(liveItem.list_price_display) &&
      liveItem.list_price_display !== liveItem.price_display;
    const showDiscount =
      typeof liveItem.savings_percentage === "number" &&
      liveItem.savings_percentage > 0;
    const isOut = liveItem.is_out_of_stock === true;
    const isInStock = !isOut && liveItem.in_stock;

    if (!showPrice && !isOut) return null;

    return (
      <div className={compact ? "mt-2 space-y-1.5" : "mt-3 space-y-2"}>
        {showPrice && (
          <div className="flex flex-wrap items-baseline gap-2">
            <span
              className={`font-display font-extrabold ${
                compact ? "text-base" : "text-xl"
              } ${dark ? "text-amber-300" : "text-slate-950"}`}
            >
              {liveItem.price_display}
            </span>
            {showListPrice && (
              <span
                className={`text-xs line-through ${
                  dark ? "text-slate-400" : "text-slate-500"
                }`}
              >
                {liveItem.list_price_display}
              </span>
            )}
            {showDiscount && (
              <span className="inline-flex items-center rounded-full bg-emerald-600 px-2 py-0.5 text-[11px] font-extrabold text-white">
                -{liveItem.savings_percentage}%
              </span>
            )}
            {isInStock && (
              <span className="inline-flex items-center rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                ✓ En stock
              </span>
            )}
          </div>
        )}

        {isOut && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 p-2.5 text-xs text-amber-950">
            <p className="font-extrabold">
              ⚠️ Temporalmente sin stock en Amazon.es
            </p>
            {alternatives.length > 0 && (
              <div className="mt-2 space-y-1.5">
                <p className="text-[11px] font-bold text-amber-900">
                  Alternativas en stock ahora:
                </p>
                {alternatives.map((alt) => {
                  const altUrl =
                    alt.detail_page_url ||
                    `https://www.amazon.es/dp/${alt.asin}?tag=${AMAZON_TAG_ES}`;
                  return (
                    <a
                      key={alt.asin}
                      href={altUrl}
                      target="_blank"
                      rel="nofollow sponsored noopener noreferrer"
                      onClick={() =>
                        onAmazonClick(
                          prod,
                          "oos-alt",
                          altUrl,
                          alt.title || prod.title
                        )
                      }
                      className="flex items-center gap-2 rounded-lg border border-amber-200 bg-white p-1.5 hover:border-amber-400 transition"
                    >
                      {(alt.image_medium_url || alt.image_large_url) && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={alt.image_medium_url || alt.image_large_url || ""}
                          alt={alt.title || "Alternativa en stock"}
                          loading="lazy"
                          className="h-9 w-9 shrink-0 rounded bg-white object-contain p-0.5 border border-slate-100"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[11px] font-bold text-slate-900">
                          {alt.title || alt.asin}
                        </p>
                        <div className="flex items-center gap-1.5 text-[10px]">
                          {alt.price_display && (
                            <span className="font-extrabold text-slate-950">
                              {alt.price_display}
                            </span>
                          )}
                          <span className="font-bold text-emerald-700">
                            ✓ En stock
                          </span>
                        </div>
                      </div>
                      <span className="shrink-0 text-[11px] font-extrabold text-amber-700">
                        Ver →
                      </span>
                    </a>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderVariationsSelector = (baseAsin?: string | null) => {
    if (region !== "ES" || !bundleLive || variations.length <= 1) return null;
    const activeAsin = selectedVariationAsin || baseAsin || variations[0]?.asin;
    const heading =
      variationDimensions.length > 0
        ? `Opciones (${variationDimensions.join(" / ")}):`
        : "Versiones / Kits disponibles:";

    return (
      <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50/90 p-2.5">
        <p className="text-[11px] font-extrabold uppercase tracking-wide text-slate-700">
          🎛️ {heading}
        </p>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {variations.slice(0, 6).map((v) => {
            const isSelected = activeAsin === v.asin;
            return (
              <button
                key={v.asin}
                type="button"
                onClick={() => setSelectedVariationAsin(v.asin)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                  isSelected
                    ? "border-[#d97706] bg-amber-50 text-slate-950 ring-1 ring-[#d97706]"
                    : "border-slate-200 bg-white text-slate-700 hover:border-slate-400"
                }`}
              >
                <span className="max-w-[140px] truncate">{v.label}</span>
                {v.price_display && (
                  <span className="font-extrabold text-[#b45309]">
                    {v.price_display}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const renderLegalFooter = (dark = false) => {
    if (region === "ES" && bundleLive && latestFetchedAt) {
      return (
        <p
          className={`mt-4 text-[11px] leading-snug ${
            dark ? "text-slate-400" : "text-slate-500"
          } text-center`}
        >
          Precio y disponibilidad en Amazon.es consultados el {latestFetchedAt}.
          Los precios y la disponibilidad del producto son exactos en la fecha y
          hora indicadas y están sujetos a cambios. Afiliado Amazon (
          {AMAZON_TAG_ES}).
        </p>
      );
    }
    return null;
  };

  const renderComparisonTable = (
    itemsToCompare: AmazonProductRecommendation[],
    dark = false
  ) => (
    <div
      className={`mt-5 overflow-x-auto rounded-2xl border ${
        dark
          ? "border-white/15 bg-white text-slate-900"
          : "border-slate-200 bg-white text-slate-900"
      } shadow-sm`}
    >
      <table className="w-full min-w-[680px] border-collapse text-left text-xs">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50 font-display text-[11px] uppercase tracking-wider text-slate-700">
            <th className="p-3">Herramienta / Accesorio</th>
            <th className="p-3">
              {region === "ES" && bundleLive ? "Precio y Stock ES" : "Tienda"}
            </th>
            <th className="p-3">Trabajo Ideal</th>
            <th className="p-3">Batería / Cargador</th>
            <th className="p-3">Mandril / Brocas</th>
            <th className="p-3 text-right">Oferta</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200">
          {itemsToCompare.map((item, idx) => {
            const { item: liveItem } = resolveProductLive(item, idx === 0);
            const url = getEffectiveUrl(item, liveItem);
            const imgUrl =
              region === "ES" && bundleLive
                ? liveItem?.image_medium_url || liveItem?.image_large_url
                : null;
            return (
              <tr key={item.id + idx} className="hover:bg-amber-50/40">
                <td className="p-3 align-top">
                  <div className="flex items-start gap-2.5">
                    <ProductMedia
                      imageUrl={imgUrl}
                      alt={item.title}
                      categoryType={item.categoryType}
                      boxClassName="h-14 w-14"
                      fallbackSize="sm"
                    />
                    <div className="min-w-0 max-w-[240px]">
                      <span className="inline-block rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-900">
                        {item.badge}
                      </span>
                      <p className="mt-1 font-display font-extrabold text-slate-900 leading-snug">
                        {item.title}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="p-3 align-top whitespace-nowrap">
                  {region === "ES" && bundleLive && liveItem?.price_display ? (
                    <div className="space-y-1">
                      <p className="font-display text-sm font-extrabold text-slate-950">
                        {liveItem.price_display}
                      </p>
                      {liveItem.list_price_display &&
                        liveItem.list_price_display !==
                          liveItem.price_display && (
                          <p className="text-[11px] text-slate-500 line-through">
                            {liveItem.list_price_display}
                          </p>
                        )}
                      {typeof liveItem.savings_percentage === "number" &&
                        liveItem.savings_percentage > 0 && (
                          <span className="inline-block rounded-full bg-emerald-600 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                            -{liveItem.savings_percentage}%
                          </span>
                        )}
                      {liveItem.is_out_of_stock ? (
                        <p className="text-[10px] font-extrabold text-amber-800">
                          ⚠️ Sin stock
                        </p>
                      ) : liveItem.in_stock ? (
                        <p className="text-[10px] font-bold text-emerald-700">
                          ✓ En stock
                        </p>
                      ) : null}
                    </div>
                  ) : (
                    <span className="text-[11px] font-semibold text-slate-600">
                      Consultar en {shortStore}
                    </span>
                  )}
                </td>
                <td className="p-3 align-top text-slate-700">
                  {item.specs?.jobType || "Uso general en departamento"}
                </td>
                <td className="p-3 align-top text-slate-700">
                  {item.specs?.batteryChargerCompat || "Consultar ficha"}
                </td>
                <td className="p-3 align-top text-slate-700">
                  {item.specs?.bitsAndChuckCompat || "Estándar universal"}
                </td>
                <td className="p-3 align-top text-right whitespace-nowrap">
                  <a
                    href={url}
                    target="_blank"
                    rel="nofollow sponsored noopener noreferrer"
                    onClick={() =>
                      onAmazonClick(item, `table-${idx + 1}`, url)
                    }
                    className="inline-flex items-center gap-1 rounded-lg bg-[#d97706] px-3 py-2 font-display text-[11px] font-extrabold text-white hover:bg-[#b45309] transition"
                  >
                    Ver en {shortStore} →
                  </a>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );

  // 1. VERDICT VARIANT
  if (variant === "verdict") {
    const { item: livePrimary, alternatives: primaryAlts } = resolveProductLive(
      primaryProduct,
      true
    );
    const url = getEffectiveUrl(primaryProduct, livePrimary);
    const imgUrl =
      region === "ES" && bundleLive
        ? livePrimary?.image_large_url || livePrimary?.image_medium_url
        : null;

    return (
      <section
        aria-label="Recomendación destacada de herramienta y compatibilidad en Amazon"
        className="my-8 rounded-3xl border-2 border-[#d97706]/45 bg-gradient-to-br from-[#f8fafc] via-white to-[#fef3c7]/65 p-5 sm:p-7 shadow-[0_20px_50px_-28px_rgba(217,119,6,0.35)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-amber-200/70">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0f172a] px-3 py-1 text-xs font-extrabold text-amber-300">
            {primaryProduct.badge}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <ViewModeToggle />
            <RegionSwitch />
          </div>
        </div>

        {viewMode === "table" ? (
          renderComparisonTable(visibleProducts, false)
        ) : (
          <div className="mt-5 grid gap-6 md:grid-cols-[1fr_auto] md:items-center">
            <div>
              <div className="flex items-start gap-4">
                <ProductMedia
                  imageUrl={imgUrl}
                  alt={primaryProduct.title}
                  categoryType={primaryProduct.categoryType}
                  boxClassName="h-24 w-24 sm:h-28 sm:w-28"
                  fallbackSize="md"
                />
                <div className="min-w-0 flex-1">
                  <h3 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 leading-snug">
                    {primaryProduct.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-700 leading-relaxed">
                    {primaryProduct.subtitle}
                  </p>
                  {renderLivePriceBlock(
                    livePrimary,
                    primaryAlts,
                    primaryProduct,
                    false,
                    false
                  )}
                </div>
              </div>

              {renderVariationsSelector(livePrimary?.asin)}

              {primaryProduct.specs && (
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5 rounded-2xl bg-white/95 border border-[var(--line)] p-3.5 text-xs">
                  <div>
                    <span className="font-extrabold text-[#b45309] uppercase block">
                      💵 Presupuesto en Amazon
                    </span>
                    <span className="text-slate-800 font-semibold">
                      {primaryProduct.specs.budgetRange}
                    </span>
                  </div>
                  <div>
                    <span className="font-extrabold text-[#0284c7] uppercase block">
                      🧱 Tipo de Trabajo Ideal
                    </span>
                    <span className="text-slate-800 font-semibold">
                      {primaryProduct.specs.jobType}
                    </span>
                  </div>
                  <div>
                    <span className="font-extrabold text-[#059669] uppercase block">
                      🔋 Batería y Cargador Compatible
                    </span>
                    <span className="text-slate-800 font-semibold">
                      {primaryProduct.specs.batteryChargerCompat}
                    </span>
                  </div>
                  <div>
                    <span className="font-extrabold text-slate-800 uppercase block">
                      🔩 Mandril, Brocas y Puntas
                    </span>
                    <span className="text-slate-800 font-semibold">
                      {primaryProduct.specs.bitsAndChuckCompat}
                    </span>
                  </div>
                </div>
              )}

              <ul className="mt-4 space-y-1.5 text-xs sm:text-sm text-slate-700">
                {primaryProduct.features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <span className="mt-0.5 font-extrabold text-emerald-700">
                      ✓
                    </span>
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-col items-stretch md:w-64 gap-2.5 rounded-2xl bg-[#0f172a] p-4 text-white">
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300 text-center">
                Oferta Verificada · {storeName}
              </span>
              {region === "ES" && bundleLive && livePrimary?.price_display && (
                <div className="text-center">
                  <p className="font-display text-2xl font-extrabold text-white">
                    {livePrimary.price_display}
                  </p>
                  {livePrimary.list_price_display &&
                    livePrimary.list_price_display !==
                      livePrimary.price_display && (
                      <p className="text-xs text-slate-400 line-through">
                        {livePrimary.list_price_display}
                      </p>
                    )}
                </div>
              )}
              <a
                href={url}
                target="_blank"
                rel="nofollow sponsored noopener noreferrer"
                onClick={() => onAmazonClick(primaryProduct, "verdict-cta", url)}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#fbbf24] to-[#f59e0b] px-4 py-3.5 text-center font-display text-sm font-extrabold text-slate-950 shadow-lg hover:brightness-105 transition"
              >
                <span>{primaryProduct.ctaLabel}</span>
                <span aria-hidden>→</span>
              </a>
              <p className="text-[11px] text-center text-white/70 leading-snug">
                Revisa si eliges Kit con batería o Bare Tool en {shortStore} (ID:{" "}
                {activeTag})
              </p>
            </div>
          </div>
        )}

        {renderLegalFooter(false)}
      </section>
    );
  }

  // 2. VS VARIANT (Side-by-side comparison)
  if (variant === "vs") {
    const rival = vsCompetitor || products[1];
    const contenders = [primaryProduct, rival];
    return (
      <section
        aria-label="Comparativa directa de herramientas en Amazon"
        className="my-8 rounded-3xl border-2 border-slate-900/15 bg-gradient-to-b from-slate-950 to-slate-900 p-5 sm:p-7 text-white shadow-xl"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-wider text-amber-400">
              ⚖️ Duelo Técnico Cara a Cara en Amazon
            </span>
            <h3 className="font-display text-xl sm:text-2xl font-extrabold mt-0.5">
              {sectionTitle}
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <ViewModeToggle dark />
            <RegionSwitch />
          </div>
        </div>

        {viewMode === "table" ? (
          renderComparisonTable(contenders, true)
        ) : (
          <div className="mt-5 grid gap-5 md:grid-cols-2">
            {contenders.map((item, idx) => {
              const { item: liveItem, alternatives } = resolveProductLive(
                item,
                idx === 0
              );
              const url = getEffectiveUrl(item, liveItem);
              const imgUrl =
                region === "ES" && bundleLive
                  ? liveItem?.image_large_url || liveItem?.image_medium_url
                  : null;
              return (
                <div
                  key={item.id + idx}
                  className="flex flex-col justify-between rounded-2xl bg-white p-5 text-slate-900 shadow-lg"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <span className="inline-block rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-900">
                        {item.badge}
                      </span>
                      <ProductMedia
                        imageUrl={imgUrl}
                        alt={item.title}
                        categoryType={item.categoryType}
                        boxClassName="h-20 w-20"
                        fallbackSize="sm"
                      />
                    </div>
                    <h4 className="mt-2.5 font-display text-lg font-extrabold leading-snug">
                      {item.title}
                    </h4>
                    {renderLivePriceBlock(
                      liveItem,
                      alternatives,
                      item,
                      false,
                      true
                    )}
                    {idx === 0 && renderVariationsSelector(liveItem?.asin)}
                    <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                      {item.subtitle}
                    </p>
                    {item.specs && (
                      <div className="mt-3 space-y-1 rounded-xl bg-slate-50 p-3 text-xs border border-slate-200">
                        <p>
                          <strong>💵 Presupuesto:</strong>{" "}
                          {item.specs.budgetRange}
                        </p>
                        <p>
                          <strong>🧱 Trabajo:</strong> {item.specs.jobType}
                        </p>
                        <p>
                          <strong>🔋 Batería:</strong>{" "}
                          {item.specs.batteryChargerCompat}
                        </p>
                        <p>
                          <strong>🔩 Brocas/Mandril:</strong>{" "}
                          {item.specs.bitsAndChuckCompat}
                        </p>
                      </div>
                    )}
                  </div>
                  <a
                    href={url}
                    target="_blank"
                    rel="nofollow sponsored noopener noreferrer"
                    onClick={() => onAmazonClick(item, `vs-${idx + 1}`, url)}
                    className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#f59e0b] to-[#d97706] px-4 py-3 font-display text-xs sm:text-sm font-extrabold text-white shadow hover:brightness-110 transition"
                  >
                    <span>Ver precio hoy en {shortStore}</span>
                    <span aria-hidden>→</span>
                  </a>
                </div>
              );
            })}
          </div>
        )}

        {renderLegalFooter(true)}
      </section>
    );
  }

  // 3. INLINE VARIANT (Mid-article high CTR card on 100% of pages)
  if (variant === "inline") {
    const { item: livePrimary, alternatives: primaryAlts } = resolveProductLive(
      primaryProduct,
      true
    );
    const url = getEffectiveUrl(primaryProduct, livePrimary);
    const imgUrl =
      region === "ES" && bundleLive
        ? livePrimary?.image_large_url || livePrimary?.image_medium_url
        : null;

    return (
      <aside
        aria-label="Producto recomendado en Amazon relacionado con este artículo"
        className="my-8 rounded-3xl border border-amber-300/80 bg-gradient-to-r from-[#fffbeb] via-white to-[#f0f9ff] p-5 sm:p-6 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0f172a] px-3 py-0.5 text-[11px] font-extrabold text-amber-300">
            {primaryProduct.badge}
          </span>
          <RegionSwitch />
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-start gap-3.5 flex-1 min-w-0">
            <ProductMedia
              imageUrl={imgUrl}
              alt={primaryProduct.title}
              categoryType={primaryProduct.categoryType}
              boxClassName="h-20 w-20 sm:h-24 sm:w-24"
              fallbackSize="md"
            />
            <div className="min-w-0 flex-1">
              <h3 className="font-display text-lg sm:text-xl font-extrabold text-slate-900 leading-snug">
                {primaryProduct.title}
              </h3>
              {renderLivePriceBlock(
                livePrimary,
                primaryAlts,
                primaryProduct,
                false,
                true
              )}
              <p className="mt-1.5 text-xs sm:text-sm text-slate-600">
                {primaryProduct.subtitle}
              </p>
              {primaryProduct.specs && (
                <p className="mt-2 text-xs font-semibold text-emerald-900 bg-emerald-50 border border-emerald-200/80 rounded-lg px-2.5 py-1.5">
                  🔋 <strong>Compatibilidad:</strong>{" "}
                  {primaryProduct.specs.batteryChargerCompat} · 🔩{" "}
                  {primaryProduct.specs.bitsAndChuckCompat}
                </p>
              )}
              {renderVariationsSelector(livePrimary?.asin)}
            </div>
          </div>

          <div className="sm:w-52 shrink-0 flex flex-col gap-1.5">
            <a
              href={url}
              target="_blank"
              rel="nofollow sponsored noopener noreferrer"
              onClick={() => onAmazonClick(primaryProduct, "inline-cta", url)}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#fbbf24] to-[#f59e0b] px-4 py-3 text-center font-display text-xs sm:text-sm font-extrabold text-slate-950 shadow hover:brightness-105 transition"
            >
              <span>Ver en {shortStore}</span>
              <span aria-hidden>→</span>
            </a>
            <span className="text-[10px] text-center text-slate-500">
              Afiliado {shortStore} ({activeTag})
            </span>
          </div>
        </div>
        {renderLegalFooter(false)}
      </aside>
    );
  }

  // 4. SIDEBAR VARIANT (Desktop sticky widget)
  if (variant === "sidebar") {
    return (
      <div className="rounded-2xl border border-[var(--line)] bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between gap-1 pb-2.5 border-b border-[var(--line)]">
          <span className="text-xs font-extrabold uppercase tracking-wider text-[#b45309]">
            🛒 Top {shortStore}
          </span>
          <div className="inline-flex gap-1 text-[10px] font-bold">
            <button
              type="button"
              onClick={() => changeRegion("US")}
              className={`px-1.5 py-0.5 rounded cursor-pointer ${
                region === "US"
                  ? "bg-amber-500 text-slate-950"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              🇺🇸 US
            </button>
            <button
              type="button"
              onClick={() => changeRegion("ES")}
              className={`px-1.5 py-0.5 rounded cursor-pointer ${
                region === "ES"
                  ? "bg-amber-500 text-slate-950"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              🇪🇸 ES
            </button>
          </div>
        </div>
        <div className="mt-3 space-y-3">
          {products.slice(0, 2).map((item, i) => {
            const { item: liveItem, alternatives } = resolveProductLive(
              item,
              false
            );
            const url = getEffectiveUrl(item, liveItem);
            const imgUrl =
              region === "ES" && bundleLive
                ? liveItem?.image_medium_url || liveItem?.image_large_url
                : null;
            return (
              <div
                key={item.id + i}
                className="rounded-xl bg-slate-50 p-3 border border-slate-200/80"
              >
                <div className="flex items-start gap-2.5">
                  <ProductMedia
                    imageUrl={imgUrl}
                    alt={item.title}
                    categoryType={item.categoryType}
                    boxClassName="h-12 w-12"
                    fallbackSize="sm"
                  />
                  <div className="min-w-0 flex-1">
                    <span className="block text-[10px] font-extrabold text-emerald-800">
                      {i === 0
                        ? "1. Herramienta Principal"
                        : "2. Compatible / Kit"}
                    </span>
                    <p className="mt-0.5 font-display text-xs font-extrabold text-slate-900 line-clamp-2">
                      {item.title}
                    </p>
                  </div>
                </div>
                {renderLivePriceBlock(
                  liveItem,
                  alternatives,
                  item,
                  false,
                  true
                )}
                {!(region === "ES" && bundleLive && liveItem?.price_display) &&
                  item.specs && (
                    <p className="mt-1 text-[11px] text-slate-600">
                      {item.specs.budgetRange}
                    </p>
                  )}
                <a
                  href={url}
                  target="_blank"
                  rel="nofollow sponsored noopener noreferrer"
                  onClick={() => onAmazonClick(item, `sidebar-${i + 1}`, url)}
                  className="mt-2 inline-flex w-full items-center justify-center rounded-lg bg-[#0f172a] px-3 py-2 text-[11px] font-extrabold text-amber-300 hover:bg-slate-800 transition"
                >
                  Ver precio en {shortStore} →
                </a>
              </div>
            );
          })}
        </div>
        {region === "ES" && bundleLive && latestFetchedAt && (
          <p className="mt-2.5 text-[10px] text-slate-500 text-center">
            Amazon.es actualizado: {latestFetchedAt}
          </p>
        )}
      </div>
    );
  }

  // 5. SHOWCASE VARIANT (3-card cross-sell showcase: Tool + Compatible Battery/Charger + Compatible Bits)
  return (
    <section
      aria-label="Vitrina de herramientas, baterías y brocas compatibles en Amazon"
      className="my-12 rounded-3xl bg-gradient-to-br from-[#0f172a] via-[#111827] to-[#1e293b] p-6 sm:p-8 text-white shadow-2xl"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-white/10">
        <div className="max-w-2xl">
          <span className="inline-block rounded-full bg-amber-400/15 border border-amber-400/30 px-3 py-1 text-xs font-extrabold text-amber-300">
            🛠️ Selección Compatible en {storeName}
          </span>
          <h2 className="mt-2.5 font-display text-2xl sm:text-3xl font-extrabold text-white">
            {sectionTitle}
          </h2>
          <p className="mt-1.5 text-sm text-slate-300">{sectionSubtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ViewModeToggle dark />
          <RegionSwitch />
        </div>
      </div>

      {viewMode === "table" ? (
        renderComparisonTable(products, true)
      ) : (
        <div className="mt-6 grid gap-5 md:grid-cols-3">
          {products.map((prod, idx) => {
            const { item: liveItem, alternatives } = resolveProductLive(
              prod,
              idx === 0
            );
            const url = getEffectiveUrl(prod, liveItem);
            const imgUrl =
              region === "ES" && bundleLive
                ? liveItem?.image_large_url || liveItem?.image_medium_url
                : null;
            return (
              <div
                key={prod.id + idx}
                className="flex flex-col justify-between rounded-2xl bg-white p-5 text-slate-900 shadow-lg"
              >
                <div>
                  <span className="inline-block rounded-full bg-slate-900 px-2.5 py-1 text-[11px] font-extrabold text-amber-300">
                    {prod.badge}
                  </span>

                  <div className="mt-3 flex justify-center">
                    <ProductMedia
                      imageUrl={imgUrl}
                      alt={prod.title}
                      categoryType={prod.categoryType}
                      boxClassName="h-36 w-full"
                      fallbackSize="lg"
                    />
                  </div>

                  <h3 className="mt-3 font-display text-lg font-extrabold leading-snug text-slate-900">
                    {prod.title}
                  </h3>

                  {renderLivePriceBlock(
                    liveItem,
                    alternatives,
                    prod,
                    false,
                    true
                  )}

                  {idx === 0 && renderVariationsSelector(liveItem?.asin)}

                  <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                    {prod.subtitle}
                  </p>

                  {prod.specs && (
                    <div className="mt-3 rounded-xl bg-slate-50 border border-slate-200 p-2.5 text-[11px] space-y-1">
                      <p>
                        <strong className="text-amber-800">Presupuesto:</strong>{" "}
                        {prod.specs.budgetRange}
                      </p>
                      <p>
                        <strong className="text-emerald-800">
                          Batería/Cargador:
                        </strong>{" "}
                        {prod.specs.batteryChargerCompat}
                      </p>
                      <p>
                        <strong className="text-sky-900">Brocas/Puntas:</strong>{" "}
                        {prod.specs.bitsAndChuckCompat}
                      </p>
                    </div>
                  )}

                  <ul className="mt-3 space-y-1.5 text-xs text-slate-700">
                    {prod.features.slice(0, 3).map((f) => (
                      <li key={f} className="flex items-start gap-1.5">
                        <span className="font-extrabold text-emerald-600">
                          ✓
                        </span>
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <a
                  href={url}
                  target="_blank"
                  rel="nofollow sponsored noopener noreferrer"
                  onClick={() => onAmazonClick(prod, `showcase-${idx + 1}`, url)}
                  className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#fbbf24] to-[#f59e0b] px-4 py-3 font-display text-xs sm:text-sm font-extrabold text-slate-950 shadow hover:brightness-105 transition"
                >
                  <span>Ver precio y stock en {shortStore}</span>
                  <span aria-hidden>→</span>
                </a>
              </div>
            );
          })}
        </div>
      )}

      {renderLegalFooter(true)}

      <p className="mt-3 text-[11px] text-slate-400 text-center">
        En calidad de Afiliado de Amazon ({AMAZON_TAG_US} en Amazon.com y{" "}
        {AMAZON_TAG_ES} en Amazon.es), ArreglaTuDepa.com obtiene ingresos por
        las compras adscritas que cumplen los requisitos aplicables sin ningún
        costo adicional para ti.
      </p>
    </section>
  );
}
