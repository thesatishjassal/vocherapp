"use client";
import React, { useState, useMemo, useCallback, useEffect, useRef, memo } from "react";
import PropTypes from "prop-types";
import { FindSwitchModal, BRAND_KEYS, useSwitchCatalogs, pickToLines } from "./GetSwitchesquotationTables";

/* ---------- Theme (same tokens as AddProductModal) ---------- */

const GOLD = "#d3a01d";
const GOLD_DARK = "#b98912";
const LINE = "#e3e3e3";
const MUTED = "#8a8a8a";
const INK = "#292929";
const DANGER = "#d64545";

const EMPTY_ROW = {
  brand: "", category: "", color: "", description: "", discount_percent: "",
  image: null, item_name: "", itemcode: "", mrp: "", net_price: "",
  quantity: "", remarks: "", unit: "", amount: "",
};

/* Enter moves through the fields in this order */
const FIELD_ORDER = [
  "itemcode", "item_name", "brand", "category", "color",
  "unit", "mrp", "quantity", "discount_percent", "net_price", "remarks",
];

const REQUIRED = {
  itemcode: "Item code is required",
  item_name: "Item name is required",
  quantity: "Enter a quantity",
  net_price: "Enter a net price",
};

/* ---------- Helpers ---------- */

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2 });
const formatINR = (v) => inr.format(Number.isFinite(v) ? v : 0);
const toNum = (v) => parseFloat(v) || 0;
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const isNumeric = (v) => v !== "" && v !== null && v !== undefined && !isNaN(v);
const calcNetPrice = (mrp, d) => (toNum(mrp) * (1 - clamp(toNum(d), 0, 100) / 100)).toFixed(2);
const calcDiscount = (mrp, net) => {
  const m = toNum(mrp);
  return m === 0 ? "0.00" : (((m - toNum(net)) / m) * 100).toFixed(2);
};

/* ---------- Styles (created once) ---------- */

