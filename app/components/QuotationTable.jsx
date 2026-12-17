"use client";
import React, { useState, useRef, useEffect } from "react";
import PropTypes from "prop-types";
import AddProductModal from "./AddProductModal";
import CCT_MAP from "./cctMap";
import CustomAddModal from "./CustomAddModal";

/* ---------- Styles (inline, created once) ---------- */

const GOLD = "#d3a01d";
const LINE = "#eeeeee";
const MUTED = "#8a8a8a";
const INK = "#222";

const th = {
  padding: "8px 10px", borderBottom: `1px solid ${LINE}`, color: MUTED, fontSize: 11,
  fontWeight: 600, textAlign: "left", textTransform: "uppercase", letterSpacing: "0.04em",
  whiteSpace: "nowrap",
};
const td = { padding: "12px 10px", borderBottom: `1px solid ${LINE}`, verticalAlign: "top" };
const num = { textAlign: "right", whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" };

const S = {
  root: { color: INK, fontSize: 13, lineHeight: 1.45 },
  bar: { display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 },
  count: { color: MUTED, fontSize: 12 },
  table: { width: "100%", borderCollapse: "collapse" },
  th,
  thNum: { ...th, textAlign: "right" },
  thSr: { ...th, width: 32 },
  thName: { ...th, minWidth: 260 },
  td,
  tdMuted: { ...td, color: MUTED },
  tdCode: { ...td, fontWeight: 600, whiteSpace: "nowrap" },
  tdNum: { ...td, ...num },
  tdStrong: { ...td, ...num, fontWeight: 600 },
  name: { maxWidth: 460, textAlign: "left", textTransform: "none" },
  remarks: { marginTop: 4, color: MUTED, fontSize: 12 },
  img: { width: 40, height: 40, borderRadius: 6, objectFit: "cover" },
  totalCell: { ...td, borderBottom: 0, color: MUTED, textAlign: "right" },
  totalValue: { marginLeft: 16, color: INK, fontSize: 14, fontWeight: 700, fontVariantNumeric: "tabular-nums" },
  add: { display: "flex", flexWrap: "wrap", gap: 8, marginTop: 12 },
  addBtn: {
    display: "inline-flex", alignItems: "center", gap: 6, height: 40, padding: "0 14px",
    border: `1px solid ${GOLD}`, borderRadius: 8, background: GOLD, color: "#fff",
    font: "inherit", fontWeight: 600, cursor: "pointer",
  },
  addGhost: {
    display: "inline-flex", alignItems: "center", gap: 6, height: 40, padding: "0 14px",
    border: `1px solid ${LINE}`, borderRadius: 8, background: "#fff", color: INK,
    font: "inherit", fontWeight: 600, cursor: "pointer",
  },
  // column menu
  colWrap: { position: "relative" },
  colToggle: {
    display: "inline-flex", alignItems: "center", gap: 6, height: 30, padding: "0 10px",
    border: `1px solid ${LINE}`, borderRadius: 8, background: "#fff", color: MUTED,
    font: "inherit", fontSize: 12, cursor: "pointer",
  },
  colMenu: {
    position: "absolute", top: "calc(100% + 6px)", right: 0, zIndex: 20, minWidth: 190, padding: 6,
    border: `1px solid ${LINE}`, borderRadius: 10, background: "#fff",
    boxShadow: "0 8px 24px rgba(0,0,0,.08)",
  },
  colItem: {
    display: "flex", alignItems: "center", gap: 8, padding: "6px 8px", borderRadius: 6,
    fontSize: 13, cursor: "pointer", background: "#fff",
  },
  colCheck: { accentColor: GOLD },
};

// Hover effects done on the DOM node (no re-render), same pattern as the modals
const softOn = (e) => (e.currentTarget.style.background = "#fafafa");
const softOff = (e) => (e.currentTarget.style.background = "#fff");
const dimOn = (e) => (e.currentTarget.style.filter = "brightness(.95)");
const dimOff = (e) => (e.currentTarget.style.filter = "none");

/* ---------- Items list styles ----------
   Screen: a list that always fits its box, so there is no sideways scroll.
     wide box (900px+) -> one line per item
     tablet            -> item on top, all fields on one line below
     phone             -> item, then Qty + Disc, then prices, then the buttons
   It looks at the width of the box itself (container query), so a sidebar or page padding can't break it.
   Print: the normal table with every column. */
const CSS = `
.qtb-box { container-type:inline-size; width:100%; min-width:0; }
.qtb-list, .qtb-list * { box-sizing:border-box; }
.qtb-list { border:1px solid #e6e6e6; border-radius:10px; overflow:hidden; background:#fff; }
.qtb-head { display:none; }
.qtb-empty { padding:32px 12px; color:#777; text-align:center; }

/* phone layout (default) */
.qtb-row { display:flex; flex-wrap:wrap; align-items:flex-start; gap:10px 8px; padding:12px; border-top:1px solid #eee; }
.qtb-list > .qtb-row:first-child, .qtb-head + .qtb-row { border-top:0; }
.qtb-sr { flex:0 0 20px; color:#777; }
.qtb-img { flex:0 0 44px; }
.qtb-img:empty { display:none; }
.qtb-img img { display:block; width:44px; height:44px; border-radius:6px; object-fit:cover; }
.qtb-item { flex:1 1 0; min-width:0; padding:0; border:0; background:transparent; color:inherit; font:inherit; text-align:left; text-transform:none; white-space:normal; cursor:pointer; overflow-wrap:anywhere; }
.qtb-item span { display:block; }
.qtb-code { font-weight:700; }
.qtb-item:hover .qtb-code { color:#946c00; }
.qtb-meta { margin-top:3px; color:#707070; font-size:12px; }
.qtb-nums { order:3; flex:0 0 100%; display:flex; flex-wrap:wrap; gap:10px 12px; align-items:flex-end; }
.qtb-f { flex:1 1 auto; min-width:0; text-align:right; white-space:nowrap; font-variant-numeric:tabular-nums; }
.qtb-f::before { content:attr(data-label); display:block; margin-bottom:3px; color:#777; font-size:11.5px; font-weight:400; }
.qtb-f.qty, .qtb-f.disc { order:-1; flex:1 1 calc(50% - 6px); text-align:left; }
.qtb-f.mrp { text-align:left; }
.qtb-f.amt { font-weight:700; }
.qtb-step { display:flex; height:42px; border:1px solid #d5d5d5; border-radius:8px; overflow:hidden; background:#fff; }
.qtb-step:focus-within, .qtb-in:focus { outline:none; border-color:#d3a01d; box-shadow:0 0 0 2px rgba(211,160,29,.25); }
.qtb-step button { flex:0 0 42px; padding:0; border:0; background:#f6f6f6; color:#333; font-size:19px; line-height:1; cursor:pointer; touch-action:manipulation; }
.qtb-step button:hover:not(:disabled) { background:#f8edcc; }
.qtb-step button:disabled { color:#bbb; cursor:default; }
.qtb-step input { flex:1 1 0; width:0; min-width:0; padding:0; border:0; outline:none; background:transparent; color:#222; font-size:16px; text-align:center; }
.qtb-in { display:block; width:100%; height:42px; padding:0 4px; border:1px solid #d5d5d5; border-radius:8px; background:#fff; color:#222; font-size:16px; text-align:center; }
.qtb-in:disabled { background:#f4f4f4; color:#888; }
.qtb-in { appearance:textfield; -moz-appearance:textfield; }
.qtb-in::-webkit-inner-spin-button, .qtb-in::-webkit-outer-spin-button { -webkit-appearance:none; margin:0; }
.qtb-acts { order:4; flex:0 0 100%; display:flex; gap:8px; }
.qtb-act { display:inline-flex; flex:1 1 0; align-items:center; justify-content:center; gap:6px; height:40px; padding:0; border:1px solid #e6e6e6; border-radius:8px; background:#fff; color:#666; font:inherit; font-size:12.5px; cursor:pointer; touch-action:manipulation; }
.qtb-act:hover { background:#fbf5e9; color:#946c00; }
.qtb-act.del:hover { background:#fdecec; color:#c0392b; }
.qtb-total { display:flex; justify-content:flex-end; align-items:baseline; gap:16px; padding:12px; border-top:1px solid #e6e6e6; background:#faf8f2; color:#666; }
.qtb-total b { color:#222; font-size:15px; font-variant-numeric:tabular-nums; }

/* tablet: buttons at the top right, all fields on one line under the item */
@container (min-width:480px) {
  .qtb-acts { order:2; flex:0 0 auto; gap:0; margin:-6px -6px 0 0; }
  .qtb-act { flex:0 0 40px; border:0; background:transparent; }
  .qtb-act span { display:none; }
  .qtb-nums { flex-wrap:nowrap; padding-left:28px; }
  .qtb-f.mrp, .qtb-f.net, .qtb-f.amt { flex:1 1 0; padding-bottom:12px; text-align:right; }
  .qtb-f.mrp::before, .qtb-f.net::before, .qtb-f.amt::before { margin-bottom:14px; }
  .qtb-f.qty { flex:0 0 128px; }
  .qtb-f.disc { flex:0 0 72px; }
}

/* wide: one line per item, with column headings */
@container (min-width:900px) {
  .qtb-head, .qtb-row { display:flex; flex-wrap:nowrap; align-items:center; gap:10px; padding:10px 12px; }
  .qtb-head { background:#faf8f2; color:#666; font-size:12px; font-weight:700; }
  .qtb-head + .qtb-row { border-top:1px solid #e6e6e6; }
  .qtb-img:empty { display:block; }
  .qtb-nums { display:contents; }
  .qtb-f, .qtb-f.mrp, .qtb-f.net, .qtb-f.amt { order:3; padding:0; text-align:right; }
  .qtb-f::before { display:none !important; }
  .qtb-f.mrp { flex:0 0 70px; }
  .qtb-f.qty { order:3; flex:0 0 112px; text-align:center; }
  .qtb-f.disc { order:3; flex:0 0 62px; text-align:center; }
  .qtb-f.net { flex:0 0 82px; }
  .qtb-f.amt { flex:0 0 96px; }
  .qtb-acts { order:4; flex:0 0 96px; margin:0; }
  .qtb-act { flex:0 0 32px; height:36px; }
  .qtb-step, .qtb-in { height:36px; }
  .qtb-step button { flex-basis:32px; }
  .qtb-step input, .qtb-in { font-size:14px; }
  .qtb-total { padding-right:118px; }
}
/* touch screens: keep 16px text so iPad / iPhone don't zoom in when a box is tapped */
@media (pointer:coarse) {
  .qtb-list .qtb-step input, .qtb-list .qtb-in { font-size:16px; }
  .qtb-list .qtb-step, .qtb-list .qtb-in, .qtb-list .qtb-act { height:42px; }
}

.qtb-print { display:none; }
@media print {
  .qtb-box { display:none !important; }
  .qtb-print { display:block !important; }
}
`;

/* ---------- Specs from the item name -> DB columns (cct, beamangle, cri, cutoutdia, lumens) ---------- */

/** Read CCT, beam angle, CRI, cut-out and lumens out of an item name like:
 * "LEDLUM 7W concealed down light – white/black finish, available in 3000K / 4000K / 6000K,
 *  100° beam, 80lm/w output, CRI >90, IP54 rated, size Ø80x72 mm, cut-out Ø75 mm"   */
const specsFromName = (name) => {
  const s = String(name || "");
  const pick = (re) => (s.match(re)?.[1] || "").trim();
  const cct =
    pick(/(tunable\s+\d{4}K\s*[–-]\s*\d{4}K)/i) ||
    pick(/available in\s+(\d{4}K(?:\s*\/\s*\d{4}K)+)/i) ||
    pick(/\b(\d{4}K)\s+(?:warm|neutral|natural|cool)\s+white/i);
  return {
    cct,
    beamangle: pick(/,\s*([^,]*?[°º][^,]*?)\s+beam\b/i),
    cri: pick(/\bCRI\s*([>≥<]?\s*\d+)/i).replace(/\s+/g, ""),
    cutoutdia: pick(/cut-out\s+([^,]+?)(?:\s*mm)?\s*(?:,|$)/i),
    lumens: pick(/,\s*([^,]*?lm(?:\s*\/\s*w|\s*per\s*LED)?)\s+output/i),
  };
};

/** Fill only the spec fields that are still empty on a row. */
const withSpecs = (row) => {
  const f = specsFromName(row.itemName);
  return {
    ...row,
    cct: row.cct || f.cct,
    beamangle: row.beamangle || f.beamangle,
    cri: row.cri || f.cri,
    cutoutdia: row.cutoutdia || f.cutoutdia,
    lumens: row.lumens || f.lumens,
  };
};

/* ---------- Small helpers (UI only) ---------- */

const money = (v) =>
  (Number(v) || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/** Image paths: full URLs (https://api.panvic.in/uploads/...) are used as-is,
 *  old relative paths (/uploads/...) get the API base URL in front. */
const imgSrc = (src, base = "") => {
  const v = String(src || "").trim();
  if (!v) return "";
  if (/^(https?:)?\/\//i.test(v) || v.startsWith("data:") || v.startsWith("blob:")) return v;
  return `${base || ""}${v.startsWith("/") ? "" : "/"}${v}`;
};
const plain = (v) => (Number(v) || 0).toLocaleString("en-IN");

/** Always a free id, also after rows were deleted (used as the React key) */
const nextId = (list) => Math.max(0, ...list.map((r) => Number(r.id) || 0)) + 1;

const COLUMN_LABELS = {
  Image: "Image",
  customerCode: "Customer code",
  customerDescription: "Customer description",
  ItemCode: "Item code",
  Brand: "Brand",
  MRP: "MRP",
  Qty: "Qty",
  Dist: "Discount",
  NetPrice: "Net price",
  Amount: "Amount",
};

const Icon = ({ d }) => (
  <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);
const ICON = {
  edit: "M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4",
  custom: "M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z",
  trash: "M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3",
  plus: "M12 5v14M5 12h14",
  columns: "M4 5h16v14H4zM10 5v14M16 5v14",
};

/* Compact "Columns" dropdown — replaces the big row of checkbox buttons */
const ColumnMenu = ({ columns, onChange }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  return (
    <div className="no-print" style={S.colWrap} ref={ref}>
      <button type="button" style={{ ...S.colToggle, color: open ? INK : MUTED }} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <Icon d={ICON.columns} /> Columns
      </button>
      {open && (
        <div style={S.colMenu} role="menu">
          {Object.keys(COLUMN_LABELS).map((key) => (
            <label key={key} style={S.colItem} onMouseOver={softOn} onMouseOut={softOff}>
              <input
                type="checkbox"
                style={S.colCheck}
                checked={!!columns[key]}
                onChange={() => onChange({ ...columns, [key]: !columns[key] })}
              />
              {COLUMN_LABELS[key]}
            </label>
          ))}
        </div>
      )}
    </div>
  );
};

/* ================================================================== */

const QuotationTable = ({
  items = [],
  onTotalAmountChange,
  onClose,
  onRowsChange,
}) => {
  const [rows, setRows] = useState([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showCusAddModal, setShowCusAddModal] = useState(false);
  const [productList, setProductList] = useState([]);
  const [columns, setColumns] = useState({
    customerCode: false,
    customerDescription: false,
    Image: true,
    ItemCode: true,
    Brand: true,
    MRP: true,
    Qty: true,
    Dist: true,
    Price: true,
    NetPrice: true,
    Amount: true,
  });
  const [editRowIndex, setEditRowIndex] = useState(null);
  const API_URL = process.env.NEXT_PUBLIC_API_URL;
  const [newRow, setNewRow] = useState({
    customerCode: "",
    customerDescription: "",
    itemCode: "",
    itemName: "",
    cus_itemcode: "",
    cus_itemname: "",
    brand: "",
    qty: "",
    unit: "",
    mrp: "",
    discount: "",
    amount: "",
    netPrice: "",
    image: "",
    remarks: "",
    cus_customercode: "",
    cus_customerdescription: "",
    cus_qty: "",
    cus_brand: "",
    cus_unit: "",
    cus_mrp: "",
    cus_discount: "",
    cus_netprice: "",
    cus_image: "",
    cus_remarks: "",
    cct: "",
    cctOptions: "",
    beamangle: "",
    cri: "",
    cutoutdia: "",
    lumens: "",
  });

  const inputRefs = {
    customerCode: useRef(null),
    customerDescription: useRef(null),
    itemCode: useRef(null),
    itemName: useRef(null),
    qty: useRef(null),
    brand: useRef(null),
    unit: useRef(null),
    mrp: useRef(null),
    discount: useRef(null),
    netPrice: useRef(null),
    remarks: useRef(null),
    cus_customercode: useRef(null),
    cus_customerdescription: useRef(null),
    cus_itemcode: useRef(null),
    cus_itemname: useRef(null),
    cus_qty: useRef(null),
    cus_brand: useRef(null),
    cus_unit: useRef(null),
    cus_mrp: useRef(null),
    cus_discount: useRef(null),
    cus_netprice: useRef(null),
    cus_image: useRef(null),
    cus_remarks: useRef(null),
    cct: useRef(null),
  };

  const roundRupee = (value) => {
    const rupees = Math.floor(value);
    const paise = value - rupees;
    return paise >= 0.5 ? rupees + 1 : rupees;
  };

  /* ---------- Helpers ---------- */
  const calculateDiscount = (mrp, netPrice) => {
    const mrpValue = Number(mrp) || 0;
    const netValue = Number(netPrice) || 0;
    if (!mrpValue) return 0;
    return +(((mrpValue - netValue) / mrpValue) * 100).toFixed(2);
  };

  const calculateNetPrice = (mrp, discount) => {
    const mrpValue = Number(mrp) || 0;
    const discValue = Number(discount) || 0;
    const value = mrpValue * (1 - discValue / 100);
    return roundRupee(value);
  };

  const calculateAmount = (qty, netPrice) => {
    const qtyValue = Number(qty) || 0;
    const netValue = Number(netPrice) || 0;
    return roundRupee(qtyValue * netValue);
  };

  /* ---------- Effects ---------- */
  // Saved items are copied in once only, so deleting the last row doesn't bring them all back
  const itemsLoaded = useRef(false);
  useEffect(() => {
    if (items.length > 0 && !itemsLoaded.current) {
      itemsLoaded.current = true;
      setRows(
        items.map((item, index) => {
          const mrp = Number(item.mrp) || 0;
          const net = Number(item.netPrice) || 0;
          const discount = item.discount !== undefined
            ? Number(item.discount)
            : calculateDiscount(mrp, net);
          return {
            id: index + 1,
            customerCode: item.customerCode || "",
            customerDescription: item.customerDescription || "",
            itemCode: item.itemCode || "",
            itemName: item.itemName || "",
            brand: item.brand || "",
            qty: Number(item.qty) || 0,
            unit: item.unit || "Piece",
            mrp,
            discount,
            netPrice: net || calculateNetPrice(mrp, discount),
            amount: calculateAmount(item.qty, net || calculateNetPrice(mrp, discount)),
            image: item.image || "",
            remarks: item.remarks || "",
            cct: item.cct || "",
            cctOptions: item.cctOptions || "",
            beamangle: item.beamangle || "",
            cri: item.cri || "",
            cutoutdia: item.cutoutdia || "",
            lumens: item.lumens || "",
          };
        }).map(withSpecs)
      );
    }
  }, [items]);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const response = await fetch(`${API_URL}/products/`);
        if (!response.ok) throw new Error("Failed to fetch products");
        const data = await response.json();
        const updatedData = data.map((item) => ({
          ...item,
          unit: item.unit || "Piece",
          itemname: item.itemname,
          itemcode: item.itemcode || "",
          brand: item.brand || "",
          price: item.price || "",
          thumbnail: item.thumbnail || "",
        }));
        setProductList(updatedData);
      } catch (err) {
        console.error("Error fetching products:", err);
      }
    };
    fetchProducts();
  }, []);

  const totalAmount = rows.reduce(
    (sum, row) => sum + (Number(row.amount) || 0),
    0
  );

  useEffect(() => {
    if (onRowsChange) onRowsChange(rows);
    if (onTotalAmountChange) onTotalAmountChange(totalAmount);
  }, [rows, onRowsChange, onTotalAmountChange, totalAmount]);

  /* ---------- Handlers ---------- */
  const filterProducts = (field, value, products) =>
    products.filter((product) =>
      field === "itemCode"
        ? product.itemcode.toLowerCase().includes(value.toLowerCase())
        : product.itemname.toLowerCase().includes(value.toLowerCase())
    );

  const resetNewRow = () => {
    setNewRow({
      customerCode: "",
      customerDescription: "",
      itemCode: "",
      itemName: "",
      cus_itemcode: "",
      cus_itemname: "",
      brand: "",
      qty: "",
      unit: "",
      mrp: "",
      discount: "",
      amount: "",
      netPrice: "",
      image: "",
      remarks: "",
      cus_customercode: "",
      cus_customerdescription: "",
      cus_qty: "",
      cus_brand: "",
      cus_unit: "",
      cus_mrp: "",
      cus_discount: "",
      cus_netprice: "",
      cus_image: "",
      cus_remarks: "",
      cct: "",
      cctOptions: "",
      beamangle: "",
      cri: "",
      cutoutdia: "",
      lumens: "",
    });
  };

  const handleFieldChange = (field, value) => {
    setNewRow((prev) => {
      const next = { ...prev, [field]: value };
      const mrp = Number(next.mrp);
      const net = Number(next.netPrice);
      const disc = Number(next.discount);
      const qty = Number(next.qty);

      if (["mrp", "netPrice"].includes(field)) {
        next.discount = calculateDiscount(mrp, net);
        next.amount = calculateAmount(qty, net);
      }
      if (field === "discount") {
        const computedNet = calculateNetPrice(mrp, disc);
        next.netPrice = computedNet;
        next.amount = calculateAmount(qty, computedNet);
      }
      if (field === "qty") {
        next.amount = calculateAmount(qty, net);
      }
      return next;
    });
  };

  // The modal passes the finished row; withSpecs() fills cct/beam/cri/cut-out/lumens from the name.
  // Called with no argument (Enter key), it falls back to the current newRow.
  const handleAddRow = (rowFromModal) => {
    const src = rowFromModal && typeof rowFromModal === "object" && rowFromModal.itemCode ? rowFromModal : newRow;
    const { itemCode, itemName, qty, mrp, netPrice, discount } = src;
    if (!itemCode || !itemName || !qty || !netPrice) {
      alert("Please fill in all required fields (Item Code, Item Name, Qty, Net Price).");
      return;
    }

    const parsedMrp = Number(mrp);
    const parsedNet = Number(netPrice);
    const parsedDisc = discount === "" ? calculateDiscount(parsedMrp, parsedNet) : Number(discount);
    const amount = calculateAmount(Number(qty), parsedNet);

    const payload = withSpecs({
      ...src,
      mrp: parsedMrp,
      netPrice: parsedNet,
      discount: parsedDisc,
      amount,
      qty: Number(qty),
      unit: src.unit || "Piece",
    });

    if (editRowIndex !== null) {
      setRows((prev) =>
        prev.map((row, i) => (i === editRowIndex ? { ...row, ...payload } : row))
      );
      setEditRowIndex(null);
    } else {
      setRows((prev) => [...prev, { ...payload, id: nextId(prev) }]);
    }

    resetNewRow();
    setShowAddModal(false);
  };

  const submitCustomRowToDB = async (rowData) => {
    try {
      const result = { id: Date.now() }; // Mock response
      return result;
    } catch (error) {
      console.error("Error saving custom item:", error);
      alert("Failed to save custom item. Please try again.");
      return null;
    }
  };

  const handleSubmitCustomRow = async (rowData, editIndex) => {
    const qty = Number(rowData.cus_qty);
    const mrp = Number(rowData.cus_mrp);
    const net = Number(rowData.cus_netprice);
    const discount =
      rowData.cus_discount === ""
        ? calculateDiscount(mrp, net)
        : Number(rowData.cus_discount);
    const amount = calculateAmount(qty, net);

    const savedItem = await submitCustomRowToDB(rowData);
    if (!savedItem) return;

    const newRowData = {
      id: editIndex !== null ? rows[editIndex].id : nextId(rows),
      customerCode: rowData.cus_customercode || "",
      customerDescription: rowData.cus_customerdescription || "",
      itemCode: rowData.cus_itemcode || "",
      itemName: rowData.cus_itemname || "",
      brand: rowData.cus_brand || "",
      qty,
      unit: rowData.cus_unit || "Piece",
      mrp,
      discount,
      netPrice: net,
      amount,
      image: rowData.cus_image || "",
      remarks: rowData.cus_remarks || "",
    };
    Object.assign(newRowData, withSpecs(newRowData));

    if (editIndex !== null) {
      setRows((prev) =>
        prev.map((row, i) => (i === editIndex ? newRowData : row))
      );
      setEditRowIndex(null);
    } else {
      setRows((prev) => [...prev, newRowData]);
    }
    resetNewRow();
    setShowCusAddModal(false);
  };

  const handleKeyDown = (e, nextField) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (nextField && inputRefs[nextField]?.current) {
        inputRefs[nextField].current.focus();
      } else {
        if (showAddModal) handleAddRow();
        else if (showCusAddModal) handleSubmitCustomRow(newRow, editRowIndex);
      }
    }
  };

  const handleColumnVisibilityChange = (updatedColumns) => {
    setColumns(updatedColumns);
  };

  const fillFromRow = (row) => ({
    ...newRow,
    customerCode: row.customerCode || "",
    customerDescription: row.customerDescription || "",
    itemCode: row.itemCode || "",
    itemName: row.itemName || "",
    brand: row.brand || "",
    qty: row.qty || "",
    unit: row.unit || "Piece",
    mrp: row.mrp || "",
    discount: row.discount || "",
    amount: row.amount || "",
    netPrice: row.netPrice || "",
    image: row.image || "",
    remarks: row.remarks || "",
    cus_customercode: row.customerCode || "",
    cus_customerdescription: row.customerDescription || "",
    cus_itemcode: row.itemCode || "",
    cus_itemname: row.itemName || "",
    cus_qty: row.qty || "",
    cus_brand: row.brand || "",
    cus_unit: row.unit || "Piece",
    cus_mrp: row.mrp || "",
    cus_discount: row.discount || "",
    cus_netprice: row.netPrice || "",
    cus_image: row.image || "",
    cus_remarks: row.remarks || "",
    cct: row.cct || "",
    cctOptions: row.cctOptions || "",
    beamangle: row.beamangle || "",
    cri: row.cri || "",
    cutoutdia: row.cutoutdia || "",
    lumens: row.lumens || "",
  });

  const handleEditRow = (index) => {
    setNewRow(fillFromRow(rows[index]));
    setEditRowIndex(index);
    setShowAddModal(true);
  };

  const handleEditCustomRow = (index) => {
    setNewRow(fillFromRow(rows[index]));
    setEditRowIndex(index);
    setShowCusAddModal(true);
  };

  // Always start from an empty form: a cancelled edit must not turn "Add" into "overwrite that row"
  const openAdd = (open) => {
    resetNewRow();
    setEditRowIndex(null);
    open(true);
  };

  /* Qty / Disc % typed right in the list (same maths as the modal) */
  const setQty = (index, value) =>
    setRows((prev) => prev.map((r, i) =>
      i === index ? { ...r, qty: value, amount: calculateAmount(value, r.netPrice) } : r));

  const setDiscount = (index, value) => {
    const discount = Number(value) > 100 ? 100 : Number(value) < 0 ? 0 : value;
    setRows((prev) => prev.map((r, i) => {
      if (i !== index) return r;
      const netPrice = calculateNetPrice(r.mrp, discount);
      return { ...r, discount, netPrice, amount: calculateAmount(r.qty, netPrice) };
    }));
  };
  const selectAll = (e) => e.target.select();

  const handleDeleteRow = (index) => {
    if (!window.confirm("Delete this item?")) return;
    setRows((prevRows) => prevRows.filter((_, i) => i !== index));
  };

  // remarks can come back as 0 / "0" from the API — don't print it
  const hasRemarks = (r) => r && String(r).trim() !== "" && String(r).trim() !== "0";

  /* ---------- JSX ---------- */
  return (
    <section style={S.root}>
      <style>{CSS}</style>

      <div className="no-print" style={S.bar}>
        <span style={S.count}>
          {rows.length} {rows.length === 1 ? "item" : "items"}
        </span>
        <ColumnMenu columns={columns} onChange={handleColumnVisibilityChange} />
      </div>

      {/* ---------- screen: editable list, never scrolls sideways ---------- */}
      <div className="qtb-box no-print">
        <div className="qtb-list">
          {rows.length === 0 && <div className="qtb-empty">No items yet — add your first product below.</div>}
          {rows.length > 0 && (
            <div className="qtb-head" aria-hidden="true">
              <span className="qtb-sr">#</span>
              {columns.Image && <span className="qtb-img" />}
              <span className="qtb-item" style={{ cursor: "default" }}>Item</span>
              {columns.MRP && <span className="qtb-f mrp">MRP</span>}
              {columns.Qty && <span className="qtb-f qty">Qty</span>}
              {columns.Dist && <span className="qtb-f disc">Disc %</span>}
              {columns.NetPrice && <span className="qtb-f net">Net price</span>}
              {columns.Amount && <span className="qtb-f amt">Amount</span>}
              <span className="qtb-acts" />
            </div>
          )}

          {rows.map((row, index) => {
            const qty = Number(row.qty) || 0;
            const hasMrp = Number(row.mrp) > 0;
            const meta = [
              columns.Brand && row.brand,
              row.unit,
              columns.customerCode && row.customerCode && `Cust code: ${row.customerCode}`,
              columns.customerDescription && row.customerDescription,
            ].filter(Boolean).join(" · ");
            return (
              <div className="qtb-row" key={row.id}>
                <span className="qtb-sr">{index + 1}</span>
                {columns.Image && (
                  <span className="qtb-img">
                    {row.image && (
                      <img src={imgSrc(row.image, API_URL)} alt="" loading="lazy"
                        onError={(e) => (e.currentTarget.style.display = "none")} />
                    )}
                  </span>
                )}

                <button type="button" className="qtb-item" onClick={() => handleEditRow(index)} title="Edit item">
                  {columns.ItemCode && <span className="qtb-code">{row.itemCode}</span>}
                  <span>{row.itemName}</span>
                  {meta && <span className="qtb-meta">{meta}</span>}
                  {row.cct && CCT_MAP[String(row.itemCode).toUpperCase()] && <span className="qtb-meta">CCT: {row.cct}</span>}
                  {hasRemarks(row.remarks) && <span className="qtb-meta">{row.remarks}</span>}
                </button>

                <div className="qtb-nums">
                  {columns.MRP && <div className="qtb-f mrp" data-label="MRP">{plain(row.mrp)}</div>}
                  {columns.Qty && (
                    <div className="qtb-f qty" data-label="Qty">
                      <div className="qtb-step">
                        <button type="button" disabled={qty <= 1} aria-label={`Less ${row.itemCode}`}
                          onClick={() => setQty(index, Math.max(1, qty - 1))}>−</button>
                        {/* whole numbers only; an empty box goes back to 1 */}
                        <input type="text" inputMode="numeric" value={row.qty} aria-label="Quantity"
                          onFocus={selectAll}
                          onChange={(e) => setQty(index, e.target.value.replace(/\D/g, ""))}
                          onBlur={() => qty < 1 && setQty(index, 1)} />
                        <button type="button" aria-label={`More ${row.itemCode}`}
                          onClick={() => setQty(index, qty + 1)}>+</button>
                      </div>
                    </div>
                  )}
                  {columns.Dist && (
                    <div className="qtb-f disc" data-label="Disc %">
                      <input className="qtb-in" type="number" inputMode="decimal" min="0" max="100" step="any"
                        value={row.discount} disabled={!hasMrp} aria-label="Discount %"
                        title={hasMrp ? "" : "No MRP — use Edit to change the net price"}
                        onFocus={selectAll} onWheel={(e) => e.currentTarget.blur()}
                        onChange={(e) => setDiscount(index, e.target.value)} />
                    </div>
                  )}
                  {columns.NetPrice && <div className="qtb-f net" data-label="Net price">{money(row.netPrice)}</div>}
                  {columns.Amount && <div className="qtb-f amt" data-label="Amount">{money(row.amount)}</div>}
                </div>

                <div className="qtb-acts">
                  <button type="button" className="qtb-act" onClick={() => handleEditRow(index)} aria-label="Edit" title="Edit">
                    <Icon d={ICON.edit} /> <span>Edit</span>
                  </button>
                  <button type="button" className="qtb-act" onClick={() => handleEditCustomRow(index)} aria-label="Edit as custom" title="Edit as custom">
                    <Icon d={ICON.custom} /> <span>Custom</span>
                  </button>
                  <button type="button" className="qtb-act del" onClick={() => handleDeleteRow(index)} aria-label="Delete" title="Delete">
                    <Icon d={ICON.trash} /> <span>Delete</span>
                  </button>
                </div>
              </div>
            );
          })}

          {rows.length > 0 && columns.Amount && (
            <div className="qtb-total">Subtotal <b>₹{money(totalAmount)}</b></div>
          )}
        </div>
      </div>

      {/* ---------- print only: the full table with every column ---------- */}
      <div className="qtb-print">
        <table style={S.table}>
          <thead>
            <tr>
              <th style={S.thSr}>#</th>
              {columns.Image && <th style={S.th}>Image</th>}
              {columns.customerCode && <th style={S.th}>Cust code</th>}
              {columns.customerDescription && <th style={S.th}>Cust desc</th>}
              {columns.ItemCode && <th style={S.th}>Item code</th>}
              <th style={S.thName}>Item name</th>
              {columns.Brand && <th style={S.th}>Brand</th>}
              <th style={S.th}>Unit</th>
              {columns.MRP && <th style={S.thNum}>MRP</th>}
              {columns.Qty && <th style={S.thNum}>Qty</th>}
              {columns.Dist && <th style={S.thNum}>Disc %</th>}
              {columns.NetPrice && <th style={S.thNum}>Net price</th>}
              {columns.Amount && <th style={S.thNum}>Amount</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={row.id}>
                <td style={S.tdMuted}>{index + 1}</td>
                {columns.Image && (
                  <td style={S.td}>
                    {row.image && (
                      <img
                        src={imgSrc(row.image, API_URL)}
                        alt=""
                        style={S.img}
                        onError={(e) => (e.currentTarget.style.display = "none")}
                      />
                    )}
                  </td>
                )}
                {columns.customerCode && <td style={S.td}>{row.customerCode}</td>}
                {columns.customerDescription && <td style={S.td}>{row.customerDescription}</td>}
                {columns.ItemCode && <td style={S.tdCode}>{row.itemCode}</td>}
                <td style={S.td}>
                  <div style={S.name}>{row.itemName}</div>
                  {row.cct && CCT_MAP[String(row.itemCode).toUpperCase()] && (
                    <div style={S.remarks}>CCT: {row.cct}</div>
                  )}
                  {hasRemarks(row.remarks) && <div style={S.remarks}>{row.remarks}</div>}
                </td>
                {columns.Brand && <td style={S.tdMuted}>{row.brand}</td>}
                <td style={S.tdMuted}>{row.unit}</td>
                {columns.MRP && <td style={S.tdNum}>{plain(row.mrp)}</td>}
                {columns.Qty && <td style={S.tdNum}>{row.qty}</td>}
                {columns.Dist && <td style={S.tdNum}>{row.discount}</td>}
                {columns.NetPrice && <td style={S.tdNum}>{money(row.netPrice)}</td>}
                {columns.Amount && <td style={S.tdStrong}>{money(row.amount)}</td>}
              </tr>
            ))}
          </tbody>
          {rows.length > 0 && columns.Amount && (
            <tfoot>
              <tr>
                <td style={S.totalCell} colSpan={20}>
                  Subtotal <span style={S.totalValue}>₹{money(totalAmount)}</span>
                </td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      <div className="no-print" style={S.add}>
        <button type="button" style={S.addBtn} onMouseOver={dimOn} onMouseOut={dimOff} onClick={() => openAdd(setShowAddModal)}>
          <Icon d={ICON.plus} /> Add product
        </button>
        <button type="button" style={S.addGhost} onMouseOver={softOn} onMouseOut={softOff} onClick={() => openAdd(setShowCusAddModal)}>
          <Icon d={ICON.plus} /> Custom item
        </button>
      </div>

      <AddProductModal
        showAddModal={showAddModal}
        setShowAddModal={setShowAddModal}
        newRow={newRow}
        setNewRow={setNewRow}
        handleFieldChange={handleFieldChange}
        handleKeyDown={handleKeyDown}
        inputRefs={inputRefs}
        editRowIndex={editRowIndex}
        handleAddRow={handleAddRow}
        products={productList}
        filterProducts={filterProducts}
      />

      <CustomAddModal
        showCusAddModal={showCusAddModal}
        setShowCusAddModal={setShowCusAddModal}
        newRow={newRow}
        setCustomNewRow={setNewRow}
        handleFieldChange={handleFieldChange}
        handleKeyDown={handleKeyDown}
        inputRefs={inputRefs}
        editRowIndex={editRowIndex}
        handleSubmitCustomRow={handleSubmitCustomRow}
      />
    </section>
  );
};

QuotationTable.propTypes = {
  items: PropTypes.array,
  onTotalAmountChange: PropTypes.func,
  onClose: PropTypes.func.isRequired,
  onRowsChange: PropTypes.func,
};

export default QuotationTable;