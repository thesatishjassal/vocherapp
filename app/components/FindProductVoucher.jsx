"use client";
import React, {
  useState, useEffect, useMemo, useRef, useDeferredValue, useCallback, memo,
} from "react";

/* ---------- Product loading from the Panvic API ----------
   Source: GET https://api.panvic.in/products/  -> plain array of product objects
   { id, itemcode, itemname, description, unit, category, subcategory, price, quantity,
     rackcode, thumbnail, size, color, model, brand, cct, beamangle, cri, cutoutdia,
     lumens, watt, in_display, ... }
   thumbnail is a relative path ("/uploads/product_12_ab.jpg") -> prefixed with API_BASE.

   1. Fetched ONCE per page load and shared (memory cache + in-flight promise).
   2. Saved in sessionStorage -> reopening the modal / refreshing shows items instantly,
      then a fresh copy is fetched in the background (prices change in the DB).
   3. A lowercase search string is built once per item, so filtering is cheap.
   4. Only the first 50 matches are rendered.
*/

const API_BASE = "https://api.panvic.in";
const DATA_URL = `${API_BASE}/products/`;
const CACHE_KEY = "api_products_v1";
const MAX_RESULTS = 50;

let memoryCache = null;
let inflight = null;
let refreshed = false; // background refresh done for this page load

const UNIT = { pcs: "Piece", piece: "Piece", mtr: "Meter", meter: "Meter", "roll (5 mtr)": "Roll (5 m)" };