const S = {
  overlay: {
    position: "fixed", inset: 0, zIndex: 1050, display: "flex",
    alignItems: "center", justifyContent: "center", padding: 12,
    overflowY: "auto", background: "rgba(0,0,0,.45)", boxSizing: "border-box",
  },
  card: {
    width: "100%", maxWidth: 440, padding: 16, background: "#fff",
    borderRadius: 12, boxShadow: "0 10px 30px rgba(0,0,0,.18)", color: INK,
    fontFamily: "Arial, Helvetica, sans-serif", fontSize: 13, boxSizing: "border-box",
  },
  header: { display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
  title: { margin: 0, fontSize: 16, fontWeight: 700 },
  brand: { color: GOLD, fontSize: 12, fontWeight: 700, marginLeft: 8 },
  close: {
    width: 28, height: 28, border: 0, background: "transparent",
    color: MUTED, fontSize: 22, cursor: "pointer", lineHeight: 1,
  },
  search: {
    display: "flex", alignItems: "center", height: 34, marginBottom: 10,
    padding: "0 4px 0 10px", border: `1px solid ${LINE}`, borderRadius: 7, cursor: "pointer",
    transition: "border-color .15s",
  },
  searchIcon: { flex: "0 0 auto", marginRight: 6, color: MUTED },
  searchInput: {
    flex: 1, minWidth: 0, border: 0, outline: 0, background: "transparent",
    fontSize: 13, cursor: "pointer",
  },
  browse: {
    padding: "0 8px", height: 26, border: 0, background: "transparent",
    color: GOLD_DARK, fontSize: 12, fontWeight: 700, cursor: "pointer",
  },
  picked: {
    display: "flex", alignItems: "center", gap: 8, marginBottom: 10,
    padding: "6px 8px", background: "#f8f8f8", borderRadius: 7,
  },
  pickedImg: { width: 34, height: 34, flex: "0 0 34px", objectFit: "contain", borderRadius: 5, background: "#fff" },
  pickedName: { fontSize: 12.5, fontWeight: 700, overflowWrap: "anywhere" },
  pickedMeta: { marginTop: 1, color: MUTED, fontSize: 11 },
  section: { margin: "2px 0 6px", color: MUTED, fontSize: 10, fontWeight: 700, letterSpacing: ".06em", textTransform: "uppercase" },
  grid2: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 10 },
  grid3: { display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginBottom: 10 },
  gridCode: { display: "grid", gridTemplateColumns: "2fr 3fr", gap: 8, marginBottom: 10 },
  cell: { minWidth: 0 },
  label: { display: "block", marginBottom: 3, color: MUTED, fontSize: 11, fontWeight: 600 },
  required: { color: DANGER, marginLeft: 2 },
  error: { marginTop: 3, color: DANGER, fontSize: 10.5 },
  input: {
    width: "100%", minWidth: 0, height: 34, padding: "0 10px",
    border: `1px solid ${LINE}`, borderRadius: 7, outline: "none",
    background: "#fff", color: INK, font: "inherit", fontSize: 13, boxSizing: "border-box",
  },
  prefixWrap: {
    display: "flex", alignItems: "center", height: 34, border: `1px solid ${LINE}`,
    borderRadius: 7, background: "#fff", overflow: "hidden", boxSizing: "border-box",
  },
  prefix: { padding: "0 0 0 10px", color: MUTED, fontSize: 13 },
  prefixInput: {
    flex: 1, minWidth: 0, height: "100%", padding: "0 10px 0 4px", border: 0, outline: "none",
    background: "transparent", color: INK, font: "inherit", fontSize: 13,
  },
  control: {
    display: "flex", alignItems: "center", height: 34,
    border: `1px solid ${LINE}`, borderRadius: 7, background: "#fff", overflow: "hidden",
  },
  controlInput: {
    flex: 1, minWidth: 0, width: "100%", height: "100%", padding: 0, border: 0,
    outline: "none", background: "transparent", color: INK, font: "inherit",
    fontSize: 13, textAlign: "center", MozAppearance: "textfield",
  },
  stepper: {
    alignSelf: "stretch", width: 22, flex: "0 0 22px", border: 0, padding: 0,
    background: "#fff", color: "#777", fontSize: 15, cursor: "pointer",
  },
  total: {
    display: "flex", alignItems: "center", justifyContent: "space-between",
    margin: "4px 0 10px", padding: "8px 10px", borderRadius: 7, background: "#fbf5e9",
  },
  totalLabel: { color: "#666", fontSize: 12, fontWeight: 600 },
  totalSave: { display: "block", marginTop: 1, color: "#3c8a4e", fontSize: 11, fontWeight: 600 },
  totalValue: { fontSize: 16, fontWeight: 700 },
  textarea: {
    width: "100%", height: 44, padding: "7px 10px", border: `1px solid ${LINE}`,
    borderRadius: 7, outline: "none", resize: "none", font: "inherit",
    fontSize: 13, boxSizing: "border-box",
  },
  actions: { display: "flex", gap: 8, marginTop: 12 },
  cancel: {
    flex: 1, height: 36, border: `1px solid ${LINE}`, borderRadius: 7,
    background: "#fff", color: "#555", fontSize: 13, fontWeight: 600, cursor: "pointer",
  },
  submit: {
    flex: 2, height: 36, border: 0, borderRadius: 7, background: GOLD,
    color: "#fff", fontSize: 13, fontWeight: 700, cursor: "pointer", transition: "background .15s",
  },
  hint: { marginTop: 8, color: MUTED, fontSize: 10.5, textAlign: "center" },
};

const border = (hasError) => ({ borderColor: hasError ? DANGER : LINE });

// Pseudo-class effects done on the DOM node (no re-render)
const focusOn = (e) => (e.currentTarget.style.borderColor = GOLD);
const focusOff = (e) => (e.currentTarget.style.borderColor = e.currentTarget.dataset.error ? DANGER : LINE);
const hoverOn = (e) => (e.currentTarget.style.background = "#f2f2f2");
const hoverOff = (e) => (e.currentTarget.style.background = "#fff");
const submitOver = (e) => (e.currentTarget.style.background = GOLD_DARK);
const submitOut = (e) => (e.currentTarget.style.background = GOLD);

/* ---------- Sub-components ---------- */

const Label = ({ htmlFor, children, required }) => (
  <label style={S.label} htmlFor={htmlFor}>
    {children}{required && <span style={S.required}>*</span>}
  </label>
);

