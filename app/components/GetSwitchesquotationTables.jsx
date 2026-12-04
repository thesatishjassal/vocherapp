"use client";
import React, { useEffect, useMemo, useRef, useState, useDeferredValue } from "react";

/* Wipro Artisa switch quotation items — "Find product" modal (same style as FindProduct).
   Same props as the old wizard: onRowsChange(rows), onTotalChange(total).
   Data: /public/wipro-artisa.json                                                     */

const CATALOG_URL = "/wipro-artisa.json?v=1";
const MAX_RESULTS = 60;
/* Default discount (still editable per line in the table).
   Rules are checked in order; the first one that matches wins.
   - plate groups come first, so every plate stays at 40% (even one named "Flat Plate")
   - "flat" is checked against the group name AND the product name (flat switches are 52%, not 61%)
   - then the remaining switches get 61%                                                          */
const DISCOUNT_RULES = [
  { match: /plate/i, discount: 40 },                       // Plates + Designer Plates
  { match: /\bflat\b/i, discount: 52, alsoName: true },   // Flat switches
  { match: /switch/i, discount: 61 },                      // Switches
];
const DEFAULT_DISCOUNT = 52;                               // everything else in Artisa
const discountFor = (groupName, itemName = "") => {
  const g = String(groupName || ""), n = String(itemName || "");
  const rule = DISCOUNT_RULES.find((r) => r.match.test(g) || (r.alsoName && r.match.test(n)));
  return rule ? rule.discount : DEFAULT_DISCOUNT;
};

const HEX = {
  White: "#F7F7F4", "Silver Grey": "#A9ABAE", "Galaxy Black": "#2B2B2F", "Champagne Gold": "#D6BD8A",
  "Back Grid": "#5A5A5A", "Aqua Green": "#7CC6B6", "Frozen Matt": "#DCE4E8", "Dapper Black": "#151515",
  "Abstract Silver": "#C3C5C8", "Retro Bronze": "#8A5A34", "Natural Teak": "#B57B45", "Cherry Mahogany": "#6B2A1E",
};

let cache = null;
const loadCatalog = () =>
  cache
    ? Promise.resolve(cache)
    : fetch(CATALOG_URL)
        .then((r) => {
          if (!r.ok) throw new Error("Could not load products");
          return r.json();
        })
        .then((c) => {
          c.items.forEach((it) => {
            it._s = `${it.code} ${it.name} ${it.module} ${it.colors.map((v) => v.code).join(" ")}`.toLowerCase();
            it._c = it._s.replace(/[^a-z0-9 ]/g, "");
            const prices = it.colors.map((v) => v.mrp).filter((p) => p != null);
            it._from = prices.length ? Math.min(...prices) : null;
          });
          return (cache = c);
        });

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
  chip: { height: 24, padding: "0 10px", border: `1px solid ${LINE}`, borderRadius: 999, background: "#fff", color: MUTED, font: "inherit", fontSize: 11, cursor: "pointer" },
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
  colorBtn: { display: "flex", alignItems: "center", gap: 10, width: "100%", padding: "10px 12px", border: `1px solid ${LINE}`, borderRadius: 9, background: "#fff", cursor: "pointer", font: "inherit", marginBottom: 6, textAlign: "left" },
  colorOn: { borderColor: GOLD, background: "#fbf5e9", boxShadow: `0 0 0 1px ${GOLD}` },
  swatch: { width: 24, height: 24, borderRadius: "50%", border: "1px solid rgba(0,0,0,.25)", flex: "0 0 auto" },
  qtyRow: { display: "flex", alignItems: "center", gap: 8, marginTop: 10, flexShrink: 0 },
  step: { width: 36, height: 36, border: `1px solid ${LINE}`, borderRadius: 7, background: "#fff", fontSize: 18, cursor: "pointer" },
  qty: { width: 70, height: 36, textAlign: "center", border: `1px solid ${LINE}`, borderRadius: 7, font: "inherit", fontSize: 15 },
  addBtn: { flex: 1, height: 40, border: 0, borderRadius: 8, background: GOLD, color: "#fff", fontWeight: 700, fontSize: 14, cursor: "pointer" },
  toast: { marginTop: 8, padding: "7px 10px", borderRadius: 7, background: "#eaf6ec", color: "#256b34", fontSize: 12, flexShrink: 0 },
};

