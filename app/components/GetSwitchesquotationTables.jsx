"use client";
import React, { useEffect, useMemo, useRef, useState, useDeferredValue } from "react";

/* Switch quotation items (Wipro Artisa, Nowa, Venia, L&K Englaze, OSUM, TIS + custom items) — "Find product" modal.
   Same props as the old wizard: onRowsChange(rows), onTotalChange(total).
   Data: /public/wipro-artisa.json, /public/wipro-nowa.json, /public/wipro-venia.json, /public/lk-englaze.json, /public/osum.json, /public/tis.json   */

const MAX_RESULTS = 60;

/* The plain "6A One Way" switch (first item of each Switches group) has its own discount.
   Variants with indicator, CMR, DND, two-way, bell push or flat are NOT included.          */
const isPlain6A1Way = (groupName, itemName) =>
  /switch/i.test(groupName) &&
  /\b6\s*a\b/i.test(itemName) &&
  /\b(one|1)[\s-]*way\b/i.test(itemName) &&
  !/\b(ind|indicator|cmr|dnd|flat|two|2[\s-]*way|bell)\b/i.test(itemName);

/* One entry per range. Default discount is still editable per line in the table.
   Rules are checked in order; the first match wins.
   match:    tested against the catalogue group name (alsoName: true -> also the product name)
   test:     a custom check (groupName, itemName) => true/false                               */
export const BRANDS = {
  artisa: {
    label: "Artisa",
    url: "/wipro-artisa.json?v=1",
    rules: [
      { match: /designer/i, discount: 40, alsoName: true },    // Designer Plates (Glass / Metal / Wood)
      { match: /plate/i, discount: 52 },                       // normal plates
      { test: isPlain6A1Way, discount: 61 },                   // 6A 1 Way switch
      { match: /switch/i, discount: 52 },                      // rest of the Switches (flat switches included)
    ],
    defaultDiscount: 52,                                       // everything else in Artisa
  },
  nowa: {
    label: "Nowa",
    url: "/wipro-nowa.json?v=1",
    rules: [
      { test: isPlain6A1Way, discount: 69 },                   // 6A 1 Way switch (AS110)
      { match: /switch/i, discount: 60 },                      // rest of the Switches
    ],
    defaultDiscount: 60,                                       // all accessories (plates, sockets, regulators, modules, etc.)
  },
  venia: {
    label: "Venia",
    url: "/wipro-venia.json?v=1",
    rules: [
      { test: isPlain6A1Way, discount: 78 },                   // 6A 1 Way switch (BS110)
      { match: /switch/i, discount: 60 },                      // rest of the Switches
    ],
    defaultDiscount: 60,                                       // all accessories
  },
  englaze: {
    label: "Englaze",
    maker: "L&K",                                              // brand shown in the table (others are Wipro)
    url: "/lk-englaze.json?v=1",
    rules: [
      // Switch 10AX 1-way, 1M soft feel (CB92601SW10 / SM10 / SB10) — not the Mega 2M one
      { test: (g, n) => /soft feel/i.test(g) && /^switch 10ax 1-way$/i.test(n.trim()), discount: 58.66 },
    ],
    defaultDiscount: 47,                                       // every other Englaze item
  },
  osum: {
    label: "OSUM",
    maker: "OSUM",                                             // brand shown in the table: just "OSUM"
    url: "/osum.json?v=2",
    hint: "Search code or name… e.g. 6A 1Way, USB, fliC-Pure 6M, ORBIt 2M",
    frameLabel: "base plate",                                  // Pure / fliC-Pure covers add their base plate
    rules: [
      // add OSUM discount rules here, e.g.
      // { match: /^Flick – Switches/, discount: 30 },        // fliC knobs
      // { match: /^Orbit – Switches/, discount: 40 },        // OSUMClick switches & sockets
      // { match: /Frames/, discount: 25 },                   // all frames + base plates
    ],
    defaultDiscount: 0,                                        // TODO: set the OSUM discount
  },
  tis: {
    label: "TIS",
    maker: "TIS",                                              // brand shown in the table: just "TIS"
    url: "/tis.json?v=1",
    hint: "Search name or code… e.g. 8 button, USB, 4M cover, sol-2m",
    wrapName: true,                                            // long names: show them in full in the list
    rules: [
      // add TIS discount rules here, e.g.
      // { match: /cover/i, discount: 20 },                   // cover frames
    ],
    defaultDiscount: 0,                                        // TODO: set the TIS discount
  },
};
export const makerOf = (b) => BRANDS[b]?.maker || "Wipro";
export const BRAND_KEYS = Object.keys(BRANDS);

export const discountFor = (brand, groupName, itemName = "") => {
  const cfg = BRANDS[brand];
  if (!cfg) return 0;
  const g = String(groupName || ""), n = String(itemName || "");
  const rule = cfg.rules.find((r) =>
    r.test ? r.test(g, n) : r.match.test(g) || (r.alsoName && r.match.test(n))
  );
  return rule ? rule.discount : cfg.defaultDiscount;
};

export const HEX = {
  White: "#F7F7F4", "Silver Grey": "#A9ABAE", "Galaxy Black": "#2B2B2F", "Champagne Gold": "#D6BD8A",
  "Back Grid": "#5A5A5A", "Aqua Green": "#7CC6B6", "Frozen Matt": "#DCE4E8", "Dapper Black": "#151515",
  "Abstract Silver": "#C3C5C8", "Retro Bronze": "#8A5A34", "Natural Teak": "#B57B45", "Cherry Mahogany": "#6B2A1E",
  "Matt Black": "#232323", Standard: "#6B6E72", "Dark Grey": "#4A4C50",
};