const TextField = memo(({ id, label, value, required, error, type = "text", onChange, onKeyDown, inputRef, ...rest }) => (
  <div style={S.cell}>
    <Label htmlFor={id} required={required}>{label}</Label>
    <input
      id={id} name={id} type={type} ref={inputRef}
      style={{ ...S.input, ...border(error) }} data-error={error ? "1" : undefined}
      value={value ?? ""} onChange={onChange} onKeyDown={onKeyDown}
      onFocus={focusOn} onBlur={focusOff}
      aria-invalid={!!error} aria-describedby={error ? `${id}-err` : undefined}
      {...rest}
    />
    {error && <div id={`${id}-err`} style={S.error}>{error}</div>}
  </div>
));
TextField.displayName = "TextField";

/** ₹-prefixed number input */
const MoneyField = memo(({ id, label, value, required, error, onChange, onKeyDown, inputRef, bold }) => (
  <div style={S.cell}>
    <Label htmlFor={id} required={required}>{label}</Label>
    <div style={{ ...S.prefixWrap, ...border(error) }} data-error={error ? "1" : undefined}
      onFocus={focusOn} onBlur={focusOff}>
      <span style={S.prefix}>₹</span>
      <input id={id} name={id} type="number" inputMode="decimal" min="0" step="0.01" ref={inputRef}
        style={{ ...S.prefixInput, fontWeight: bold ? 600 : 400 }}
        value={value ?? ""} onChange={(e) => onChange(e.target.value)} onKeyDown={onKeyDown}
        aria-invalid={!!error} aria-describedby={error ? `${id}-err` : undefined} />
    </div>
    {error && <div id={`${id}-err`} style={S.error}>{error}</div>}
  </div>
));
MoneyField.displayName = "MoneyField";

const StepperField = memo(({ id, label, value, min, max, step, required, error, onChange, onKeyDown, inputRef }) => {
  const bump = (d) => onChange(String(clamp(Math.round((toNum(value) + d) * 100) / 100, min, max)));
  return (
    <div style={S.cell}>
      <Label htmlFor={id} required={required}>{label}</Label>
      <div style={{ ...S.control, ...border(error) }} data-error={error ? "1" : undefined}
        onFocus={focusOn} onBlur={focusOff}>
        <button type="button" tabIndex={-1} style={S.stepper} aria-label={`Decrease ${label}`}
          onClick={() => bump(-step)} onMouseOver={hoverOn} onMouseOut={hoverOff}>−</button>
        <input id={id} name={id} type="number" inputMode="decimal" style={S.controlInput}
          value={value ?? ""} min={min} max={max} step={step} ref={inputRef}
          onChange={(e) => onChange(e.target.value)} onKeyDown={onKeyDown}
          aria-invalid={!!error} aria-describedby={error ? `${id}-err` : undefined} />
        <button type="button" tabIndex={-1} style={S.stepper} aria-label={`Increase ${label}`}
          onClick={() => bump(step)} onMouseOver={hoverOn} onMouseOut={hoverOff}>+</button>
      </div>
      {error && <div id={`${id}-err`} style={S.error}>{error}</div>}
    </div>
  );
});
StepperField.displayName = "StepperField";

/* ---------- Main component ---------- */