const hoverOn = (e) => (e.currentTarget.style.background = "#fbf5e9");
const hoverOff = (e) => (e.currentTarget.style.background = "#fff");

/* ---------- Find product modal ---------- */
function FindSwitchModal({ catalog, onAdd, onClose }) {
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState("");
  const [item, setItem] = useState(null);     // product being added
  const [color, setColor] = useState(null);
  const [qty, setQty] = useState(1);
  const [customName, setCustomName] = useState("");
  const [customPrice, setCustomPrice] = useState("");
  const [added, setAdded] = useState("");
  const q = useDeferredValue(query);
  const searchRef = useRef(null);
  const qtyRef = useRef(null);

  useEffect(() => { searchRef.current?.focus(); }, []);

  const results = useMemo(() => {
    const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return catalog.items.filter((it) => {
      if (group && it.group !== group) return false;
      return words.every((w) => it._s.includes(w) || it._c.includes(w.replace(/[^a-z0-9]/g, "")));
    });
  }, [catalog, q, group]);

  const groupName = (id) => catalog.groups.find((g) => g.id === id)?.name || id;
  const itemDisc = item && !item.custom ? discountFor(groupName(item.group), item.name) : 0;

  const open = (it) => {
    setItem(it);
    setColor(it.colors.find((v) => v.mrp != null) || null);
    setQty(1);
    setTimeout(() => qtyRef.current?.select(), 0);
  };
  const openCustom = () => {
    setItem({ custom: true });
    setCustomName(query.trim());
    setCustomPrice("");
    setQty(1);
  };
  const backToList = () => {
    setItem(null);
    setTimeout(() => searchRef.current?.focus(), 0);
  };

  const q1 = Math.max(1, parseInt(qty, 10) || 1);
  const canAdd = item?.custom ? customName.trim() && Number(customPrice) > 0 : !!color;

  const add = () => {
    if (!canAdd) return;
    if (item.custom) {
      onAdd({ custom: true, name: customName.trim(), mrp: Number(customPrice), qty: q1 });
      setAdded(`Added ${customName.trim()} × ${q1}`);
    } else {
      onAdd({ item, color, qty: q1 });
      setAdded(`Added ${item.code || item.name} · ${color.color} × ${q1}${item.frameCode ? " (+ back grid frame)" : ""}`);
    }
    backToList();
  };

  const onKeyDown = (e) => {
    if (e.key === "Escape") (item ? backToList() : onClose());
    if (e.key === "Enter") {
      if (item) add();
      else if (results[0]) open(results[0]);
    }
  };

  return (
    <div style={S.overlay} role="dialog" aria-modal="true" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div style={S.card} onKeyDown={onKeyDown}>
        <header style={S.header}>
          {item ? <button type="button" style={S.back} onClick={backToList}>← Back</button> : <h1 style={S.title}>Find product</h1>}
          <button type="button" style={S.close} onClick={onClose} aria-label="Close">&times;</button>
        </header>

        {/* ---------- step 1: search list ---------- */}
        {!item && (
          <>
            <input ref={searchRef} type="search" style={S.input} value={query} onChange={(e) => setQuery(e.target.value)}
              onFocus={(e) => (e.currentTarget.style.borderColor = GOLD)} onBlur={(e) => (e.currentTarget.style.borderColor = LINE)}
              placeholder="Search code or name… e.g. R0110, 16A switch, 4M plate" aria-label="Search product" />

            <div style={S.chips}>
              {[{ id: "", name: "All" }, ...catalog.groups].map((g) => (
                <button key={g.id || "all"} type="button" style={group === g.id ? { ...S.chip, ...S.chipOn } : S.chip} onClick={() => setGroup(g.id)}>
                  {g.name.replace(" (Glass / Metal / Wood)", "")}
                </button>
              ))}
            </div>

            <div style={S.list}>
              {results.length === 0 && <div style={S.note}>No matching products</div>}
              {results.slice(0, MAX_RESULTS).map((it) => (
                <button key={it.id} type="button" style={S.row} onClick={() => open(it)} onMouseOver={hoverOn} onMouseOut={hoverOff} title={it.name}>
                  <div style={S.dots} aria-hidden="true">
                    {it.colors.slice(0, 8).map((v) => <span key={v.color} style={{ ...S.mini, background: catalog.colors?.[v.color] || HEX[v.color] }} />)}
                  </div>
                  <div style={S.code}>{it.code || "Designer"}</div>
                  <div style={S.rowText}>
                    <div style={S.rowName}>{it.name}</div>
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
        {item && !item.custom && (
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
            {item.frameCode && <div style={{ fontSize: 11, color: MUTED, marginTop: 6 }}>A matching Back Grid Frame ({item.frameCode}) is added with it.</div>}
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

        {/* ---------- custom item ---------- */}
        {item?.custom && (
          <>
            <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 10 }}>Item not in list</div>
            <label style={{ fontSize: 11, fontWeight: 700, color: MUTED }}>ITEM NAME</label>
            <input autoFocus style={S.input} value={customName} onChange={(e) => setCustomName(e.target.value)} placeholder="e.g. 4M modular box" />
            <label style={{ fontSize: 11, fontWeight: 700, color: MUTED }}>PRICE (₹ per piece)</label>
            <input type="number" min="0" style={S.input} value={customPrice} onChange={(e) => setCustomPrice(e.target.value)} />
            <div style={{ flex: 1 }} />
            <div style={S.qtyRow}>
              <button type="button" style={S.step} onClick={() => setQty(Math.max(1, q1 - 1))}>−</button>
              <input ref={qtyRef} type="number" min="1" style={S.qty} value={qty} onChange={(e) => setQty(e.target.value)} aria-label="Quantity" />
              <button type="button" style={S.step} onClick={() => setQty(q1 + 1)}>+</button>
              <button type="button" style={{ ...S.addBtn, opacity: canAdd ? 1 : 0.5 }} disabled={!canAdd} onClick={add}>Add</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/* ---------- items table (what the Quotation page saves) ---------- */
const CSS = `
.sq-dot { width:12px; height:12px; border-radius:50%; border:1px solid rgba(0,0,0,.25); display:inline-block; vertical-align:-1px; margin-right:5px; }
.sq-cell { width:64px; height:30px; padding:0 6px; text-align:right; border:1px solid #ddd; border-radius:6px; box-sizing:border-box; }
.sq-x { border:0; background:transparent; color:#aaa; font-size:15px; cursor:pointer; }
.sq-x:hover { color:#c0392b; }
.sq-print { display:none; }
@media print { .sq-cell, .sq-x, .sq-findbtn { display:none !important; } .sq-print { display:inline !important; } }
`;

export default function GetSwitchesquotationTables({ onTotalChange, onRowsChange }) {
  const [catalog, setCatalog] = useState(null);
  const [error, setError] = useState("");
  const [show, setShow] = useState(false);
  const [lines, setLines] = useState([]);

  useEffect(() => { loadCatalog().then(setCatalog).catch((e) => setError(e.message)); }, []);

  const onAdd = ({ custom, name, mrp, item, color, qty }) => {
    if (custom) {
      setLines((p) => [...p, { key: uid(), itemId: null, code: "-", name, color: "-", category: "Custom", brand: "-", mrp, qty, discount: 0 }]);
      return;
    }
    const group = catalog.groups.find((g) => g.id === item.group)?.name || item.group;
    const row = (c, code, price, isFrame, cat = group, discName = item.name) => ({ key: uid(), itemId: item.id, isFrame, code: code || "-", name: item.name, module: item.module, color: c, category: cat, brand: "Wipro", mrp: price, qty, discount: discountFor(cat, discName) });
    setLines((prev) => {
      const next = [...prev];
      if (item.frameCode) {
        const fi = next.findIndex((l) => l.itemId === item.id && l.isFrame);
        const frame = catalog.items.find((x) => x.code === item.frameCode);
        if (fi >= 0) next[fi] = { ...next[fi], qty: Number(next[fi].qty) + qty };
        else {
          // the frame gets the discount of its own catalogue group (not the plate it came with)
          const frameGroup = frame ? catalog.groups.find((g) => g.id === frame.group)?.name || frame.group : group;
          next.push(row("Back Grid", item.frameCode, frame?.colors[0]?.mrp || 0, true, frameGroup, frame?.name || ""));
        }
      }
      const ei = next.findIndex((l) => l.itemId === item.id && !l.isFrame && l.color === color.color);
      if (ei >= 0) next[ei] = { ...next[ei], qty: Number(next[ei].qty) + qty };
      else {
        let last = -1;
        next.forEach((l, i) => { if (l.itemId === item.id) last = i; });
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
      brand: l.brand, model: l.brand === "Wipro" ? "Artisa" : "-", color: l.color, category: l.category, image: null,
      qty: Number(l.qty), mrp: l.mrp, netPrice: netOf(l), discount: Number(l.discount) || 0, amount: amountOf(l),
      unit: "pcs", comments: "N/A",
    }));
    cb.current.onRowsChange?.(rows);
    cb.current.onTotalChange?.(rows.reduce((s, r) => s + r.amount, 0));
  }, [lines]);

  const total = lines.reduce((s, l) => s + amountOf(l), 0);
  const hex = (c) => catalog?.colors?.[c] || HEX[c];

  return (
    <div>
      <style>{CSS}</style>

      <div className="sq-findbtn no-print" style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 10 }}>
        <button type="button" className="btn btn-warning" style={{ fontWeight: 700 }} disabled={!catalog} onClick={() => setShow(true)}>
          <i className="fa-solid fa-magnifying-glass" /> &nbsp;Find product
        </button>
        {!catalog && <span style={{ color: error ? "red" : "#999" }}>{error || "Loading products…"}</span>}
      </div>

      {show && catalog && <FindSwitchModal catalog={catalog} onAdd={onAdd} onClose={() => setShow(false)} />}

      <table className="tm_round_border table align-items-center mb-0">
        <thead>
          <tr>
            <th>Sr</th><th>Item Code</th><th>Item Name</th><th>Color</th><th>Brand</th><th>Unit</th>
            <th className="text-end">MRP</th><th>Qty</th><th>Disc %</th><th className="text-end">Net Price</th>
            <th className="text-end">Total Amount</th><th className="no-print" />
          </tr>
        </thead>
        <tbody>
          {lines.length === 0 && (
            <tr><td colSpan="12" className="text-center" style={{ color: "#999", padding: 18 }}>Click “Find product” to add items</td></tr>
          )}
          {lines.map((l, i) => (
            <tr key={l.key}>
              <td>{i + 1}</td>
              <td>{l.code}</td>
              <td>{l.name}</td>
              <td style={{ whiteSpace: "nowrap" }}>{l.color !== "-" && <span className="sq-dot" style={{ background: hex(l.color) }} />}{l.color}</td>
              <td>{l.brand}</td>
              <td>Pcs</td>
              <td className="text-end">{inr(l.mrp)}</td>
              <td>
                <input className="sq-cell" type="number" min="1" value={l.qty} onChange={(e) => set(l.key, { qty: e.target.value })} />
                <span className="sq-print">{l.qty}</span>
              </td>
              <td>
                <input className="sq-cell" type="number" min="0" max="100" value={l.discount} onChange={(e) => set(l.key, { discount: e.target.value })} />
                <span className="sq-print">{Number(l.discount) || 0}%</span>
              </td>
              <td className="text-end">{inr(netOf(l))}</td>
              <td className="text-end"><b>{inr(amountOf(l))}</b></td>
              <td className="no-print">
                <button type="button" className="sq-x" onClick={() => setLines((p) => p.filter((x) => x.key !== l.key))} aria-label="Remove">✖</button>
              </td>
            </tr>
          ))}
        </tbody>
        {lines.length > 0 && (
          <tfoot>
            <tr>
              <td colSpan="10" className="text-end"><b>Sub Total</b></td>
              <td className="text-end"><b>₹{inr(total)}</b></td>
              <td className="no-print" />
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}