const cache = {};                       // one loaded catalogue per brand
export const loadCatalog = (brand) =>
  cache[brand] ||
  (cache[brand] = fetch(BRANDS[brand].url)
    .then((r) => {
      if (!r.ok) throw new Error(`Could not load ${BRANDS[brand].label} products`);
      return r.json();
    })
    .then((c) => {
      c.items.forEach((it) => {
        it._s = `${it.code} ${it.name} ${it.module} ${it.colors.map((v) => v.code).join(" ")}`.toLowerCase();
        it._c = it._s.replace(/[^a-z0-9 ]/g, "");
        const prices = it.colors.map((v) => v.mrp).filter((p) => p != null);
        it._from = prices.length ? Math.min(...prices) : null;
      });
      return c;
    })
    .catch((e) => { delete cache[brand]; throw e; }));   // allow a retry next time

const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const netOf = (l) => round2(l.mrp * (1 - Math.min(Math.max(Number(l.discount) || 0, 0), 100) / 100));
const amountOf = (l) => round2(netOf(l) * (Number(l.qty) || 0));
const inr = (n) => (Number(n) || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const rs = (n) => `₹${Number(n).toLocaleString("en-IN")}`;
let n = 0;
const uid = () => `r${n++}`;

/* ---------- styles (same look as FindProduct) ---------- */
const GOLD = "#d3a01d";
const LINE = "#e3e3e3";
const MUTED = "#8a8a8a";
const S = {
  overlay: { position: "fixed", inset: 0, zIndex: 1060, display: "flex", alignItems: "center", justifyContent: "center", padding: 12, background: "rgba(0,0,0,.45)", boxSizing: "border-box" },
  card: { width: "100%", maxWidth: 480, height: "80vh", display: "flex", flexDirection: "column", padding: 16, background: "#fff", borderRadius: 12, boxShadow: "0 10px 30px rgba(0,0,0,.18)", color: "#292929", fontFamily: "Arial, Helvetica, sans-serif", fontSize: 13, boxSizing: "border-box" },
  header: { display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10, gap: 8 },
  title: { margin: 0, fontSize: 16, fontWeight: 700 },
  close: { width: 28, height: 28, border: 0, background: "transparent", color: MUTED, fontSize: 22, cursor: "pointer", lineHeight: 1 },
  back: { height: 28, padding: "0 8px", border: 0, background: "transparent", color: MUTED, cursor: "pointer", fontSize: 13 },
  input: { width: "100%", height: 36, padding: "0 10px", border: `1px solid ${LINE}`, borderRadius: 7, outline: "none", font: "inherit", fontSize: 13, boxSizing: "border-box", marginBottom: 8, flexShrink: 0 },
  chips: { display: "flex", flexWrap: "wrap", gap: 5, marginBottom: 8, flexShrink: 0 },
  chip: { height: 24, padding: "0 10px", borderWidth: 1, borderStyle: "solid", borderColor: LINE, borderRadius: 999, background: "#fff", color: MUTED, font: "inherit", fontSize: 11, cursor: "pointer" },
  chipOn: { borderColor: GOLD, background: GOLD, color: "#fff" },
  list: { flex: 1, minHeight: 0, overflowY: "auto", margin: "0 -4px", padding: "0 4px" },
  row: { display: "flex", alignItems: "center", gap: 10, width: "100%", padding: "8px", border: 0, borderRadius: 7, background: "#fff", textAlign: "left", cursor: "pointer", font: "inherit", color: "inherit" },
  dots: { flex: "0 0 40px", display: "flex", flexWrap: "wrap", gap: 2, width: 40 },
  mini: { width: 9, height: 9, borderRadius: "50%", border: "1px solid rgba(0,0,0,.25)" },
  code: { flex: "0 0 92px", fontWeight: 700, fontSize: 12, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
  rowText: { minWidth: 0, flex: 1 },
  rowName: { fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
  rowMeta: { marginTop: 1, color: MUTED, fontSize: 11 },
  price: { fontWeight: 700, fontSize: 12, whiteSpace: "nowrap" },
  note: { padding: "18px 8px", color: MUTED, textAlign: "center" },
  foot: { marginTop: 8, display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: MUTED, flexShrink: 0 },
  link: { border: 0, background: "transparent", color: "#8a6a10", cursor: "pointer", font: "inherit", fontSize: 12, padding: 0, fontWeight: 700 },
  colorBtn: { display: "flex", alignItems: "center", gap: 10, width: "100%", padding: "10px 12px", borderWidth: 1, borderStyle: "solid", borderColor: LINE, borderRadius: 9, background: "#fff", cursor: "pointer", font: "inherit", marginBottom: 6, textAlign: "left" },
  colorOn: { borderColor: GOLD, background: "#fbf5e9", boxShadow: `0 0 0 1px ${GOLD}` },
  swatch: { width: 24, height: 24, borderRadius: "50%", border: "1px solid rgba(0,0,0,.25)", flex: "0 0 auto" },
  qtyRow: { display: "flex", alignItems: "center", gap: 8, marginTop: 10, flexShrink: 0 },
  step: { width: 36, height: 36, border: `1px solid ${LINE}`, borderRadius: 7, background: "#fff", fontSize: 18, cursor: "pointer" },
  qty: { width: 70, height: 36, textAlign: "center", border: `1px solid ${LINE}`, borderRadius: 7, font: "inherit", fontSize: 15 },
  addBtn: { flex: 1, height: 40, border: 0, borderRadius: 8, background: GOLD, color: "#fff", fontWeight: 700, fontSize: 14, cursor: "pointer" },
  brands: { display: "inline-flex", flexWrap: "wrap", padding: 3, gap: 3, borderRadius: 9, background: "#f3f1ea" },
  brand: { height: 28, padding: "0 9px", whiteSpace: "nowrap", border: 0, borderRadius: 7, background: "transparent", color: MUTED, font: "inherit", fontSize: 13, fontWeight: 700, cursor: "pointer" },
  brandOn: { background: "#fff", color: "#292929", boxShadow: "0 1px 3px rgba(0,0,0,.15)" },
  brandCustom: { color: "#8a6a10" },
  label: { display: "block", margin: "0 0 4px", fontSize: 11, fontWeight: 700, color: MUTED, letterSpacing: ".03em" },
  pick: { height: 30, padding: "0 12px", borderWidth: 1, borderStyle: "solid", borderColor: LINE, borderRadius: 999, background: "#fff", color: "#333", fontFamily: "inherit", fontSize: 12, fontWeight: 400, cursor: "pointer", whiteSpace: "nowrap" },
  pickOn: { borderColor: GOLD, background: "#fbf5e9", color: "#5c460a", fontWeight: 700 },
  recent: { display: "flex", alignItems: "center", gap: 6, height: 32, padding: "0 6px 0 12px", borderWidth: 1, borderStyle: "solid", borderColor: "#ecd9a6", borderRadius: 999, background: "#fffaf0", color: "#333", font: "inherit", fontSize: 12, cursor: "pointer", whiteSpace: "nowrap" },
  recentX: { width: 20, height: 20, border: 0, borderRadius: "50%", background: "rgba(0,0,0,.06)", color: MUTED, fontSize: 13, lineHeight: "20px", cursor: "pointer", padding: 0 },
  row2: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 },
  toast: { marginTop: 8, padding: "7px 10px", borderRadius: 7, background: "#eaf6ec", color: "#256b34", fontSize: 12, flexShrink: 0 },
};

const hoverOn = (e) => (e.currentTarget.style.background = "#fbf5e9");
const hoverOff = (e) => (e.currentTarget.style.background = "#fff");

/* ---------- Custom item pane (tape roll, cable ties, boxes…) ---------- */
const UNITS = ["Pcs", "Roll", "Pack", "Box", "Mtr", "Coil", "Set"];
const QUICK_PICKS = [
  { name: "Insulation Tape Roll", unit: "Roll" },
  { name: "Cable Tie", unit: "Pack" },
  { name: "Modular Box", unit: "Pcs" },
  { name: "Screws", unit: "Pack" },
  { name: "Wall Plug (Gitti)", unit: "Pack" },
  { name: "Wire", unit: "Coil" },
  { name: "PVC Conduit Pipe", unit: "Pcs" },
  { name: "Gang Box", unit: "Pcs" },
];
const RECENT_KEY = "sq-custom-recent";
const readRecent = () => { try { const v = JSON.parse(localStorage.getItem(RECENT_KEY)); return Array.isArray(v) ? v : []; } catch { return []; } };
const saveRecent = (list) => { try { localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, 12))); } catch {} };