const AddSwitchQuotProductModal = ({
  showAddModal, setShowAddModal, newRow, setNewRow, handleFieldChange,
  inputRefs, editRowIndex, handleAddRow, onExtraLine,
}) => {
  const [errors, setErrors] = useState({});
  const [showFind, setShowFind] = useState(false);
  const [findBrand, setFindBrand] = useState(BRAND_KEYS[0]);
  const { catalogs, errors: catalogErrors, anyLoaded } = useSwitchCatalogs();

  // Parent refs where provided, local refs for the rest (category, color, remarks…)
  const localRefs = useRef({});
  const refFor = useCallback((name) => {
    if (inputRefs?.[name]) return inputRefs[name];
    if (!localRefs.current[name]) localRefs.current[name] = React.createRef();
    return localRefs.current[name];
  }, [inputRefs]);

  const focusField = useCallback((name) => {
    const el = refFor(name)?.current;
    if (el) { el.focus(); el.select?.(); }
  }, [refFor]);

  const clearError = useCallback((name) =>
    setErrors((e) => (e[name] ? { ...e, [name]: undefined } : e)), []);

  const handleClose = useCallback(() => {
    setShowAddModal(false);
    setShowFind(false);
    setErrors({});
    setNewRow(EMPTY_ROW);
  }, [setShowAddModal, setNewRow]);

  // On open: clear old errors and focus the first field.
  useEffect(() => {
    if (!showAddModal) return undefined;
    setErrors({});
    setShowFind(false);
    const t = setTimeout(() => focusField("itemcode"), 50);
    return () => clearTimeout(t);
  }, [showAddModal, focusField]);

  // Esc closes this modal — but only when the product finder isn't open on top of it
  useEffect(() => {
    if (!showAddModal || showFind) return undefined;
    const onEsc = (e) => e.key === "Escape" && handleClose();
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [showAddModal, showFind, handleClose]);

  /* ----- Product finder ----- */

  const openFind = useCallback(() => anyLoaded && setShowFind(true), [anyLoaded]);

  // Pick from the switch catalogue (same picker as the Add Switch Quotation page)
  // -> fills this form. Brand rule discount is applied; qty typed here is kept.
  const onProductSelect = useCallback((pick) => {
    if (!pick) return;
    const { main, frame } = pickToLines(catalogs, pick);
    const mrp = toNum(main.mrp);
    setNewRow((p) => ({
      ...p,
      itemcode: main.code,
      item_name: main.name,
      description: main.module ? `${main.name} (${main.module})` : main.name,
      brand: main.model && main.model !== main.brand ? `${main.brand} (${main.model})` : main.brand,   // "Wipro (Nowa)"
      category: main.category,
      color: main.color,
      unit: String(main.unit || "pcs").toLowerCase(),
      image: null,
      mrp: mrp > 0 ? String(mrp) : "",
      discount_percent: mrp > 0 ? String(main.discount || 0) : "",
      net_price: mrp > 0 ? calcNetPrice(mrp, main.discount) : p.net_price,
      quantity: toNum(p.quantity) > 0 ? p.quantity : String(main.qty || 1),
    }));
    // designer plates come with a grid frame -> add it as its own row in the table
    if (frame) onExtraLine?.(frame);
    setErrors((e) => ({ ...e, itemcode: undefined, item_name: undefined, net_price: undefined }));
    setShowFind(false);
    setTimeout(() => focusField("quantity"), 100);
  }, [catalogs, setNewRow, focusField, onExtraLine]);

  /* ----- Field handlers (functional updates, so linked fields never use stale values) ----- */

  const onText = useCallback((e) => {
    handleFieldChange(e.target.name, e.target.value);
    clearError(e.target.name);
  }, [handleFieldChange, clearError]);

  const onQty = useCallback((v) => {
    setNewRow((p) => ({ ...p, quantity: v }));
    clearError("quantity");
  }, [setNewRow, clearError]);

  // MRP changed: keep the discount, recalculate net price
  const onMrp = useCallback((v) => setNewRow((p) => {
    const n = { ...p, mrp: v };
    if (toNum(v) > 0 && isNumeric(p.discount_percent)) n.net_price = calcNetPrice(v, p.discount_percent);
    return n;
  }), [setNewRow]);

  // Discount changed: recalculate net price from MRP
  const onDiscount = useCallback((v) => {
    setNewRow((p) => {
      const n = { ...p, discount_percent: v };
      if (toNum(p.mrp) > 0 && isNumeric(v)) n.net_price = calcNetPrice(p.mrp, v);
      return n;
    });
    clearError("net_price");
  }, [setNewRow, clearError]);

  // Net price changed: recalculate discount from MRP
  const onNetPrice = useCallback((v) => {
    setNewRow((p) => {
      const n = { ...p, net_price: v };
      if (toNum(p.mrp) > 0 && isNumeric(v)) n.discount_percent = calcDiscount(p.mrp, v);
      return n;
    });
    clearError("net_price");
  }, [setNewRow, clearError]);

  const amount = useMemo(() => toNum(newRow.quantity) * toNum(newRow.net_price),
    [newRow.quantity, newRow.net_price]);
  const savings = useMemo(() => {
    const m = toNum(newRow.mrp), n = toNum(newRow.net_price), q = toNum(newRow.quantity);
    return m > n && q > 0 ? (m - n) * q : 0;
  }, [newRow.mrp, newRow.net_price, newRow.quantity]);

  /* ----- Submit ----- */

  const handleSubmit = useCallback(() => {
    const next = {};
    Object.entries(REQUIRED).forEach(([k, msg]) => {
      if (String(newRow[k] ?? "").trim() === "") next[k] = msg;
    });
    if (!next.quantity && toNum(newRow.quantity) <= 0) next.quantity = "Must be at least 1";
    if (Object.keys(next).length) {
      setErrors(next);
      focusField(FIELD_ORDER.find((f) => next[f]));
      return;
    }

    const netPrice = toNum(newRow.net_price).toFixed(2);
    // handleAddRow in SwitchQuotatTable resets showAddModal, newRow and editRowIndex,
    // so we deliberately do NOT call handleClose here (double reset caused a loop before).
    handleAddRow({
      ...newRow,
      net_price: netPrice,
      amount: (toNum(newRow.quantity) * toNum(netPrice)).toFixed(2),
      unit: newRow.unit || "pcs",
      mrp: newRow.mrp || "",
      brand: newRow.brand || "",
      image: newRow.image || null,
      remarks: String(newRow.remarks ?? "").trim() || "N/A",
      discount_percent: newRow.discount_percent || 0,
    }, editRowIndex);
    setErrors({});
  }, [newRow, editRowIndex, handleAddRow, focusField]);

  /* ----- Keyboard: Enter = next field, Ctrl/⌘+Enter = save ----- */

  const keyFor = useCallback((name) => (e) => {
    if (e.key !== "Enter") return;
    if (e.ctrlKey || e.metaKey) { e.preventDefault(); handleSubmit(); return; }
    if (name === "remarks" && e.shiftKey) return; // new line in remarks
    e.preventDefault();
    const next = FIELD_ORDER[FIELD_ORDER.indexOf(name) + 1];
    if (next) focusField(next); else handleSubmit();
  }, [focusField, handleSubmit]);

  if (!showAddModal) return null;

  // "" / null / undefined all mean "adding"
  const isEdit = editRowIndex !== null && editRowIndex !== undefined;
  const f = (name) => ({ value: newRow[name], inputRef: refFor(name), onKeyDown: keyFor(name), error: errors[name] });

  return (
    <div style={S.overlay} role="dialog" aria-modal="true" aria-labelledby="sq-modal-title"
      onMouseDown={(e) => e.target === e.currentTarget && handleClose()}>
      <div style={S.card}>
        <header style={S.header}>
          <div style={{ display: "flex", alignItems: "baseline" }}>
            <h1 id="sq-modal-title" style={S.title}>{isEdit ? "Edit Item" : "Add Item"}</h1>
            <span style={S.brand}>Switch Quotation</span>
          </div>
          <button type="button" style={S.close} onClick={handleClose} aria-label="Close">&times;</button>
        </header>

        {/* Product search -> opens the switch catalogue picker */}
        <div style={S.search} onClick={openFind} role="search"
          onMouseOver={(e) => (e.currentTarget.style.borderColor = GOLD)}
          onMouseOut={(e) => (e.currentTarget.style.borderColor = LINE)}>
          <svg style={S.searchIcon} viewBox="0 0 24 24" width="14" height="14" fill="none"
            stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" />
          </svg>
          <input style={S.searchInput} type="text" readOnly value="" tabIndex={-1}
            placeholder={!anyLoaded ? "Loading products…" : newRow.itemcode ? "Change item…" : "Search Artisa, Nowa, Venia, Englaze, OSUM…"}
            aria-label="Search item" />
          <button type="button" style={{ ...S.browse, opacity: anyLoaded ? 1 : 0.5 }} disabled={!anyLoaded}
            onClick={(e) => { e.stopPropagation(); openFind(); }}>Browse</button>
        </div>

        {newRow.itemcode && newRow.item_name && (
          <section style={S.picked} aria-label="Selected item">
            {newRow.image && <img src={newRow.image} alt="" style={S.pickedImg} />}
            <div style={{ minWidth: 0 }}>
              <div style={S.pickedName}>{newRow.item_name}</div>
              <div style={S.pickedMeta}>
                {[newRow.itemcode, newRow.brand, newRow.color,
                  toNum(newRow.mrp) > 0 && `MRP ${formatINR(toNum(newRow.mrp))}`]
                  .filter(Boolean).join(" · ")}
              </div>
            </div>
          </section>
        )}

        {/* Item (auto-filled from search, still editable by hand) */}
        <div style={S.section}>Item</div>
        <div style={S.gridCode}>
          <TextField id="itemcode" label="Item code" required autoComplete="off" onChange={onText} {...f("itemcode")} />
          <TextField id="item_name" label="Item name" required autoComplete="off" onChange={onText} {...f("item_name")} />
        </div>
        <div style={S.grid3}>
          <TextField id="brand" label="Brand" onChange={onText} {...f("brand")} />
          <TextField id="category" label="Category" onChange={onText} {...f("category")} />
          <TextField id="color" label="Colour" onChange={onText} {...f("color")} />
        </div>

        {/* Pricing */}
        <div style={S.section}>Pricing</div>
        <div style={S.grid2}>
          <TextField id="unit" label="Unit" placeholder="pcs" onChange={onText} {...f("unit")} />
          <MoneyField id="mrp" label="MRP" onChange={onMrp} {...f("mrp")} />
        </div>
        <div style={S.grid3}>
          <StepperField id="quantity" label="Qty" required min={1} max={Infinity} step={1}
            onChange={onQty} {...f("quantity")} />
          <StepperField id="discount_percent" label="Disc %" min={0} max={100} step={0.5}
            onChange={onDiscount} {...f("discount_percent")} />
          <MoneyField id="net_price" label="Net price" required bold onChange={onNetPrice} {...f("net_price")} />
        </div>

        <section style={S.total} aria-live="polite">
          <span>
            <span style={S.totalLabel}>Amount</span>
            {savings > 0 && <span style={S.totalSave}>Saves {formatINR(savings)} on MRP</span>}
          </span>
          <strong style={S.totalValue}>{formatINR(amount)}</strong>
        </section>

        <textarea id="remarks" name="remarks" style={S.textarea}
          value={newRow.remarks === "N/A" ? "" : newRow.remarks || ""} onChange={onText}
          onKeyDown={keyFor("remarks")} onFocus={focusOn} onBlur={focusOff}
          placeholder="Remarks (optional)" aria-label="Remarks" ref={refFor("remarks")} />

        <div style={S.actions}>
          <button type="button" style={S.cancel} onClick={handleClose}>Cancel</button>
          <button type="button" style={S.submit} onClick={handleSubmit}
            onMouseOver={submitOver} onMouseOut={submitOut}>
            {isEdit ? "Update item" : "Add item"}
          </button>
        </div>
        <div style={S.hint}>Enter → next field · Ctrl + Enter → save · Esc → close</div>
      </div>

      {showFind && anyLoaded && (
        <FindSwitchModal catalogs={catalogs} errors={catalogErrors} brand={findBrand} setBrand={setFindBrand}
          onAdd={onProductSelect} onClose={() => setShowFind(false)} />
      )}
    </div>
  );
};

AddSwitchQuotProductModal.propTypes = {
  showAddModal: PropTypes.bool.isRequired,
  setShowAddModal: PropTypes.func.isRequired,
  newRow: PropTypes.shape({
    brand: PropTypes.string,
    category: PropTypes.string,
    color: PropTypes.string,
    description: PropTypes.string,
    discount_percent: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    image: PropTypes.string,
    item_name: PropTypes.string,
    itemcode: PropTypes.string,
    mrp: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    net_price: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    quantity: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    remarks: PropTypes.string,
    unit: PropTypes.string,
    amount: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  }).isRequired,
  setNewRow: PropTypes.func.isRequired,
  handleFieldChange: PropTypes.func.isRequired,
  handleKeyDown: PropTypes.func, // kept for compatibility; Enter navigation is handled inside now
  onExtraLine: PropTypes.func,   // receives the grid-frame line when a designer plate is picked
  inputRefs: PropTypes.objectOf(PropTypes.shape({ current: PropTypes.any })).isRequired,
  editRowIndex: PropTypes.number,
  handleAddRow: PropTypes.func.isRequired,
};

export default memo(AddSwitchQuotProductModal);