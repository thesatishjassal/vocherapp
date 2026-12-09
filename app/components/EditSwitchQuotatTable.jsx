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
   ✏️ opens the item modal for one row; Qty and Disc % can also be changed right in the table. */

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

/* ---------- styles (same look as the Add Switch Quotation table) ---------- */
const CSS = `
.esq-bar { display:flex; flex-wrap:wrap; align-items:center; gap:8px; margin-bottom:10px; font-family:Arial, Helvetica, sans-serif; font-size:13px; }
.esq-bar .esq-sp { flex:1; }
.esq-btn { display:inline-flex; align-items:center; gap:6px; height:34px; padding:0 12px; border:1px solid #d9d9d9; border-radius:8px; background:#fff; color:#333; font:inherit; font-weight:600; cursor:pointer; white-space:nowrap; }
.esq-btn:hover { border-color:#d3a01d; }
.esq-dot { width:12px; height:12px; border-radius:50%; border:1px solid rgba(0,0,0,.25); display:inline-block; vertical-align:-1px; margin-right:5px; }
.esq-cell { width:64px; height:30px; padding:0 6px; text-align:right; border:1px solid #ddd; border-radius:6px; box-sizing:border-box; }
.esq-cell:focus { outline:none; border-color:#d3a01d; }
.esq-act { border:0; background:transparent; color:#aaa; font-size:14px; cursor:pointer; padding:2px 5px; }
.esq-act:hover { color:#b98912; }
.esq-act.del:hover { color:#c0392b; }
.esq-print { display:none; }
.esq-table td { white-space:normal; vertical-align:middle; }
.esq-table td.esq-name { min-width:170px; }
.esq-table .esq-sub { color:#8a8a8a; font-size:11px; }
@media screen and (max-width:1024px) {
  .esq-table.table td, .esq-table.table th { padding:6px 6px !important; font-size:12.5px !important; }
  .esq-table .esq-cell { width:50px; height:28px; padding:0 4px; }
  .esq-table td.esq-name { min-width:150px; }
}
@media print {
  .esq-cell, .esq-act, .esq-bar, .esq-table .no-print { display:none !important; }
  .esq-print { display:inline !important; }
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

  const colCount = 7 + ["ItemCode", "Brand", "MRP", "NetPrice"].filter((k) => columns[k]).length;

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

      <div className="table-responsive">
        <table className="tm_round_border table align-items-center mb-0 esq-table">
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
              <th className="no-print" />
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={colCount + 1} className="text-center" style={{ color: "#999", padding: 18 }}>
                  Click “Find product” to add items
                </td>
              </tr>
            )}
            {rows.map((row, i) => (
              <tr key={row.id ?? i}>
                <td>{i + 1}</td>
                {columns.ItemCode && <td>{row.itemcode}</td>}
                <td className="esq-name">
                  {row.item_name}
                  {row.category === "Custom" && <div className="esq-sub no-print">Custom item</div>}
                </td>
                <td style={{ whiteSpace: "nowrap" }}>
                  {row.color && row.color !== "-" && hex(row.color) && (
                    <span className="esq-dot" style={{ background: hex(row.color) }} />
                  )}
                  {row.color || "-"}
                </td>
                {columns.Brand && <td style={{ whiteSpace: "nowrap" }}>{row.brand}</td>}
                <td>{row.unit || "pcs"}</td>
                {columns.MRP && <td className="text-end">{Number(row.mrp) > 0 ? inr(row.mrp) : "-"}</td>}
                <td>
                  <input className="esq-cell" type="number" min="1" value={row.quantity}
                    onChange={(e) => setRow(i, { quantity: e.target.value })} aria-label="Quantity" />
                  <span className="esq-print">{row.quantity}</span>
                </td>
                <td>
                  <input className="esq-cell" type="number" min="0" max="100" value={row.discount_percent}
                    disabled={!(Number(row.mrp) > 0)} title={Number(row.mrp) > 0 ? "" : "No MRP — edit the net price with ✏️"}
                    onChange={(e) => setRow(i, { discount_percent: e.target.value })} aria-label="Discount %" />
                  <span className="esq-print">{Number(row.discount_percent) || 0}%</span>
                </td>
                {columns.NetPrice && <td className="text-end">{inr(row.net_price)}</td>}
                <td className="text-end"><b>{inr(row.amount)}</b></td>
                <td className="no-print" style={{ whiteSpace: "nowrap" }}>
                  <button type="button" className="esq-act" onClick={() => handleEditRow(i)} aria-label="Edit item" title="Edit">
                    <i className="fa-solid fa-pen" />
                  </button>
                  <button type="button" className="esq-act del" onClick={() => handleDeleteRow(i)} aria-label="Remove item" title="Remove">✖</button>
                </td>
              </tr>
            ))}
          </tbody>
          {rows.length > 0 && (
            <tfoot>
              <tr>
                <td colSpan={colCount - 1} className="text-end"><b>Sub Total</b></td>
                <td className="text-end"><b>₹{inr(total)}</b></td>
                <td className="no-print" />
              </tr>
            </tfoot>
          )}
        </table>
      </div>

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