function CustomPane({ prefill, onAdd, onAdded }) {
  const [name, setName] = useState(prefill || "");
  const [unit, setUnit] = useState("Pcs");
  const [price, setPrice] = useState("");
  const [qty, setQty] = useState(1);
  const [brandText, setBrandText] = useState("");
  const [recent, setRecent] = useState([]);
  const nameRef = useRef(null);
  const priceRef = useRef(null);

  useEffect(() => { setRecent(readRecent()); nameRef.current?.focus(); }, []);

  const q1 = Math.max(1, parseInt(qty, 10) || 1);
  const p1 = Number(price) || 0;
  const canAdd = name.trim() && p1 > 0;

  const fill = (x) => {
    setName(x.name); setUnit(x.unit || "Pcs");
    if (x.mrp != null) setPrice(String(x.mrp));
    setBrandText(x.brand || "");
    setTimeout(() => (x.mrp != null ? priceRef.current?.select() : priceRef.current?.focus()), 0);
  };
  const removeRecent = (i) => { const next = recent.filter((_, k) => k !== i); setRecent(next); saveRecent(next); };

  const add = () => {
    if (!canAdd) return;
    const item = { name: name.trim(), unit, mrp: p1, brand: brandText.trim() };
    onAdd({ custom: true, ...item, qty: q1 });
    const next = [item, ...recent.filter((r) => !(r.name.toLowerCase() === item.name.toLowerCase() && r.unit === item.unit))];
    setRecent(next); saveRecent(next);
    onAdded(`Added ${item.name} × ${q1} ${unit}`);
    setName(""); setPrice(""); setQty(1); setBrandText("");
    setTimeout(() => nameRef.current?.focus(), 0);
  };
  const onKey = (e) => { if (e.key === "Enter" && e.target.tagName !== "BUTTON") { e.preventDefault(); add(); } };

  return (
    <div style={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }} onKeyDown={onKey}>
      <div style={{ flex: 1, minHeight: 0, overflowY: "auto", margin: "0 -4px", padding: "0 4px" }}>
        <div style={{ marginBottom: 12, color: MUTED, fontSize: 12 }}>
          Add extras that are not in the price lists, like tape rolls, cable ties or boxes.
        </div>

        {recent.length > 0 && (
          <div style={{ marginBottom: 12 }}>
            <span style={S.label}>RECENTLY USED · tap to fill</span>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {recent.map((r, i) => (
                <span key={r.name + r.unit} style={S.recent} onClick={() => fill(r)} role="button" tabIndex={0}
                  onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); fill(r); } }}>
                  {r.name} · <b>{rs(r.mrp)}</b>/{r.unit.toLowerCase()}
                  <button type="button" style={S.recentX} aria-label={`Remove ${r.name}`} onClick={(e) => { e.stopPropagation(); removeRecent(i); }}>×</button>
                </span>
              ))}
            </div>
          </div>
        )}

        <span style={S.label}>QUICK PICKS</span>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 14 }}>
          {QUICK_PICKS.map((x) => (
            <button key={x.name} type="button" style={name === x.name ? { ...S.pick, ...S.pickOn } : S.pick} onClick={() => fill(x)}>{x.name}</button>
          ))}
        </div>

        <label style={S.label} htmlFor="sq-cname">ITEM NAME</label>
        <input id="sq-cname" ref={nameRef} style={S.input} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Cable Tie 8 inch (100 pcs)" />

        <span style={S.label}>UNIT</span>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 10 }}>
          {UNITS.map((u) => (
            <button key={u} type="button" style={unit === u ? { ...S.pick, ...S.pickOn } : S.pick} onClick={() => setUnit(u)}>{u}</button>
          ))}
        </div>

        <div style={S.row2}>
          <div>
            <label style={S.label} htmlFor="sq-cprice">PRICE (₹ per {unit.toLowerCase()})</label>
            <input id="sq-cprice" ref={priceRef} type="number" min="0" style={S.input} value={price} onChange={(e) => setPrice(e.target.value)} placeholder="0" />
          </div>
          <div>
            <label style={S.label} htmlFor="sq-cbrand">BRAND (optional)</label>
            <input id="sq-cbrand" style={S.input} value={brandText} onChange={(e) => setBrandText(e.target.value)} placeholder="e.g. Anchor" />
          </div>
        </div>
      </div>

      <div style={S.qtyRow}>
        <button type="button" style={S.step} onClick={() => setQty(Math.max(1, q1 - 1))} aria-label="Less">−</button>
        <input type="number" min="1" style={S.qty} value={qty} onChange={(e) => setQty(e.target.value)} aria-label="Quantity" />
        <button type="button" style={S.step} onClick={() => setQty(q1 + 1)} aria-label="More">+</button>
        <button type="button" style={{ ...S.addBtn, opacity: canAdd ? 1 : 0.5 }} disabled={!canAdd} onClick={add}>
          Add{canAdd ? ` · ${rs(round2(p1 * q1))}` : ""}
        </button>
      </div>
    </div>
  );
}

