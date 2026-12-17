"use client";
import React, { useState, useRef, useEffect, useCallback } from "react";
import ShowHideFilter from "./ShowHideFilter";
import AddSwitchQuotProductModal from "./AddSwitchQuotProductModal";
import {
  FindSwitchModal, BRAND_KEYS, HEX, useSwitchCatalogs, pickToLines,
} from "./GetSwitchesquotationTables";

/* Edit Switch Quotation — items table.
   "Find product" = the same catalogue picker as the Add Switch Quotation page
   (Artisa / Nowa / Venia / Englaze + Custom, colour, auto discount, grid frames).
   ✏️ opens the item modal for one row; Qty and Disc % can also be changed right in the list.
   No sideways scroll on any screen size. */

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://api.panvic.in";

const EMPTY_ROW = {
  brand: "", category: "", color: "", description: "", discount_percent: "",
  id: null, image: null, item_name: "", itemcode: "", mrp: "", net_price: "",
  quantity: "", remarks: "", sr_no: "", unit: "", amount: "",
};

/* ---------- helpers ---------- */
const r2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const inr = (n) => (Number(n) || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
let seq = 0;
const uid = () => `new-${Date.now()}-${seq++}`;

/** Net price follows MRP − discount; items without an MRP keep the net price that was typed. */
const withTotals = (r) => {
  const mrp = Number(r.mrp) || 0;
  const disc = Math.min(Math.max(Number(r.discount_percent) || 0, 0), 100);
  const net = mrp > 0 ? r2(mrp * (1 - disc / 100)) : r2(r.net_price);
  return { ...r, net_price: net, amount: r2(net * (Number(r.quantity) || 0)) };
};
const renumber = (list) => list.map((r, i) => (r.sr_no === i + 1 ? r : { ...r, sr_no: i + 1 }));

/** A plain line from the picker -> a row in this table's (DB) shape */
const lineToRow = (l) => withTotals({
  id: uid(),
  itemcode: l.code,
  item_name: l.name,
  description: l.module ? `${l.name} (${l.module})` : l.name,
  brand: l.model && l.model !== l.brand ? `${l.brand} (${l.model})` : l.brand,     // e.g. "Wipro (Nowa)" — same as the Add page
  category: l.category,
  color: l.color,
  unit: String(l.unit || "pcs").toLowerCase(),
  mrp: Number(l.mrp) || 0,
  discount_percent: Number(l.discount) || 0,
  quantity: Number(l.qty) || 1,
  image: null,
  remarks: "N/A",
});

/* same item + colour (+ price for custom items) -> add to its qty instead of a new row */
const sameItem = (r, l) =>
  String(r.itemcode) === String(l.code) &&
  String(r.item_name).toLowerCase() === String(l.name).toLowerCase() &&
  String(r.color || "-") === String(l.color || "-") &&
  String(r.unit || "pcs").toLowerCase() === String(l.unit || "pcs").toLowerCase() &&
  (l.category !== "Custom" || Number(r.mrp) === Number(l.mrp));

const mergeLines = (prev, lines) => {
  const next = [...prev];
  lines.filter(Boolean).forEach((l) => {
    const i = next.findIndex((r) => sameItem(r, l));
    if (i >= 0) next[i] = withTotals({ ...next[i], quantity: (Number(next[i].quantity) || 0) + (Number(l.qty) || 1) });
    else next.push(lineToRow(l));
  });
  return renumber(next);
};

/* ---------- styles ----------
   Screen: a list that always fits its box, so there is no sideways scroll.
     wide box (700px+)  -> one line per item
     tablet             -> item on top, all fields on one line below
     phone              -> item, then Qty + Disc, then prices
   It looks at the width of the box itself (container query), so a sidebar or page padding can't break it.
   Print: a normal table with separate Code / Color / Brand / Unit columns. */
const CSS = `
.esq-bar { display:flex; flex-wrap:wrap; align-items:center; gap:8px; margin-bottom:10px; font-family:Arial, Helvetica, sans-serif; font-size:13px; }
.esq-bar .esq-sp { flex:1; }
.esq-btn { display:inline-flex; align-items:center; gap:6px; height:38px; padding:0 12px; border:1px solid #d9d9d9; border-radius:8px; background:#fff; color:#333; font:inherit; font-weight:600; cursor:pointer; white-space:nowrap; }
.esq-btn:hover { border-color:#d3a01d; }
.esq-dot { width:12px; height:12px; border-radius:50%; border:1px solid rgba(0,0,0,.25); display:inline-block; vertical-align:-1px; margin-right:5px; }

.esq-box { container-type:inline-size; width:100%; min-width:0; }
.esq-list, .esq-list * { box-sizing:border-box; }
.esq-list { border:1px solid #e3e3e3; border-radius:10px; overflow:hidden; background:#fff; color:#222; font-size:14px; line-height:1.35; }
.esq-head { display:none; }
.esq-empty { padding:22px; text-align:center; color:#777; }

/* phone layout (default) */
.esq-row { display:grid; grid-template-columns:24px minmax(0,1fr) auto; gap:10px 8px; align-items:center; padding:12px; border-top:1px solid #ececec; }
.esq-list > .esq-row:first-child, .esq-head + .esq-row { border-top:0; }
.esq-sr { color:#777; align-self:start; padding-top:2px; }
.esq-item { min-width:0; padding:0; border:0; background:transparent; color:inherit; font:inherit; text-align:left; cursor:pointer; overflow-wrap:anywhere; }
.esq-item b { display:block; font-weight:600; }
.esq-item:hover b { color:#946c00; }
.esq-meta { display:block; margin-top:2px; color:#666; font-size:12px; }
.esq-acts { display:flex; order:2; align-self:start; margin:-6px -6px 0 0; }
.esq-act { width:40px; height:40px; border:0; border-radius:8px; background:transparent; color:#777; font-size:15px; cursor:pointer; }
.esq-act:hover { color:#946c00; background:#faf5e6; }
.esq-act.del:hover { color:#c0392b; background:#fdf0ee; }
.esq-nums { order:3; grid-column:1 / -1; display:flex; flex-wrap:wrap; gap:10px 12px; align-items:flex-end; }
.esq-f { flex:1 1 auto; min-width:0; text-align:right; white-space:nowrap; font-variant-numeric:tabular-nums; }
.esq-f::before { content:attr(data-label); display:block; margin-bottom:3px; color:#777; font-size:11.5px; font-weight:400; }
.esq-f.qty, .esq-f.disc { order:-1; flex:1 1 calc(50% - 6px); text-align:left; }
.esq-f.mrp { text-align:left; }
.esq-f.amt { font-weight:700; }
.esq-step { display:flex; height:42px; border:1px solid #d5d5d5; border-radius:8px; overflow:hidden; background:#fff; }
.esq-step:focus-within, .esq-in:focus { outline:none; border-color:#d3a01d; box-shadow:0 0 0 2px rgba(211,160,29,.25); }
.esq-step button { flex:0 0 42px; padding:0; border:0; background:#f6f6f6; color:#333; font-size:19px; line-height:1; cursor:pointer; touch-action:manipulation; }
.esq-step button:hover:not(:disabled) { background:#f8edcc; }
.esq-step button:disabled { color:#bbb; cursor:default; }
.esq-step input { flex:1 1 0; width:0; min-width:0; padding:0; border:0; outline:none; background:transparent; color:#222; font-size:16px; text-align:center; }
.esq-in { display:block; width:100%; height:42px; padding:0 8px; border:1px solid #d5d5d5; border-radius:8px; background:#fff; color:#222; font-size:16px; text-align:center; }
.esq-in:disabled { background:#f4f4f4; color:#888; }
.esq-step input, .esq-in { appearance:textfield; -moz-appearance:textfield; }
.esq-step input::-webkit-inner-spin-button, .esq-step input::-webkit-outer-spin-button,
.esq-in::-webkit-inner-spin-button, .esq-in::-webkit-outer-spin-button { -webkit-appearance:none; margin:0; }
.esq-total { display:flex; justify-content:flex-end; gap:16px; padding:12px; border-top:1px solid #e3e3e3; background:#faf8f2; font-weight:700; font-variant-numeric:tabular-nums; }

/* tablet: all fields on one line under the item */
@container (min-width:480px) {
  .esq-nums { flex-wrap:nowrap; gap:12px; padding-left:32px; }
  .esq-f.mrp, .esq-f.net, .esq-f.amt { flex:1 1 0; text-align:right; padding-bottom:12px; }
  .esq-f.mrp::before, .esq-f.net::before, .esq-f.amt::before { margin-bottom:14px; }
  .esq-f.qty { flex:0 0 128px; }
  .esq-f.disc { flex:0 0 64px; }
}

/* wide: one line per item, with column headings */
@container (min-width:700px) {
  .esq-list { font-size:13px; }
  .esq-head, .esq-row { display:flex; align-items:center; gap:8px; padding:8px 10px; }
  .esq-head { background:#faf8f2; color:#555; font-size:12px; font-weight:700; }
  .esq-head + .esq-row { border-top:1px solid #e3e3e3; }
  .esq-sr { flex:0 0 22px; align-self:center; padding:0; }
  .esq-item { flex:1 1 0; }
  .esq-nums { display:contents; }
  .esq-acts { order:4; flex:0 0 64px; align-self:center; margin:0; }
  .esq-act { width:32px; height:36px; font-size:14px; }
  .esq-f, .esq-f.mrp, .esq-f.net, .esq-f.amt { order:3; padding:0; text-align:right; }
  .esq-f::before { display:none !important; }
  .esq-f.mrp, .esq-f.net { flex:0 0 74px; }
  .esq-f.amt { flex:0 0 92px; }
  .esq-f.qty { order:3; flex:0 0 104px; text-align:center; }
  .esq-f.disc { order:3; flex:0 0 54px; text-align:center; }
  .esq-step, .esq-in { height:36px; }
  .esq-step button { flex-basis:32px; }
  .esq-step input, .esq-in { font-size:14px; }
  .esq-total { padding-right:82px; }
}
/* touch screens: keep 16px text so iPad / iPhone don't zoom in when a box is tapped */
@media (pointer:coarse) {
  .esq-list .esq-step input, .esq-list .esq-in { font-size:16px; }
  .esq-list .esq-step, .esq-list .esq-in { height:42px; }
  .esq-list .esq-act { height:42px; }
}

.esq-print-table { display:none; }
@media print {
  .esq-bar, .esq-box { display:none !important; }
  .esq-print-table { display:table !important; width:100%; }
  .esq-print-table.table th, .esq-print-table.table td { padding:5px 4px !important; font-size:11px !important; white-space:normal; vertical-align:middle; }
  .esq-print-table .text-end { white-space:nowrap; }
  .esq-print-table .esq-dot { width:9px; height:9px; margin-right:3px; }
}
`;

const SwitchQuotatTable = React.memo(({ items = [], onTotalAmountChange, onRowsChange, qouteId }) => {
  const [rows, setRows] = useState(() => renumber(items));
  const [isLoading, setIsLoading] = useState(!items.length && !!qouteId);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editRowIndex, setEditRowIndex] = useState(null);
  const [newRow, setNewRow] = useState(EMPTY_ROW);
  const [columns, setColumns] = useState({
    ItemCode: true, Brand: true, MRP: true, Qty: true, NetPrice: true, Amount: true,
  });

  /* ---------- catalogue picker (same as Add page) ---------- */
  const { catalogs, errors, anyLoaded, allFailed } = useSwitchCatalogs();
  const [showFind, setShowFind] = useState(false);
  const [brand, setBrand] = useState(BRAND_KEYS[0]);

  const onPick = useCallback((pick) => {
    const { main, frame } = pickToLines(catalogs, pick);
    setRows((prev) => mergeLines(prev, [frame, main]));
  }, [catalogs]);

  // frame row that comes with a designer plate picked inside the ✏️ modal
  const addExtraLine = useCallback((line) => setRows((prev) => mergeLines(prev, [line])), []);

  /* ---------- fallback: load items if the page didn't pass any ---------- */
  useEffect(() => {
    if (!qouteId || items.length) return;
    let alive = true;
    (async () => {
      try {
        setIsLoading(true);
        const res = await fetch(`${API_URL}/switch-quotations/${qouteId}`);
        if (!res.ok) throw new Error("Failed to fetch");
        const data = await res.json();
        if (alive) setRows(renumber((data.items || []).map((it) => ({
          ...EMPTY_ROW, ...it,
          item_name: it.item_name || it.itemName || "",
          itemcode: it.itemcode || it.item_code || "",
          unit: it.unit || "pcs",
        }))));
      } catch (err) {
        console.error("Fetch error:", err);
      } finally {
        if (alive) setIsLoading(false);
      }
    })();
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qouteId]);

  /* ---------- modal (manual item / ✏️ edit) ---------- */
  const handleFieldChange = useCallback((field, value) => setNewRow((p) => ({ ...p, [field]: value })), []);
  const inputRefs = useRef({}).current;
  const handleKeyDown = useCallback((e, nextField) => {
    if (e.key === "Enter") { e.preventDefault(); inputRefs[nextField]?.current?.focus(); }
  }, [inputRefs]);

  const openManual = useCallback(() => {
    setNewRow(EMPTY_ROW);
    setEditRowIndex(null);
    setShowAddModal(true);
  }, []);

  const handleEditRow = useCallback((index) => {
    setNewRow({ ...EMPTY_ROW, ...rows[index] });
    setEditRowIndex(index);
    setShowAddModal(true);
  }, [rows]);

  const handleAddRow = useCallback((updated, editIndex) => {
    const clean = {
      ...updated,
      quantity: Number(updated.quantity) || 0,
      mrp: Number(updated.mrp) || 0,
      discount_percent: Number(updated.discount_percent) || 0,
      net_price: r2(updated.net_price),
      amount: r2(Number(updated.quantity) * Number(updated.net_price)),
      unit: updated.unit || "pcs",
    };
    setRows((prev) => renumber(
      editIndex !== null && editIndex !== undefined
        ? prev.map((r, i) => (i === editIndex ? { ...r, ...clean } : r))
        : [...prev, { ...clean, id: uid() }]
    ));
    setShowAddModal(false);
    setNewRow(EMPTY_ROW);
    setEditRowIndex(null);
  }, []);

  /* ---------- inline edits ---------- */
  const setRow = useCallback((index, patch) =>
    setRows((prev) => prev.map((r, i) => (i === index ? withTotals({ ...r, ...patch }) : r))), []);

  const handleDeleteRow = useCallback((index) => {
    if (!window.confirm("Delete this item?")) return;
    setRows((prev) => renumber(prev.filter((_, i) => i !== index)));
  }, []);

  /* ---------- totals + sync to page ---------- */
  const total = rows.reduce((s, r) => s + (Number(r.amount) || 0), 0);
  const cb = useRef({});
  cb.current = { onRowsChange, onTotalAmountChange };
  useEffect(() => {
    cb.current.onRowsChange?.(rows);
    cb.current.onTotalAmountChange?.(rows.reduce((s, r) => s + (Number(r.amount) || 0), 0));
  }, [rows]);

  const hex = (c) => BRAND_KEYS.map((b) => catalogs[b]?.colors?.[c]).find(Boolean) || HEX[c];

  if (isLoading) return <div style={{ padding: 18, color: "#999" }}>Loading items…</div>;

  // printed columns before "Amount" (Sr, Item, Color, Unit, Qty, Disc + the optional ones)
  const printSpan = 6 + ["ItemCode", "Brand", "MRP", "NetPrice"].filter((k) => columns[k]).length;

  const colorTag = (row) => (
    <>
      {row.color && row.color !== "-" && hex(row.color) && (
        <span className="esq-dot" style={{ background: hex(row.color) }} />
      )}
      {row.color || "-"}
    </>
  );
  const selectAll = (e) => e.target.select();
  // scrolling the page with the mouse over a focused number box must not change the value
  const noWheel = (e) => e.target.blur();

  return (
    <div>
      <style>{CSS}</style>

      <div className="esq-bar no-print">
        <button type="button" className="btn btn-warning" style={{ fontWeight: 700, margin: 0 }}
          disabled={!anyLoaded} onClick={() => setShowFind(true)}>
          <i className="fa-solid fa-magnifying-glass" /> &nbsp;Find product
        </button>
        <button type="button" className="esq-btn" onClick={openManual} title="Type an item by hand">
          <i className="fa-solid fa-plus" /> Manual item
        </button>
        {!anyLoaded && (
          <span style={{ color: allFailed ? "red" : "#999" }}>
            {allFailed ? "Could not load products" : "Loading products…"}
          </span>
        )}
        <span className="esq-sp" />
        <ShowHideFilter columns={columns} onChange={setColumns} />
      </div>

      {showFind && anyLoaded && (
        <FindSwitchModal catalogs={catalogs} errors={errors} brand={brand} setBrand={setBrand}
          onAdd={onPick} onClose={() => setShowFind(false)} />
      )}

      {/* ---------- screen: editable list, never scrolls sideways ---------- */}
      <div className="esq-box no-print">
        <div className="esq-list">
          {rows.length === 0 && <div className="esq-empty">Click “Find product” to add items</div>}
          {rows.length > 0 && (
            <div className="esq-head" aria-hidden="true">
              <span className="esq-sr">Sr</span>
              <span className="esq-item" style={{ cursor: "default" }}>Item</span>
              {columns.MRP && <span className="esq-f mrp">MRP</span>}
              <span className="esq-f qty">Qty</span>
              <span className="esq-f disc">Disc %</span>
              {columns.NetPrice && <span className="esq-f net">Net</span>}
              <span className="esq-f amt">Amount</span>
              <span className="esq-acts" />
            </div>
          )}
          {rows.map((row, i) => {
            const qty = Number(row.quantity) || 0;
            const hasMrp = Number(row.mrp) > 0;
            return (
              <div className="esq-row" key={row.id ?? i}>
                <span className="esq-sr">{i + 1}</span>

                <button type="button" className="esq-item" onClick={() => handleEditRow(i)} title="Edit item">
                  <b>{row.item_name || "Unnamed item"}</b>
                  <span className="esq-meta">
                    {row.color && row.color !== "-" && <>{colorTag(row)} · </>}
                    {columns.ItemCode && row.itemcode && <>{row.itemcode} · </>}
                    {columns.Brand && row.brand && <>{row.brand} · </>}
                    {row.unit || "pcs"}
                    {row.category === "Custom" && " · Custom item"}
                  </span>
                </button>

                <div className="esq-nums">
                  {columns.MRP && <div className="esq-f mrp" data-label="MRP">{hasMrp ? inr(row.mrp) : "-"}</div>}
                  <div className="esq-f qty" data-label="Qty">
                    <div className="esq-step">
                      <button type="button" disabled={qty <= 1} aria-label={`Less ${row.item_name}`}
                        onClick={() => setRow(i, { quantity: Math.max(1, qty - 1) })}>−</button>
                      <input type="number" inputMode="decimal" min="1" value={row.quantity} aria-label="Quantity"
                        onFocus={selectAll} onWheel={noWheel}
                        onChange={(e) => setRow(i, { quantity: e.target.value })} />
                      <button type="button" aria-label={`More ${row.item_name}`}
                        onClick={() => setRow(i, { quantity: qty + 1 })}>+</button>
                    </div>
                  </div>
                  <div className="esq-f disc" data-label="Disc %">
                    <input className="esq-in" type="number" inputMode="decimal" min="0" max="100" value={row.discount_percent}
                      disabled={!hasMrp} title={hasMrp ? "" : "No MRP — edit the net price with ✏️"}
                      onFocus={selectAll} onWheel={noWheel} aria-label="Discount %"
                      onChange={(e) => setRow(i, { discount_percent: e.target.value })} />
                  </div>
                  {columns.NetPrice && <div className="esq-f net" data-label="Net">{inr(row.net_price)}</div>}
                  <div className="esq-f amt" data-label="Amount">{inr(row.amount)}</div>
                </div>

                <div className="esq-acts">
                  <button type="button" className="esq-act" onClick={() => handleEditRow(i)} aria-label="Edit item" title="Edit">
                    <i className="fa-solid fa-pen" />
                  </button>
                  <button type="button" className="esq-act del" onClick={() => handleDeleteRow(i)} aria-label="Remove item" title="Remove">✖</button>
                </div>
              </div>
            );
          })}
          {rows.length > 0 && (
            <div className="esq-total"><span>Sub Total</span><span>₹{inr(total)}</span></div>
          )}
        </div>
      </div>

      {/* ---------- print only: the full table with every column ---------- */}
      <table className="tm_round_border table align-items-center mb-0 esq-print-table">
        <thead>
          <tr>
            <th>Sr</th>
            {columns.ItemCode && <th>Code</th>}
            <th>Item Name</th>
            <th>Color</th>
            {columns.Brand && <th>Brand</th>}
            <th>Unit</th>
            {columns.MRP && <th className="text-end">MRP</th>}
            <th>Qty</th>
            <th>Disc %</th>
            {columns.NetPrice && <th className="text-end">Net</th>}
            <th className="text-end">Amount</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={row.id ?? i}>
              <td>{i + 1}</td>
              {columns.ItemCode && <td>{row.itemcode}</td>}
              <td>{row.item_name}</td>
              <td>{colorTag(row)}</td>
              {columns.Brand && <td>{row.brand}</td>}
              <td>{row.unit || "pcs"}</td>
              {columns.MRP && <td className="text-end">{Number(row.mrp) > 0 ? inr(row.mrp) : "-"}</td>}
              <td>{row.quantity}</td>
              <td>{Number(row.discount_percent) || 0}%</td>
              {columns.NetPrice && <td className="text-end">{inr(row.net_price)}</td>}
              <td className="text-end"><b>{inr(row.amount)}</b></td>
            </tr>
          ))}
        </tbody>
        {rows.length > 0 && (
          <tfoot>
            <tr>
              <td colSpan={printSpan} className="text-end"><b>Sub Total</b></td>
              <td className="text-end"><b>₹{inr(total)}</b></td>
            </tr>
          </tfoot>
        )}
      </table>

      <AddSwitchQuotProductModal
        showAddModal={showAddModal}
        setShowAddModal={setShowAddModal}
        newRow={newRow}
        setNewRow={setNewRow}
        handleFieldChange={handleFieldChange}
        handleKeyDown={handleKeyDown}
        inputRefs={inputRefs}
        editRowIndex={editRowIndex}
        handleAddRow={handleAddRow}
        onExtraLine={addExtraLine}
      />
    </div>
  );
});
SwitchQuotatTable.displayName = "SwitchQuotatTable";

export default SwitchQuotatTable;