const imageUrl = (t) => {
  if (!t) return "";
  if (/^https?:\/\//i.test(t)) return t;
  return `${API_BASE}${t.startsWith("/") ? "" : "/"}${t}`;
};

// API object -> item used by the UI (keeps every API field so handleProductSelect gets them all)
const slim = (p) => {
  const itemcode = String(p.itemcode ?? "");
  const itemname = String(p.itemname ?? "");
  const brand = String(p.brand ?? "").trim();
  const category = String(p.category ?? "").trim();
  const unitRaw = String(p.unit ?? "").trim();
  const dash = itemname.indexOf(" – ");
  return {
    ...p,
    itemcode,
    itemname,
    image: imageUrl(p.thumbnail),
    title: dash > 0 ? itemname.slice(0, dash) : itemname,
    brand,
    category,
    unit: UNIT[unitRaw.toLowerCase()] || unitRaw,
    price: p.price ?? null,
    cct: p.cct || "",
    beamangle: p.beamangle || "",
    cri: p.cri || "",
    cutoutdia: p.cutoutdia || "",
    lumens: p.lumens || "",
    _s: `${itemcode} ${itemname} ${brand} ${category} ${p.subcategory || ""} ${p.model || ""}`.toLowerCase(),
    _c: itemcode.toLowerCase().replace(/[^a-z0-9]/g, ""), // "ARL-2703" -> "arl2703"
    _b: BRAND_ALIASES[brand.toLowerCase()] || brand.toLowerCase(),
    _k: category.toLowerCase(),
  };
};

// Only the fields the UI + quotation need go into sessionStorage (keeps it under the quota).
const KEEP = [
  "id", "itemcode", "itemname", "description", "unit", "category", "subcategory", "price",
  "quantity", "thumbnail", "size", "color", "model", "brand", "cct", "beamangle", "cri",
  "cutoutdia", "lumens", "watt", "in_display",
];
const forStorage = (rows) =>
  rows.map((p) => {
    const o = {};
    for (const k of KEEP) if (p[k] !== null && p[k] !== undefined && p[k] !== "") o[k] = p[k];
    return o;
  });

const loadProducts = () => {
  if (inflight) return inflight;
  inflight = fetch(DATA_URL, { headers: { Accept: "application/json" } })
    .then((r) => {
      if (!r.ok) throw new Error("Could not load products");
      return r.json();
    })
    .then((rows) => {
      const list = Array.isArray(rows) ? rows : rows?.products || rows?.items || [];
      memoryCache = list.map(slim);
      try {
        sessionStorage.setItem(CACHE_KEY, JSON.stringify(forStorage(list)));
      } catch (_) {}
      return memoryCache;
    })
    .finally(() => {
      inflight = null;
    });
  return inflight;
};

/** Optional: call once on the page (e.g. in a useEffect) so items are ready before the modal opens. */
export const prefetchProducts = () => {
  if (refreshed) return;
  refreshed = true;
  loadProducts().catch(() => {
    refreshed = false;
  });
};

/* ---------- Styles ---------- */

const GOLD = "#d3a01d";
const LINE = "#e3e3e3";
const MUTED = "#8a8a8a";

const S = {
  overlay: {
    position: "fixed", inset: 0, zIndex: 1060, display: "flex",
    alignItems: "center", justifyContent: "center", padding: 12,
    background: "rgba(0,0,0,.45)", boxSizing: "border-box",
  },
  card: {
    width: "100%", maxWidth: 460, maxHeight: "80vh", display: "flex",
    flexDirection: "column", padding: 16, background: "#fff", borderRadius: 12,
    boxShadow: "0 10px 30px rgba(0,0,0,.18)", color: "#292929",
    fontFamily: "Arial, Helvetica, sans-serif", fontSize: 13, boxSizing: "border-box",
  },
  header: { display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 },
  title: { margin: 0, fontSize: 16, fontWeight: 700 },
  close: {
    width: 28, height: 28, border: 0, background: "transparent",
    color: MUTED, fontSize: 22, cursor: "pointer", lineHeight: 1,
  },
  input: {
    width: "100%", height: 36, padding: "0 10px", border: `1px solid ${LINE}`,
    borderRadius: 7, outline: "none", font: "inherit", fontSize: 13,
    boxSizing: "border-box", marginBottom: 8, flexShrink: 0,
  },
  chips: { display: "flex", flexWrap: "wrap", gap: 5, marginBottom: 8, flexShrink: 0 },
  chip: {
    height: 24, padding: "0 10px", border: `1px solid ${LINE}`, borderRadius: 999,
    background: "#fff", color: MUTED, font: "inherit", fontSize: 11,
    textTransform: "capitalize", cursor: "pointer",
  },
  chipOn: { borderColor: GOLD, background: GOLD, color: "#fff" },
  select: {
    height: 24, maxWidth: 160, padding: "0 6px", border: `1px solid ${LINE}`, borderRadius: 999,
    background: "#fff", color: MUTED, font: "inherit", fontSize: 11, cursor: "pointer", outline: "none",
  },
  list: { flex: 1, minHeight: 0, overflowY: "auto", margin: "0 -4px", padding: "0 4px" },
  row: {
    display: "flex", alignItems: "center", gap: 10, width: "100%", padding: "7px 8px",
    border: 0, borderRadius: 7, background: "#fff", textAlign: "left", cursor: "pointer",
    font: "inherit", color: "inherit",
  },
  thumb: {
    flex: "0 0 40px", width: 40, height: 40, borderRadius: 6, objectFit: "cover",
    background: "#f4f4f4", border: `1px solid ${LINE}`,
  },
  code: {
    flex: "0 0 110px", fontWeight: 700, fontSize: 12, overflow: "hidden",
    textOverflow: "ellipsis", whiteSpace: "nowrap",
  },
  rowText: { minWidth: 0, flex: 1 },
  rowName: { fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
  rowMeta: { marginTop: 1, color: MUTED, fontSize: 11, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
  price: { fontWeight: 700, fontSize: 12, whiteSpace: "nowrap" },
  note: { padding: "18px 8px", color: MUTED, textAlign: "center" },
  foot: { marginTop: 8, color: MUTED, fontSize: 11 },
  retry: {
    marginTop: 8, height: 30, padding: "0 12px", border: `1px solid ${LINE}`,
    borderRadius: 7, background: "#fff", cursor: "pointer", fontSize: 12, fontWeight: 600,
  },
};

// Only these show as chips; every other value from the DB goes into the "More…" dropdown.
const MAIN_BRANDS = ["LEDLUM", "ASTARA", "ARTIZAN", "OSRAM"];
const MAIN_CATEGORIES = ["indoor", "outdoor", "accessories", "drivers", "profiles", "fans", "smart controls"];

// Spellings in the DB that mean the same brand (lowercase -> lowercase main name).
const BRAND_ALIASES = { "led lum": "ledlum", "ledium": "ledlum" };

// Values that are not real brands/categories: hidden from the dropdown (products still searchable).
const JUNK = /^(|0|-|n|p|na|n\.?a\.?|n\/a|none|null)$/i;

// -> { main: [[value, label]], more: [[value, label]] }   (value = lowercase)
const buildFilters = (items, valueKey, labelKey, mainList) => {
  const seen = new Map(); // lowercase value (aliases merged) -> display label
  for (const it of items) {
    const k = it[valueKey];
    if (!k || JUNK.test(k.trim())) continue;
    if (!seen.has(k)) seen.set(k, it[labelKey]);
  }
  const mainKeys = mainList.map((m) => m.toLowerCase());
  const main = mainList
    .filter((m) => seen.has(m.toLowerCase()))
    .map((m) => [m.toLowerCase(), m]);
  const more = [...seen.entries()]
    .filter(([k]) => !mainKeys.includes(k))
    .sort((a, b) => a[1].localeCompare(b[1]));
  return { main, more };
};

const hoverOn = (e) => (e.currentTarget.style.background = "#fbf5e9");
const hoverOff = (e) => (e.currentTarget.style.background = "#fff");

const formatPrice = (v) => (v ? `₹${Number(v).toLocaleString("en-IN")}` : "");

/* ---------- Row (memoized) ---------- */

const Row = memo(({ item, onPick }) => (
  <button
    type="button"
    style={S.row}
    onClick={() => onPick(item)}
    onMouseOver={hoverOn}
    onMouseOut={hoverOff}
    title={item.itemname}
  >
    {item.image ? (
      <img src={item.image} alt="" loading="lazy" decoding="async" style={S.thumb}
        onError={(e) => (e.currentTarget.style.visibility = "hidden")} />
    ) : (
      <div style={S.thumb} aria-hidden="true" />
    )}
    <div style={S.code}>{item.itemcode}</div>
    <div style={S.rowText}>
      <div style={S.rowName}>{item.title}</div>
      <div style={S.rowMeta}>{item.itemname.slice(item.title.length + 3) || item.category}</div>
    </div>
    <div style={S.price}>
      {formatPrice(item.price)}
      {item.price && item.unit && item.unit !== "Piece" ? ` / ${item.unit}` : ""}
    </div>
  </button>
));
Row.displayName = "Row";

/* ---------- Filter row: "All" + main chips + "More…" dropdown ---------- */

const FilterRow = ({ label, allLabel, filters, value, onChange, moreLabel, upper }) => {
  const { main, more } = filters;
  if (!main.length && !more.length) return null;
  const chipStyle = upper ? { ...S.chip, textTransform: "none" } : S.chip;
  const inMore = more.some(([v]) => v === value);

  const chip = (v, text) => (
    <button
      key={v || "all"}
      type="button"
      style={value === v ? { ...chipStyle, ...S.chipOn } : chipStyle}
      aria-pressed={value === v}
      onClick={() => onChange(v)}
    >
      {text}
    </button>
  );

  return (
    <div style={S.chips} role="group" aria-label={label}>
      {chip("", allLabel)}
      {main.map(([v, text]) => chip(v, text))}
      {more.length > 0 && (
        <select
          aria-label={moreLabel}
          value={inMore ? value : ""}
          onChange={(e) => onChange(e.target.value)}
          style={inMore ? { ...S.select, ...S.chipOn } : S.select}
        >
          <option value="">{moreLabel}</option>
          {more.map(([v, text]) => (
            <option key={v} value={v}>{text}</option>
          ))}
        </select>
      )}
    </div>
  );
};

/* ---------- Main component ---------- */

const FindProductVoucher = ({ showModal, setShowModal, handleProductSelect }) => {
  const [items, setItems] = useState(memoryCache || []);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [brand, setBrand] = useState("");
  const deferredQuery = useDeferredValue(query);
  const inputRef = useRef(null);

  const load = useCallback(() => {
    let alive = true;
    setError(null);

    if (!memoryCache) {
      try {
        const saved = sessionStorage.getItem(CACHE_KEY);
        if (saved) memoryCache = JSON.parse(saved).map(slim);
      } catch (_) {}
    }

    if (memoryCache) {
      // Show cached items now; refresh from the API once per page load (prices can change).
      setItems(memoryCache);
      setLoading(false);
      if (!refreshed) {
        refreshed = true;
        (inflight || loadProducts())
          .then((data) => alive && setItems(data))
          .catch(() => { refreshed = false; });
      }
      return () => { alive = false; };
    }

    setLoading(true);
    refreshed = true;
    (inflight || loadProducts())
      .then((data) => alive && setItems(data))
      .catch((err) => {
        refreshed = false;
        if (alive) setError(err.message);
      })
      .finally(() => alive && setLoading(false));

    return () => {
      alive = false;
    };
  }, []);

  // Load only when the modal opens
  useEffect(() => {
    if (!showModal) return;
    setQuery("");
    const cleanup = load();
    const t = setTimeout(() => inputRef.current?.focus(), 50);
    return () => {
      cleanup();
      clearTimeout(t);
    };
  }, [showModal, load]);

  const brands = useMemo(() => buildFilters(items, "_b", "brand", MAIN_BRANDS), [items]);
  const categories = useMemo(() => buildFilters(items, "_k", "category", MAIN_CATEGORIES), [items]);

  // Filter: brand chip + category chip + every typed word must appear in code / name / brand.
  // Codes also match without "-" or spaces: "arl2703", "llf312" work.
  const { results, total } = useMemo(() => {
    const words = deferredQuery.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const matches = items.filter((it) => {
      if (brand && it._b !== brand) return false;
      if (category && it._k !== category) return false;
      return words.every((w) => {
        if (it._s.includes(w)) return true;
        const c = w.replace(/[^a-z0-9]/g, "");
        return c.length > 1 && it._c.includes(c);
      });
    });
    return { results: matches.slice(0, MAX_RESULTS), total: matches.length };
  }, [items, deferredQuery, category, brand]);

  const close = useCallback(() => setShowModal(false), [setShowModal]);

  const pick = useCallback(
    (item) => {
      // everything from the API + image (full URL); internal search keys removed
      const { _s, _c, _b, _k, title, ...product } = item;
      handleProductSelect(product);
    },
    [handleProductSelect]
  );

  const onKeyDown = (e) => {
    if (e.key === "Escape") close();
    if (e.key === "Enter" && results[0]) pick(results[0]);
  };

  if (!showModal) return null;

  return (
    <div style={S.overlay} role="dialog" aria-modal="true" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div style={S.card} onKeyDown={onKeyDown}>
        <header style={S.header}>
          <h1 style={S.title}>Find product</h1>
          <button type="button" style={S.close} onClick={close} aria-label="Close">&times;</button>
        </header>

        <input
          ref={inputRef}
          type="search"
          style={S.input}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={(e) => (e.currentTarget.style.borderColor = GOLD)}
          onBlur={(e) => (e.currentTarget.style.borderColor = LINE)}
          placeholder="Search code or name… e.g. LLO-005, ARL-2703, LLA-214"
          aria-label="Search product"
        />

        <FilterRow
          label="Brand"
          allLabel="All brands"
          filters={brands}
          value={brand}
          onChange={setBrand}
          moreLabel="More brands…"
          upper
        />

        <FilterRow
          label="Category"
          allLabel="All"
          filters={categories}
          value={category}
          onChange={setCategory}
          moreLabel="More categories…"
        />

        <div style={S.list}>
          {loading && <div style={S.note}>Loading products…</div>}

          {error && (
            <div style={S.note}>
              {error}
              <div>
                <button type="button" style={S.retry} onClick={load}>Try again</button>
              </div>
            </div>
          )}

          {!loading && !error && results.length === 0 && (
            <div style={S.note}>{items.length ? "No matching products" : "No products available"}</div>
          )}

          {results.map((item) => (
            <Row key={item.id ?? item.itemcode + item.itemname} item={item} onPick={pick} />
          ))}
        </div>

        {!loading && total > MAX_RESULTS && (
          <div style={S.foot}>Showing {MAX_RESULTS} of {total.toLocaleString("en-IN")} — type more to narrow down</div>
        )}
      </div>
    </div>
  );
};

export default FindProductVoucher;