/* ---------- Find product modal ---------- */
export function FindSwitchModal({ catalogs, errors, brand, setBrand, onAdd, onClose }) {
  const isCustom = brand === "custom";
  const catalog = catalogs[brand] || { items: [], groups: [], colors: {} };
  const loading = !catalogs[brand] && !errors[brand];
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState("");
  const [series, setSeries] = useState("");   // OSUM: "flick" / "orbit"
  const [item, setItem] = useState(null);     // product being added
  const [color, setColor] = useState(null);
  const [qty, setQty] = useState(1);
  const [prefill, setPrefill] = useState("");     // name carried into the Custom tab
  const [added, setAdded] = useState("");
  const q = useDeferredValue(query);
  const searchRef = useRef(null);
  const qtyRef = useRef(null);

  useEffect(() => { searchRef.current?.focus(); }, []);

  // switching brand: back to the full list of that brand
  const pickBrand = (b) => {
    if (b === brand) return;
    setBrand(b); setGroup(""); setSeries(""); setItem(null);
    if (b !== "custom") setTimeout(() => searchRef.current?.focus(), 0);
  };

  // catalogues with a "series" level (OSUM: Flick / Orbit) show tabs, then only that series' groups
  const seriesList = catalog.series || [];
  const activeSeries = series || seriesList[0]?.id || "";
  const seriesOf = (gid) => catalog.groups.find((g) => g.id === gid)?.series;
  const groupsShown = seriesList.length ? catalog.groups.filter((g) => g.series === activeSeries) : catalog.groups;
  const pickSeries = (id) => { setSeries(id); setGroup(""); setTimeout(() => searchRef.current?.focus(), 0); };

  const results = useMemo(() => {
    const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return catalog.items.filter((it) => {
      if (seriesList.length && seriesOf(it.group) !== activeSeries) return false;
      if (group && it.group !== group) return false;
      return words.every((w) => it._s.includes(w) || it._c.includes(w.replace(/[^a-z0-9]/g, "")));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [catalog, q, group, activeSeries]);

  const groupName = (id) => catalog.groups.find((g) => g.id === id)?.name || id;
  const itemDisc = item && !isCustom ? discountFor(brand, groupName(item.group), item.name) : 0;

  const open = (it) => {
    setItem(it);
    setColor(it.colors.find((v) => v.mrp != null) || null);
    setQty(1);
    setTimeout(() => qtyRef.current?.select(), 0);
  };
  const openCustom = () => { setPrefill(query.trim()); pickBrand("custom"); };
  const backToList = () => {
    setItem(null);
    setTimeout(() => searchRef.current?.focus(), 0);
  };

  const q1 = Math.max(1, parseInt(qty, 10) || 1);
  const canAdd = !!color;

  const add = () => {
    if (!canAdd) return;
    onAdd({ brand, item, color, qty: q1 });
    setAdded(`Added ${BRANDS[brand].label} ${color.code || item.code || item.name} · ${color.color} × ${q1}${item.frameCode ? ` (+ ${BRANDS[brand].frameLabel || "grid frame"})` : ""}`);
    backToList();
  };

  const onKeyDown = (e) => {
    if (e.key === "Escape") (item ? backToList() : onClose());
    if (isCustom) return;                          // the Custom tab handles its own Enter key
    if (e.key === "Enter") {
      if (item) add();
      else if (results[0]) open(results[0]);
    }
  };

  return (
    <div style={S.overlay} role="dialog" aria-modal="true" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div style={S.card} onKeyDown={onKeyDown}>
        <header style={{ ...S.header, flexWrap: "wrap" }}>
          {item ? <button type="button" style={S.back} onClick={backToList}>← Back</button> : <h1 style={S.title}>Find product</h1>}
          {!item && (
            <div style={{ ...S.brands, order: 1 }} role="tablist" aria-label="Brand">
              {BRAND_KEYS.map((b) => (
                <button key={b} type="button" role="tab" aria-selected={brand === b}
                  style={brand === b ? { ...S.brand, ...S.brandOn } : S.brand} onClick={() => pickBrand(b)}>
                  {BRANDS[b].label}
                </button>
              ))}
              <button type="button" role="tab" aria-selected={isCustom}
                style={isCustom ? { ...S.brand, ...S.brandOn, ...S.brandCustom } : { ...S.brand, ...S.brandCustom }} onClick={() => pickBrand("custom")}>
                + Custom
              </button>
            </div>
          )}
          {item && <b style={{ fontSize: 12, color: MUTED }}>{makerOf(brand) === BRANDS[brand]?.label ? makerOf(brand) : `${makerOf(brand)} ${BRANDS[brand]?.label}`}</b>}
          <button type="button" style={S.close} onClick={onClose} aria-label="Close">&times;</button>
        </header>

        {/* ---------- custom tab ---------- */}
        {isCustom && (
          <>
            <CustomPane prefill={prefill} onAdd={onAdd} onAdded={setAdded} />
            {added && <div style={S.toast}>✓ {added}</div>}
          </>
        )}

        {/* ---------- step 1: search list ---------- */}
        {!item && !isCustom && (
          <>
            {seriesList.length > 0 && (
              <div style={{ ...S.brands, alignSelf: "flex-start", marginBottom: 8, flexShrink: 0 }} role="tablist" aria-label="Series">
                {seriesList.map((sr) => (
                  <button key={sr.id} type="button" role="tab" aria-selected={activeSeries === sr.id}
                    style={activeSeries === sr.id ? { ...S.brand, ...S.brandOn } : S.brand} onClick={() => pickSeries(sr.id)}>
                    {sr.name}
                  </button>
                ))}
              </div>
            )}
            <input ref={searchRef} type="search" style={S.input} value={query} onChange={(e) => setQuery(e.target.value)}
              onFocus={(e) => (e.currentTarget.style.borderColor = GOLD)} onBlur={(e) => (e.currentTarget.style.borderColor = LINE)}
              placeholder={BRANDS[brand]?.hint || (brand === "nowa" ? "Search code or name… e.g. AS110, 16A switch, 4M plate" : brand === "englaze" ? "Search code or name… e.g. CB92601, 16AX switch, 4M glass plate" : "Search code or name… e.g. R0110, 16A switch, 4M plate")}
              aria-label="Search product" />

            <div style={S.chips}>
              {[{ id: "", name: "All" }, ...groupsShown].map((g) => (
                <button key={g.id || "all"} type="button" style={group === g.id ? { ...S.chip, ...S.chipOn } : S.chip} onClick={() => setGroup(g.id)}>
                  {g.label || g.name.replace(" (Glass / Metal / Wood)", "")}
                </button>
              ))}
            </div>

            <div style={S.list}>
              {loading && <div style={S.note}>Loading {BRANDS[brand].label} products…</div>}
              {errors[brand] && <div style={{ ...S.note, color: "#c0392b" }}>{errors[brand]}</div>}
              {!loading && !errors[brand] && results.length === 0 && <div style={S.note}>No matching products</div>}
              {results.slice(0, MAX_RESULTS).map((it) => (
                <button key={it.id} type="button" style={S.row} onClick={() => open(it)} onMouseOver={hoverOn} onMouseOut={hoverOff} title={it.name}>
                  <div style={S.dots} aria-hidden="true">
                    {it.colors.slice(0, 8).map((v) => <span key={v.color} style={{ ...S.mini, background: catalog.colors?.[v.color] || HEX[v.color] }} />)}
                  </div>
                  <div style={S.code}>{it.code || it.tag || (brand === "artisa" ? "Designer" : "—")}</div>
                  <div style={S.rowText}>
                    <div style={BRANDS[brand].wrapName ? { ...S.rowName, whiteSpace: "normal" } : S.rowName}>{it.name}</div>
                    <div style={S.rowMeta}>{[it.module, groupName(it.group)].filter(Boolean).join(" · ")}</div>
                  </div>
                  <div style={S.price}>{it._from != null ? (it.colors.length > 1 ? `from ${rs(it._from)}` : rs(it._from)) : "On request"}</div>
                </button>
              ))}
            </div>

            {added && <div style={S.toast}>✓ {added}</div>}
            <div style={S.foot}>
              <span style={{ flex: 1 }}>{results.length > MAX_RESULTS ? `Showing ${MAX_RESULTS} of ${results.length} — type more` : `${results.length} products`}</span>
              <button type="button" style={S.link} onClick={openCustom}>+ Item not in list</button>
            </div>
          </>
        )}

        {/* ---------- step 2: colour + qty ---------- */}
        {item && !isCustom && (
          <>
            <div style={{ marginBottom: 10, flexShrink: 0 }}>
              <div style={{ fontWeight: 700, fontSize: 15 }}>{item.name}</div>
              <div style={{ color: MUTED, fontSize: 12 }}>{[item.code, item.module, groupName(item.group)].filter(Boolean).join(" · ")}</div>
            </div>
            <div style={{ fontSize: 11, fontWeight: 700, color: MUTED, marginBottom: 6 }}>CHOOSE COLOUR</div>
            <div style={S.list}>
              {item.colors.map((v) => (
                <button key={v.color} type="button" disabled={v.mrp == null}
                  style={color?.color === v.color ? { ...S.colorBtn, ...S.colorOn } : { ...S.colorBtn, opacity: v.mrp == null ? 0.45 : 1 }}
                  onClick={() => { setColor(v); qtyRef.current?.focus(); }}>
                  <span style={{ ...S.swatch, background: catalog.colors?.[v.color] || HEX[v.color] }} />
                  <span style={{ flex: 1 }}>
                    <b>{v.color}</b>
                    {v.material && <span style={{ color: MUTED }}> · {v.material}</span>}
                    <div style={{ color: MUTED, fontSize: 11 }}>{v.code}</div>
                  </span>
                  <b>{v.mrp != null ? rs(v.mrp) : "On request"}</b>
                </button>
              ))}
            </div>
            {item.frameCode && (() => {
              const fr = catalog.items.find((x) => x.code === item.frameCode);
              const fd = fr ? discountFor(brand, groupName(fr.group), fr.name) : 0;
              const fp = fr?.colors[0]?.mrp;
              return (
                <div style={{ fontSize: 11, color: MUTED, marginTop: 6 }}>
                  + {fr?.name || "Base frame"} ({item.frameCode}){fp != null ? ` · ${rs(fp)} − ${fd}% = ${rs(round2(fp * (1 - fd / 100)))} each` : ""} is added with it.
                </div>
              );
            })()}
            {color && (
              <div style={{ fontSize: 12, color: MUTED, marginTop: 6, flexShrink: 0 }}>
                MRP {rs(color.mrp)} · <b style={{ color: "#256b34" }}>{itemDisc}% off</b> → {rs(round2(color.mrp * (1 - itemDisc / 100)))} each
              </div>
            )}
            <div style={S.qtyRow}>
              <button type="button" style={S.step} onClick={() => setQty(Math.max(1, q1 - 1))}>−</button>
              <input ref={qtyRef} type="number" min="1" style={S.qty} value={qty} onChange={(e) => setQty(e.target.value)} aria-label="Quantity" />
              <button type="button" style={S.step} onClick={() => setQty(q1 + 1)}>+</button>
              <button type="button" style={{ ...S.addBtn, opacity: canAdd ? 1 : 0.5 }} disabled={!canAdd} onClick={add}>
                Add {color ? `· ${rs(round2(color.mrp * (1 - itemDisc / 100) * q1))}` : ""}
              </button>
            </div>
          </>
        )}

      </div>
    </div>
  );
}

/* ---------- shared with the Edit Switch Quotation page ---------- */

/** Loads every brand's catalogue once (cached, so calling it in several places is free). */
export function useSwitchCatalogs() {
  const [catalogs, setCatalogs] = useState({});
  const [errors, setErrors] = useState({});
  useEffect(() => {
    let alive = true;
    BRAND_KEYS.forEach((b) =>
      loadCatalog(b)
        .then((c) => alive && setCatalogs((p) => ({ ...p, [b]: c })))
        .catch((e) => alive && setErrors((p) => ({ ...p, [b]: e.message })))
    );
    return () => { alive = false; };
  }, []);
  return {
    catalogs,
    errors,
    anyLoaded: Object.keys(catalogs).length > 0,
    allFailed: BRAND_KEYS.every((b) => errors[b]),
  };
}

/** What FindSwitchModal's onAdd gives -> { main, frame } plain lines (frame only for designer plates). */
export function pickToLines(catalogs, { custom, name, mrp, unit, brand: b, item, color, qty }) {
  if (custom) {
    return {
      main: { code: "-", name, module: "", color: "-", category: "Custom", brand: b || "-", model: "",
        unit: unit || "Pcs", mrp: Number(mrp) || 0, discount: 0, qty },
      frame: null,
    };
  }
  const catalog = catalogs[b];
  const groupOf = (it) => catalog.groups.find((g) => g.id === it.group)?.name || it.group;
  const group = groupOf(item);
  const model = BRANDS[b].label;
  const maker = makerOf(b);
  const main = {
    code: color.code || item.code || "-", name: item.name, module: item.module || "", color: color.color,
    category: group, brand: maker, model, unit: "Pcs", mrp: color.mrp, discount: discountFor(b, group, item.name), qty,
  };
  let frame = null;
  if (item.frameCode) {
    const fr = catalog.items.find((x) => x.code === item.frameCode);
    const fg = fr ? groupOf(fr) : group;
    frame = {
      code: item.frameCode, name: fr?.name || "Grid frame", module: fr?.module || item.module || "",
      color: fr?.colors[0]?.color || "Back Grid", category: fg, brand: maker, model, unit: "Pcs",
      mrp: fr?.colors[0]?.mrp || 0, discount: discountFor(b, fg, fr?.name || ""), qty, isFrame: true,
    };
  }
  return { main, frame };
}

/* ---------- items table (what the Quotation page saves) ---------- */
const CSS = `
.sq-dot { width:12px; height:12px; border-radius:50%; border:1px solid rgba(0,0,0,.25); display:inline-block; vertical-align:-1px; margin-right:5px; }
.sq-cell { width:64px; height:30px; padding:0 6px; text-align:right; border:1px solid #ddd; border-radius:6px; box-sizing:border-box; }
.sq-x { border:0; background:transparent; color:#aaa; font-size:15px; cursor:pointer; }
.sq-x:hover { color:#c0392b; }
.sq-print { display:none; }

/* toolbar above the table */
.sq-bar { display:flex; flex-wrap:wrap; align-items:center; gap:8px; margin-bottom:10px; font-family:Arial, Helvetica, sans-serif; font-size:13px; }
.sq-bar .sq-sp { flex:1; }
.sq-btn { display:inline-flex; align-items:center; gap:6px; height:34px; padding:0 12px; border:1px solid #d9d9d9; border-radius:8px; background:#fff; color:#333; font:inherit; font-weight:600; cursor:pointer; white-space:nowrap; }
.sq-btn:hover { border-color:#d3a01d; }
.sq-btn b { min-width:18px; height:18px; padding:0 5px; border-radius:999px; background:#d3a01d; color:#fff; font-size:11px; line-height:18px; text-align:center; }
.sq-drop { position:relative; }
.sq-menu { position:absolute; right:0; top:calc(100% + 6px); z-index:50; width:220px; padding:8px; border:1px solid #e3e3e3; border-radius:10px; background:#fff; box-shadow:0 10px 28px rgba(0,0,0,.16); }
.sq-menu label { display:flex; align-items:center; gap:8px; margin:0; padding:7px 8px; border-radius:6px; font-size:13px; cursor:pointer; }
.sq-menu label:hover { background:#fbf5e9; }
.sq-menu label.lock { color:#aaa; cursor:default; }
.sq-menu label.lock:hover { background:none; }
.sq-menu input { margin:0; accent-color:#d3a01d; }
.sq-menu .sq-mfoot { display:flex; justify-content:space-between; margin-top:6px; padding:8px 8px 2px; border-top:1px solid #eee; }
.sq-menu .sq-mfoot button { border:0; background:none; padding:0; color:#8a6a10; font:inherit; font-size:12px; font-weight:700; cursor:pointer; }

/* item name gets room to read on one or two lines */
.sq-table td.sq-name { min-width:170px; }
.sq-table td { white-space:normal; }

/* tablets: tighter cells and edit boxes so the whole table fits */
@media screen and (max-width:1024px) {
  .sq-table.table td, .sq-table.table th { padding:6px 6px !important; font-size:12.5px !important; }
  .sq-table .sq-cell { width:50px; height:28px; padding:0 4px; }
  .sq-table td.sq-name { min-width:150px; }
  .sq-bar { gap:6px; }
}


@media print {
  .sq-table td.sq-name { min-width:0; }
  .sq-cell, .sq-x, .sq-findbtn, .sq-bar, .sq-table .no-print { display:none !important; }
  .sq-print { display:inline !important; }
}
`;

/* columns that can be hidden (lock: always shown) */
const COLS = [
  { k: "sr", label: "Sr", lock: true },
  { k: "code", label: "Item Code" },
  { k: "name", label: "Item Name", lock: true },
  { k: "color", label: "Color" },
  { k: "brand", label: "Brand" },
  { k: "unit", label: "Unit" },
  { k: "mrp", label: "MRP", end: true },
  { k: "qty", label: "Qty", lock: true },
  { k: "disc", label: "Disc %" },
  { k: "net", label: "Net Price", end: true },
  { k: "amount", label: "Total Amount", end: true, lock: true },
];

// remembered on this computer
const readPref = (k, fallback) => {
  try { const v = JSON.parse(localStorage.getItem(k)); return v ?? fallback; } catch { return fallback; }
};
const writePref = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

const brandLabel = (l) => (l.model && l.model !== l.brand ? `${l.brand} (${l.model})` : l.brand);   // "Wipro (Nowa)", "OSUM"

export default function GetSwitchesquotationTables({ onTotalChange, onRowsChange }) {
  const [catalogs, setCatalogs] = useState({});      // { artisa: {...}, nowa: {...} }
  const [errors, setErrors] = useState({});
  const [brand, setBrand] = useState(BRAND_KEYS[0]); // brand shown in the Find product popup
  const [show, setShow] = useState(false);
  const [lines, setLines] = useState([]);

  /* table + print preferences */
  const [hidden, setHidden] = useState([]);              // keys of hidden columns
  const [colMenu, setColMenu] = useState(false);
  const colMenuRef = useRef(null);
  useEffect(() => {                                       // load saved choices (browser only)
    setHidden(readPref("sq-hidden-cols", []));
  }, []);
  useEffect(() => { writePref("sq-hidden-cols", hidden); }, [hidden]);
  useEffect(() => {                                       // close the Columns menu on outside click / Esc
    if (!colMenu) return;
    const off = (e) => { if (colMenuRef.current && !colMenuRef.current.contains(e.target)) setColMenu(false); };
    const esc = (e) => { if (e.key === "Escape") setColMenu(false); };
    document.addEventListener("mousedown", off);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", off); document.removeEventListener("keydown", esc); };
  }, [colMenu]);
  const showCol = (k) => !hidden.includes(k);
  const toggleCol = (k) => setHidden((h) => (h.includes(k) ? h.filter((x) => x !== k) : [...h, k]));
  const visibleCols = COLS.filter((c) => showCol(c.k));

  // load every brand's catalogue once
  useEffect(() => {
    BRAND_KEYS.forEach((b) =>
      loadCatalog(b)
        .then((c) => setCatalogs((p) => ({ ...p, [b]: c })))
        .catch((e) => setErrors((p) => ({ ...p, [b]: e.message })))
    );
  }, []);
  const anyLoaded = Object.keys(catalogs).length > 0;
  const allFailed = BRAND_KEYS.every((b) => errors[b]);

  const onAdd = ({ custom, name, mrp, unit, brand: b, item, color, qty }) => {
    if (custom) {
      const brandText = b || "-";
      setLines((p) => {
        const i = p.findIndex((l) => l.category === "Custom" && l.name.toLowerCase() === name.toLowerCase() && l.unit === unit && l.mrp === mrp && l.brand === brandText);
        if (i >= 0) { const next = [...p]; next[i] = { ...next[i], qty: Number(next[i].qty) + qty }; return next; }
        return [...p, { key: uid(), itemId: null, code: "-", name, color: "-", category: "Custom", brand: brandText, model: "", unit, mrp, qty, discount: 0 }];
      });
      return;
    }
    const catalog = catalogs[b];
    const model = BRANDS[b].label;
    const lineId = `${b}:${item.id}`;   // brand prefix keeps Artisa and Nowa lines apart
    const group = catalog.groups.find((g) => g.id === item.group)?.name || item.group;
    const row = (c, code, price, isFrame, cat = group, discName = item.name) => ({ key: uid(), itemId: lineId, isFrame, code: code || "-", name: item.name, module: item.module, color: c, category: cat, brand: makerOf(b), model, mrp: price, qty, discount: discountFor(b, cat, discName) });
    setLines((prev) => {
      const next = [...prev];
      if (item.frameCode) {
        // one grid-frame row per frame code: a 2M glass + a 2M wood plate -> one 2M frame row, qty 2
        const fi = next.findIndex((l) => l.isFrame && l.code === item.frameCode && l.model === model);
        const frame = catalog.items.find((x) => x.code === item.frameCode);
        if (fi >= 0) next[fi] = { ...next[fi], qty: Number(next[fi].qty) + qty };
        else {
          // the frame gets the discount of its own catalogue group (not the plate it came with)
          const frameGroup = frame ? catalog.groups.find((g) => g.id === frame.group)?.name || frame.group : group;
          const fr = row(frame?.colors[0]?.color || "Back Grid", item.frameCode, frame?.colors[0]?.mrp || 0, true, frameGroup, frame?.name || "");
          if (frame) { fr.name = frame.name; fr.module = frame.module; }   // e.g. "2 Module Back Grid Frame"
          fr.itemId = `${b}:frame:${item.frameCode}`;
          next.push(fr);
        }
      }
      const ei = next.findIndex((l) => l.itemId === lineId && !l.isFrame && l.color === color.color);
      if (ei >= 0) next[ei] = { ...next[ei], qty: Number(next[ei].qty) + qty };
      else {
        let last = -1;
        next.forEach((l, i) => { if (l.itemId === lineId) last = i; });
        const r = row(color.color, color.code, color.mrp, false);
        last >= 0 ? next.splice(last + 1, 0, r) : next.push(r);
      }
      return next;
    });
  };

  const set = (key, patch) => setLines((p) => p.map((l) => (l.key === key ? { ...l, ...patch } : l)));

  /* send rows to the Quotation page (same shape as before) */
  const cb = useRef({});
  cb.current = { onRowsChange, onTotalChange };
  useEffect(() => {
    const rows = lines.filter((l) => Number(l.qty) > 0).map((l) => ({
      itemCode: l.code, itemName: l.name, customerDescription: l.module ? `${l.name} (${l.module})` : l.name,
      brand: brandLabel(l), model: l.model || "-", color: l.color, category: l.category, image: null,
      qty: Number(l.qty), mrp: l.mrp, netPrice: netOf(l), discount: Number(l.discount) || 0, amount: amountOf(l),
      unit: (l.unit || "pcs").toLowerCase(), comments: "N/A",
    }));
    cb.current.onRowsChange?.(rows);
    cb.current.onTotalChange?.(rows.reduce((s, r) => s + r.amount, 0));
  }, [lines]);

  const total = lines.reduce((s, l) => s + amountOf(l), 0);
  const hex = (c) => BRAND_KEYS.map((b) => catalogs[b]?.colors?.[c]).find(Boolean) || HEX[c];

  const cell = {
    sr: (l, i) => <td key="sr">{i + 1}</td>,
    code: (l) => <td key="code">{l.code}</td>,
    name: (l) => <td key="name" className="sq-name">{l.name}</td>,
    color: (l) => <td key="color" style={{ whiteSpace: "nowrap" }}>{l.color !== "-" && <span className="sq-dot" style={{ background: hex(l.color) }} />}{l.color}</td>,
    brand: (l) => <td key="brand" style={{ whiteSpace: "nowrap" }}>{brandLabel(l)}</td>,
    unit: (l) => <td key="unit">{l.unit || "Pcs"}</td>,
    mrp: (l) => <td key="mrp" className="text-end">{inr(l.mrp)}</td>,
    qty: (l) => (
      <td key="qty">
        <input className="sq-cell" type="number" min="1" value={l.qty} onChange={(e) => set(l.key, { qty: e.target.value })} />
        <span className="sq-print">{l.qty}</span>
      </td>
    ),
    disc: (l) => (
      <td key="disc">
        <input className="sq-cell" type="number" min="0" max="100" value={l.discount} onChange={(e) => set(l.key, { discount: e.target.value })} />
        <span className="sq-print">{Number(l.discount) || 0}%</span>
      </td>
    ),
    net: (l) => <td key="net" className="text-end">{inr(netOf(l))}</td>,
    amount: (l) => <td key="amount" className="text-end"><b>{inr(amountOf(l))}</b></td>,
  };

  return (
    <div>
      <style>{CSS}</style>

      <div className="sq-bar no-print">
        <button type="button" className="btn btn-warning sq-findbtn" style={{ fontWeight: 700, margin: 0 }} disabled={!anyLoaded} onClick={() => setShow(true)}>
          <i className="fa-solid fa-magnifying-glass" /> &nbsp;Find product
        </button>
        {!anyLoaded && <span style={{ color: allFailed ? "red" : "#999" }}>{allFailed ? "Could not load products" : "Loading products…"}</span>}
        <span className="sq-sp" />

        <div className="sq-drop" ref={colMenuRef}>
          <button type="button" className="sq-btn" onClick={() => setColMenu((v) => !v)} aria-expanded={colMenu}>
            <i className="fa-solid fa-table-columns" /> Columns {hidden.length > 0 && <b>{hidden.length} hidden</b>}
          </button>
          {colMenu && (
            <div className="sq-menu" role="menu">
              {COLS.map((c) => (
                <label key={c.k} className={c.lock ? "lock" : ""} title={c.lock ? "Always shown" : ""}>
                  <input type="checkbox" checked={showCol(c.k)} disabled={c.lock} onChange={() => toggleCol(c.k)} />
                  {c.label}
                </label>
              ))}
              <div className="sq-mfoot">
                <button type="button" onClick={() => setHidden([])}>Show all</button>
                <button type="button" onClick={() => setColMenu(false)}>Done</button>
              </div>
            </div>
          )}
        </div>

      </div>

      {show && anyLoaded && (
        <FindSwitchModal catalogs={catalogs} errors={errors} brand={brand} setBrand={setBrand} onAdd={onAdd} onClose={() => setShow(false)} />
      )}

      <table className="tm_round_border table align-items-center mb-0 sq-table">
        <thead>
          <tr>
            {visibleCols.map((c) => <th key={c.k} className={c.end ? "text-end" : ""}>{c.label}</th>)}
            <th className="no-print" />
          </tr>
        </thead>
        <tbody>
          {lines.length === 0 && (
            <tr><td colSpan={visibleCols.length + 1} className="text-center" style={{ color: "#999", padding: 18 }}>Click “Find product” to add items</td></tr>
          )}
          {lines.map((l, i) => (
            <tr key={l.key}>
              {visibleCols.map((c) => cell[c.k](l, i))}
              <td className="no-print">
                <button type="button" className="sq-x" onClick={() => setLines((p) => p.filter((x) => x.key !== l.key))} aria-label="Remove">✖</button>
              </td>
            </tr>
          ))}
        </tbody>
        {lines.length > 0 && (
          <tfoot>
            <tr>
              <td colSpan={visibleCols.length - 1} className="text-end"><b>Sub Total</b></td>
              <td className="text-end"><b>₹{inr(total)}</b></td>
              <td className="no-print" />
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}