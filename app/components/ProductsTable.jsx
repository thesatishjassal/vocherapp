"use client";
import { useEffect, useMemo, useState } from "react";

/* Products are loaded from the static file /public/data/ledlum-products.json
   (served by Next.js at /data/ledlum-products.json). This list is read-only:
   to change a product, edit the JSON file and redeploy. */
const DATA_URL = "/data/ledlum-products.json";
const PER_PAGE = 25;

const COLUMNS = [
  { key: "itemname", label: "Product", sortable: true },
  { key: "category", label: "Category", sortable: true },
  { key: "brand", label: "Brand", sortable: true },
  { key: "specs", label: "Specs" },
  { key: "price", label: "DP Price", sortable: true, align: "end" },
  { key: "go", label: "" },
];

/* JSON row -> the shape this table uses */
const normalize = (r, i) => ({
  id: i + 1,                                  // item codes are not always unique, so the row number is the id
  itemcode: r.itemcode || "",
  itemname: r.product_name || "",
  thumbnail: r.images || "",                  // already a full URL (or empty)
  brand: r.brand || "",
  model: r.model || "",
  category: r.category || "",
  subcategory: r.sub_category || "",
  watt: r.watts || "",
  material: r.material || "",
  size: r.dimension || "",
  cutoutdia: r.cutout_size || "",
  color: r.body_color || "",
  cct: r.cct || "",
  beamangle: r.beam_angle || "",
  ip_rating: r.ip_rating || "",
  lumens: r.luminous || "",
  cri: r.cri || "",
  price: r.price_dp == null ? null : Number(r.price_dp),
  unit: r.unit || "",
  _s: [r.itemcode, r.product_name, r.brand, r.model, r.category, r.sub_category, r.watts, r.cct]
    .filter(Boolean).join(" ").toLowerCase(),
});

const cap = (s) => (s ? s.replace(/\b\w/g, (c) => c.toUpperCase()) : s);
const money = (n) => (n == null || n === 0 ? "—" : `₹${n.toLocaleString("en-IN")}`);

const ProductsTable = () => {
  const [products, setProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterCategory, setFilterCategory] = useState("");
  const [filterSub, setFilterSub] = useState("");
  const [filterBrand, setFilterBrand] = useState("");
  const [showNoImageOnly, setShowNoImageOnly] = useState(false);
  const [showNullOrZeroMRP, setShowNullOrZeroMRP] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [sortColumn, setSortColumn] = useState(null);
  const [sortOrder, setSortOrder] = useState("asc");

  const fetchProducts = async () => {
    setIsLoading(true);
    setLoadError("");
    try {
      const res = await fetch(DATA_URL);
      if (!res.ok) throw new Error(`Could not load ${DATA_URL} (${res.status})`);
      const data = await res.json();
      setProducts(Array.isArray(data) ? data.map(normalize) : []);
    } catch (error) {
      console.error("Error loading products:", error);
      setLoadError(error.message || "Could not load products");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { fetchProducts(); }, []);

  // Esc closes the details popup
  useEffect(() => {
    if (!selectedProduct) return;
    const onKey = (e) => { if (e.key === "Escape") setSelectedProduct(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedProduct]);

  // Any filter or sort change goes back to page 1
  useEffect(() => { setCurrentPage(1); },
    [searchQuery, filterCategory, filterSub, filterBrand, showNoImageOnly, showNullOrZeroMRP, sortColumn, sortOrder]);

  const handleSort = (column) => {
    if (sortColumn === column) setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    else { setSortColumn(column); setSortOrder("asc"); }
  };

  /* ---------- filters + sorting ---------- */
  const filteredProducts = useMemo(() => {
    const words = searchQuery.trim().toLowerCase().split(/\s+/).filter(Boolean);
    let list = products.filter((p) => {
      if (words.length && !words.every((w) => p._s.includes(w))) return false;
      if (filterCategory && p.category !== filterCategory) return false;
      if (filterSub && p.subcategory !== filterSub) return false;
      if (filterBrand && p.brand !== filterBrand) return false;
      if (showNoImageOnly && p.thumbnail) return false;
      if (showNullOrZeroMRP && !(p.price == null || p.price === 0)) return false;
      return true;
    });
    if (sortColumn) {
      const dir = sortOrder === "asc" ? 1 : -1;
      list = [...list].sort((a, b) =>
        sortColumn === "price"
          ? ((a.price || 0) - (b.price || 0)) * dir
          : String(a[sortColumn] || "").localeCompare(String(b[sortColumn] || ""), undefined, { numeric: true }) * dir
      );
    }
    return list;
  }, [products, searchQuery, filterCategory, filterSub, filterBrand, showNoImageOnly, showNullOrZeroMRP, sortColumn, sortOrder]);

  const sortedUnique = (arr) => Array.from(new Set(arr.filter(Boolean))).sort((a, b) => a.localeCompare(b));
  const categories = useMemo(() => sortedUnique(products.map((p) => p.category)), [products]);
  const brands = useMemo(() => sortedUnique(products.map((p) => p.brand)), [products]);
  const subcategories = useMemo(
    () => sortedUnique(products.filter((p) => !filterCategory || p.category === filterCategory).map((p) => p.subcategory)),
    [products, filterCategory]
  );
  const imagesCount = useMemo(() => products.filter((p) => p.thumbnail).length, [products]);

  /* ---------- pagination ---------- */
  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PER_PAGE));
  const page = Math.min(currentPage, totalPages);
  const paginatedProducts = filteredProducts.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  const handlePageChange = (p) => {
    setCurrentPage(Math.min(Math.max(1, p), totalPages));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const renderPageNumbers = () => {
    const maxPagesToShow = 5;
    const pages = [];
    let startPage = Math.max(1, page - Math.floor(maxPagesToShow / 2));
    const endPage = Math.min(totalPages, startPage + maxPagesToShow - 1);
    if (endPage === totalPages) startPage = Math.max(1, endPage - maxPagesToShow + 1);
    if (startPage > 1) pages.push(<span key="e1" className="pt-ellipsis">…</span>);
    for (let p = startPage; p <= endPage; p++) {
      pages.push(
        <button key={p} className={`pt-page ${page === p ? "active" : ""}`} onClick={() => handlePageChange(p)}
          aria-label={`Page ${p}`} aria-current={page === p ? "page" : undefined}>
          {p}
        </button>
      );
    }
    if (endPage < totalPages) pages.push(<span key="e2" className="pt-ellipsis">…</span>);
    return pages;
  };

  /* ---------- CSV export (WooCommerce format, current filter) ---------- */
  const exportToCSV = () => {
    const headers = [
      "SKU", "Name", "Type", "Published", "Is featured?", "Visibility in catalog", "Short description", "Description",
      "Regular price", "Sale price", "Stock", "Categories", "Images", "Attributes",
      "Meta: unit", "Meta: size", "Meta: color", "Meta: model", "Meta: brand", "Meta: watts", "Meta: cct",
    ];
    const rows = filteredProducts.map((p) => [
      p.itemcode, p.itemname, "simple", 1, 0, "visible", "", "",
      p.price ?? "", "", "", `${cap(p.category)}${p.subcategory ? `>${cap(p.subcategory)}` : ""}`, p.thumbnail,
      [
        `name:Size|value:${p.size}|visible:1`,
        `name:Color|value:${p.color}|visible:1`,
        `name:Model|value:${p.model}|visible:1`,
        `name:Brand|value:${p.brand}|visible:1`,
      ].join("~"),
      p.unit, p.size, p.color, p.model, p.brand, p.watt, p.cct,
    ]);
    const cell = (c) => {
      const s = c == null ? "" : String(c);
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const csv = "﻿" + [headers, ...rows].map((r) => r.map(cell).join(",")).join("\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    link.download = "ledlum_products_export.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const detailFields = selectedProduct
    ? [
        ["Item Code", selectedProduct.itemcode],
        ["Brand", selectedProduct.brand],
        ["Model", selectedProduct.model],
        ["Category", cap(selectedProduct.category)],
        ["Subcategory", cap(selectedProduct.subcategory)],
        ["DP Price", money(selectedProduct.price)],
        ["Unit", selectedProduct.unit],
        ["Watts", selectedProduct.watt],
        ["CCT", selectedProduct.cct],
        ["Beam Angle", selectedProduct.beamangle],
        ["Lumens", selectedProduct.lumens],
        ["CRI", selectedProduct.cri],
        ["IP Rating", selectedProduct.ip_rating],
        ["Material", selectedProduct.material],
        ["Body Color", selectedProduct.color],
        ["Dimension", selectedProduct.size],
        ["Cutout", selectedProduct.cutoutdia],
      ]
    : [];

  const clearFilters = () => {
    setSearchQuery(""); setFilterCategory(""); setFilterSub(""); setFilterBrand("");
    setShowNoImageOnly(false); setShowNullOrZeroMRP(false);
  };
  const hasFilters = !!(searchQuery.trim() || filterCategory || filterSub || filterBrand || showNoImageOnly || showNullOrZeroMRP);

  // Small "chips" for each active filter, each removable on its own
  const activeChips = [
    searchQuery.trim() && { k: "q", label: `“${searchQuery.trim()}”`, clear: () => setSearchQuery("") },
    filterCategory && { k: "c", label: cap(filterCategory), clear: () => { setFilterCategory(""); setFilterSub(""); } },
    filterSub && { k: "s", label: cap(filterSub), clear: () => setFilterSub("") },
    filterBrand && { k: "b", label: filterBrand, clear: () => setFilterBrand("") },
    showNoImageOnly && { k: "i", label: "No image", clear: () => setShowNoImageOnly(false) },
    showNullOrZeroMRP && { k: "p", label: "Price missing", clear: () => setShowNullOrZeroMRP(false) },
  ].filter(Boolean);

  const cctText = (v) => (v && /^\d+$/.test(String(v).trim()) ? `${v}K` : v);
  const specsOf = (p) => [p.watt, cctText(p.cct), p.ip_rating, p.beamangle].filter(Boolean);

  const SortIcon = ({ col }) =>
    col.sortable ? (
      <i className={`fa-solid ${sortColumn !== col.key ? "fa-sort" : sortOrder === "asc" ? "fa-sort-up" : "fa-sort-down"} pt-si${sortColumn === col.key ? " on" : ""}`} />
    ) : null;

  const from = filteredProducts.length ? (page - 1) * PER_PAGE + 1 : 0;
  const to = Math.min(page * PER_PAGE, filteredProducts.length);

  return (
    <div className="card pt-root">
      <style>{`
        .pt-root { --ink:#111827; --text:#374151; --muted:#6b7280; --soft:#9ca3af; --line:#e5e7eb; --bg:#f9fafb; --acc:#4f46e5;
          font-size: 14px; color: var(--text); border: 1px solid var(--line); border-radius: 12px; box-shadow: none; overflow: hidden; }
        .pt-root *, .pt-root *::before, .pt-root *::after { box-sizing: border-box; }

        /* Header */
        .pt-head { display: flex; align-items: center; gap: 12px; padding: 16px 18px 6px; }
        .pt-head h6 { margin: 0; font-size: 18px; font-weight: 700; color: var(--ink); }
        .pt-count { padding: 3px 10px; border-radius: 999px; background: #eef2ff; color: var(--acc); font-size: 12.5px; font-weight: 600; }
        .pt-spacer { flex: 1; }
        .pt-root .pt-btn { display: inline-flex !important; align-items: center; gap: 7px; height: 36px !important; padding: 0 14px !important;
          border: 1px solid #d1d5db !important; border-radius: 8px !important; background: #fff !important; color: var(--text) !important;
          font-size: 13px !important; font-weight: 500 !important; line-height: 1 !important; box-shadow: none !important; text-transform: none !important;
          width: auto !important; min-width: 0 !important; margin: 0 !important; cursor: pointer; transition: background .15s, border-color .15s; }
        .pt-root .pt-btn:hover:not(:disabled) { background: #f3f4f6 !important; border-color: #9ca3af !important; }
        .pt-root .pt-btn:disabled { opacity: .5; cursor: not-allowed; }
        .pt-root .pt-btn i { font-size: 12px; color: var(--muted); }

        /* Toolbar */
        .pt-toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 10px 18px 12px; }
        .pt-search { position: relative; flex: 1 1 280px; max-width: 380px; }
        .pt-search > i { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: var(--soft); font-size: 13px; pointer-events: none; }
        .pt-root .pt-search input { width: 100% !important; height: 38px !important; margin: 0 !important; padding: 0 34px 0 34px !important;
          border: 1px solid #d1d5db !important; border-radius: 8px !important; background: #fff !important; color: var(--ink) !important;
          font-size: 14px !important; box-shadow: none !important; outline: none !important; }
        .pt-root .pt-search input::placeholder { color: var(--soft) !important; }
        .pt-root .pt-search input:focus { border-color: var(--acc) !important; box-shadow: 0 0 0 3px rgba(79,70,229,.15) !important; }
        .pt-root .pt-search .pt-x { position: absolute; right: 6px; top: 50%; transform: translateY(-50%); width: 26px; height: 26px; padding: 0;
          border: 0 !important; border-radius: 50%; background: #f3f4f6 !important; color: var(--muted) !important; font-size: 12px; cursor: pointer; }
        .pt-root .pt-select { height: 38px !important; margin: 0 !important; padding: 0 32px 0 12px !important; max-width: 220px;
          border: 1px solid #d1d5db !important; border-radius: 8px !important; color: var(--ink) !important; font-size: 13.5px !important;
          background: #fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' fill='none' stroke='%236b7280' stroke-width='1.6'%3E%3Cpath d='m1 1.5 5 5 5-5'/%3E%3C/svg%3E") no-repeat right 11px center !important;
          -webkit-appearance: none !important; appearance: none !important; box-shadow: none !important; outline: none !important; cursor: pointer; }
        .pt-root .pt-select:focus { border-color: var(--acc) !important; box-shadow: 0 0 0 3px rgba(79,70,229,.15) !important; }
        .pt-root .pt-select.is-set { border-color: var(--acc) !important; background-color: #eef2ff !important; color: var(--acc) !important; font-weight: 600; }
        .pt-root .pt-select:disabled { opacity: .5; cursor: not-allowed; }
        .pt-root .pt-toggle { display: inline-flex !important; align-items: center; gap: 6px; height: 38px !important; padding: 0 14px !important; margin: 0 !important;
          border: 1px solid #d1d5db !important; border-radius: 999px !important; background: #fff !important; color: var(--text) !important;
          font-size: 13px !important; font-weight: 500 !important; box-shadow: none !important; cursor: pointer; white-space: nowrap; }
        .pt-root .pt-toggle i { font-size: 12px; color: var(--soft); }
        .pt-root .pt-toggle.on { border-color: var(--acc) !important; background: #eef2ff !important; color: var(--acc) !important; }
        .pt-root .pt-toggle.on i { color: var(--acc); }

        /* Active filter chips */
        .pt-active { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; padding: 0 18px 12px; }
        .pt-active span.lbl { color: var(--muted); font-size: 12.5px; margin-right: 2px; }
        .pt-root .pt-chip { display: inline-flex !important; align-items: center; gap: 6px; height: 28px; padding: 0 6px 0 11px !important; margin: 0 !important;
          border: 0 !important; border-radius: 999px !important; background: #111827 !important; color: #fff !important; font-size: 12.5px !important;
          font-weight: 500; text-transform: none; box-shadow: none !important; cursor: pointer; }
        .pt-root .pt-chip b { display: grid; place-items: center; width: 18px; height: 18px; border-radius: 50%; background: rgba(255,255,255,.2); font-size: 10px; }
        .pt-root .pt-link { border: 0 !important; background: none !important; padding: 0 4px !important; color: var(--acc) !important; font-size: 12.5px; font-weight: 600; cursor: pointer; box-shadow: none !important; }

        /* Table */
        .pt-wrap { overflow-x: auto; border-top: 1px solid var(--line); }
        .pt-root .pt-table { width: 100%; min-width: 860px; border-collapse: collapse; margin: 0; }
        .pt-root .pt-table th, .pt-root .pt-table td { border: 0 !important; text-align: left !important; vertical-align: middle !important; background-clip: padding-box; }
        .pt-root .pt-table th { position: sticky; top: 0; z-index: 1; padding: 10px 14px !important; background: var(--bg) !important;
          border-bottom: 1px solid var(--line) !important; color: var(--muted); font-size: 11.5px !important; font-weight: 700; letter-spacing: .04em;
          text-transform: uppercase; white-space: nowrap; user-select: none; }
        .pt-root .pt-table th.sortable { cursor: pointer; }
        .pt-root .pt-table th.sortable:hover { color: var(--ink); }
        .pt-si { margin-left: 6px; font-size: 10px; color: #d1d5db; }
        .pt-si.on { color: var(--acc); }
        .pt-root .pt-table td { padding: 12px 14px !important; border-bottom: 1px solid #f1f2f4 !important; font-size: 14px !important; color: var(--text); white-space: normal !important; }
        .pt-root .pt-table th.end, .pt-root .pt-table td.end { text-align: right !important; }
        .pt-root .pt-table tbody tr { cursor: pointer; transition: background .12s; }
        .pt-root .pt-table tbody tr:hover { background: #f8f9ff; }
        .pt-root .pt-table tbody tr:hover .pt-go { color: var(--acc); transform: translateX(2px); }

        .pt-prod { display: flex; align-items: center; gap: 12px; min-width: 300px; max-width: 520px; }
        .pt-thumb { flex: none; width: 48px; height: 48px; object-fit: cover; border-radius: 8px; border: 1px solid var(--line); background: #f5f5f5; display: block; }
        .pt-noimg-sm { flex: none; width: 48px; height: 48px; display: grid; place-items: center; border-radius: 8px; background: #f3f4f6; color: #d1d5db; font-size: 16px; }
        .pt-pname { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; color: var(--ink); font-weight: 500; line-height: 1.35; }
        .pt-code { margin-top: 3px; color: var(--muted); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; }
        .pt-cat { min-width: 150px; max-width: 220px; }
        .pt-cat b { display: block; color: var(--ink); font-weight: 600; text-transform: capitalize; }
        .pt-cat small { display: block; margin-top: 2px; color: var(--muted); font-size: 12px; line-height: 1.3; text-transform: capitalize; }
        .pt-brand { display: inline-block; padding: 3px 9px; border-radius: 6px; background: #f3f4f6; color: var(--ink); font-size: 12px; font-weight: 700; letter-spacing: .03em; white-space: nowrap; }
        .pt-specs { display: flex; flex-wrap: wrap; gap: 4px; min-width: 140px; max-width: 220px; }
        .pt-specs span { padding: 2px 7px; border: 1px solid var(--line); border-radius: 5px; background: #fff; color: var(--text); font-size: 12px; white-space: nowrap; }
        .pt-price b { display: block; color: var(--ink); font-size: 15px; font-weight: 700; white-space: nowrap; }
        .pt-price small { display: block; color: var(--muted); font-size: 12px; white-space: nowrap; }
        .pt-price .none { color: #dc2626; font-size: 12.5px; font-weight: 600; }
        .pt-go { color: #d1d5db; font-size: 12px; transition: color .15s, transform .15s; }
        .pt-dash { color: #d1d5db; }

        /* Empty / error */
        .pt-empty { padding: 48px 18px; text-align: center; }
        .pt-empty i.big { display: block; margin-bottom: 10px; font-size: 28px; color: #d1d5db; }
        .pt-empty h4 { margin: 0 0 4px; font-size: 16px; font-weight: 600; color: var(--ink); }
        .pt-empty p { margin: 0 0 14px; color: var(--muted); font-size: 13.5px; }
        .pt-error { margin: 14px 18px; padding: 12px 14px; border-left: 3px solid #dc2626; border-radius: 0 8px 8px 0; background: #fef2f2; color: #991b1b; font-size: 13.5px; }

        /* Pagination */
        .pt-pager { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; padding: 12px 18px; border-top: 1px solid var(--line); }
        .pt-pager .pt-muted { color: var(--muted); font-size: 13px; }
        .pt-pages { display: flex; align-items: center; gap: 4px; }
        .pt-root .pt-page { min-width: 34px; height: 34px; padding: 0 8px !important; margin: 0 !important; border: 1px solid var(--line) !important; border-radius: 8px !important;
          background: #fff !important; color: var(--text) !important; font-size: 13px !important; box-shadow: none !important; cursor: pointer; }
        .pt-root .pt-page:hover:not(:disabled) { border-color: #9ca3af !important; }
        .pt-root .pt-page.active { border-color: var(--ink) !important; background: var(--ink) !important; color: #fff !important; font-weight: 600; }
        .pt-root .pt-page:disabled { opacity: .35; cursor: not-allowed; }
        .pt-ellipsis { padding: 0 4px; color: var(--soft); }

        /* Details modal */
        .pt-overlay { position: fixed; inset: 0; z-index: 9999; display: flex; align-items: center; justify-content: center; padding: 16px; background: rgba(17,24,39,.5); }
        .pt-modal { width: 640px; max-width: 100%; max-height: 90vh; overflow-y: auto; padding: 20px 22px; border-radius: 14px; background: #fff; color: var(--text); box-shadow: 0 20px 50px rgba(0,0,0,.25); animation: ptFade .2s ease; }
        .pt-mtop { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; margin-bottom: 12px; }
        .pt-modal h2 { margin: 0; font-size: 18px; font-weight: 700; color: var(--ink); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
        .pt-root .pt-close { width: 34px; height: 34px; padding: 0 !important; border: 1px solid var(--line) !important; border-radius: 50% !important; background: #fff !important; color: var(--muted) !important; font-size: 14px; cursor: pointer; box-shadow: none !important; }
        .pt-modal .pt-desc { margin: 4px 0 0; color: var(--text); font-size: 14px; line-height: 1.5; }
        .pt-big { width: 100%; height: 260px; object-fit: contain; background: #f8f8f8; border-radius: 10px; margin-bottom: 14px; }
        .pt-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 0 24px; margin-top: 14px; }
        .pt-field { display: flex; justify-content: space-between; gap: 10px; padding: 8px 0; border-bottom: 1px solid #f3f4f6; font-size: 13.5px; }
        .pt-field span:first-child { color: var(--muted); }
        .pt-field span:last-child { color: var(--ink); font-weight: 500; text-align: right; text-transform: none; }
        @keyframes ptFade { from { opacity: 0; transform: translateY(-6px); } to { opacity: 1; transform: none; } }

        @media (max-width: 700px) {
          .pt-head { flex-wrap: wrap; padding: 14px 14px 4px; }
          .pt-toolbar { padding: 8px 14px 10px; }
          .pt-search { flex-basis: 100%; max-width: none; }
          .pt-root .pt-select { flex: 1 1 140px; max-width: none; }
          .pt-active { padding: 0 14px 10px; }
          .pt-grid { grid-template-columns: 1fr; }
          .pt-pager { justify-content: center; }
        }
      `}</style>

      {/* Header */}
      <div className="pt-head">
        <h6>Products</h6>
        <span className="pt-count">{filteredProducts.length.toLocaleString("en-IN")}{hasFilters ? ` of ${products.length.toLocaleString("en-IN")}` : ""}</span>
        <span className="pt-spacer" />
        <button className="pt-btn" onClick={fetchProducts} title="Load the JSON file again"><i className="fa-solid fa-rotate-right" />Reload</button>
        <button className="pt-btn" onClick={exportToCSV} disabled={!filteredProducts.length}><i className="fa-solid fa-download" />Export</button>
      </div>

      {/* Toolbar */}
      <div className="pt-toolbar">
        <div className="pt-search">
          <i className="fa-solid fa-magnifying-glass" />
          <input type="text" placeholder="Search code, name, brand, watts…" value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)} aria-label="Search products" />
          {searchQuery && <button type="button" className="pt-x" onClick={() => setSearchQuery("")} aria-label="Clear search"><i className="fa-solid fa-xmark" /></button>}
        </div>
        <select className={`pt-select${filterCategory ? " is-set" : ""}`} value={filterCategory}
          onChange={(e) => { setFilterCategory(e.target.value); setFilterSub(""); }} aria-label="Category">
          <option value="">All categories</option>
          {categories.map((c) => <option key={c} value={c}>{cap(c)}</option>)}
        </select>
        <select className={`pt-select${filterSub ? " is-set" : ""}`} value={filterSub} onChange={(e) => setFilterSub(e.target.value)} aria-label="Sub-category">
          <option value="">{filterCategory ? "All sub-categories" : "Sub-category"}</option>
          {subcategories.map((s) => <option key={s} value={s}>{cap(s)}</option>)}
        </select>
        <select className={`pt-select${filterBrand ? " is-set" : ""}`} value={filterBrand} onChange={(e) => setFilterBrand(e.target.value)} aria-label="Brand">
          <option value="">All brands</option>
          {brands.map((b) => <option key={b} value={b}>{b}</option>)}
        </select>
        <button type="button" className={`pt-toggle${showNoImageOnly ? " on" : ""}`} onClick={() => setShowNoImageOnly((v) => !v)} aria-pressed={showNoImageOnly}>
          <i className="fa-regular fa-image" />No image
        </button>
        <button type="button" className={`pt-toggle${showNullOrZeroMRP ? " on" : ""}`} onClick={() => setShowNullOrZeroMRP((v) => !v)} aria-pressed={showNullOrZeroMRP}>
          <i className="fa-solid fa-indian-rupee-sign" />Price missing
        </button>
      </div>

      {activeChips.length > 0 && (
        <div className="pt-active">
          <span className="lbl">Filtered by</span>
          {activeChips.map((c) => (
            <button type="button" key={c.k} className="pt-chip" onClick={c.clear} title="Remove">
              {c.label}<b><i className="fa-solid fa-xmark" /></b>
            </button>
          ))}
          <button type="button" className="pt-link" onClick={clearFilters}>Clear all</button>
        </div>
      )}

      {/* Details */}
      {selectedProduct && (
        <div className="pt-overlay" onClick={() => setSelectedProduct(null)}>
          <div className="pt-modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            {selectedProduct.thumbnail && <img className="pt-big" src={selectedProduct.thumbnail} alt={selectedProduct.itemcode} onError={(e) => { e.currentTarget.style.display = "none"; }} />}
            <div className="pt-mtop">
              <div>
                <h2>{selectedProduct.itemcode}</h2>
                <p className="pt-desc">{selectedProduct.itemname}</p>
              </div>
              <button type="button" className="pt-close" onClick={() => setSelectedProduct(null)} aria-label="Close"><i className="fa-solid fa-xmark" /></button>
            </div>
            <div className="pt-grid">
              {detailFields.filter(([, v]) => v && v !== "—").map(([label, value]) => (
                <div className="pt-field" key={label}>
                  <span>{label}</span>
                  <span>{label === "CCT" ? cctText(value) : value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Table */}
      {isLoading ? (
        <div className="d-flex justify-content-center align-items-center" style={{ minHeight: 180 }}>
          <div className="spinner-border spinner-border-sm text-secondary" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
        </div>
      ) : loadError ? (
        <div className="pt-error">{loadError}. Check that the file is at <code>public{DATA_URL}</code>.</div>
      ) : (
        <>
          <div className="pt-wrap">
            <table className="pt-table">
              <thead>
                <tr>
                  {COLUMNS.map((col) => (
                    <th key={col.key} className={`${col.sortable ? "sortable" : ""} ${col.align === "end" ? "end" : ""}`}
                      onClick={col.sortable ? () => handleSort(col.key) : undefined}>
                      {col.label}<SortIcon col={col} />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {paginatedProducts.map((p) => {
                  const specs = specsOf(p);
                  return (
                    <tr key={p.id} onClick={() => setSelectedProduct(p)}>
                      <td>
                        <div className="pt-prod">
                          {p.thumbnail ? <img className="pt-thumb" src={p.thumbnail} alt="" loading="lazy" onError={(e) => { e.currentTarget.style.visibility = "hidden"; }} />
                            : <span className="pt-noimg-sm"><i className="fa-regular fa-image" /></span>}
                          <div style={{ minWidth: 0 }}>
                            <div className="pt-pname" title={p.itemname}>{p.itemname}</div>
                            <div className="pt-code">{p.itemcode}</div>
                          </div>
                        </div>
                      </td>
                      <td><div className="pt-cat"><b>{p.category}</b>{p.subcategory && <small>{p.subcategory}</small>}</div></td>
                      <td><span className="pt-brand">{p.brand}</span></td>
                      <td>{specs.length ? <div className="pt-specs">{specs.map((s, i) => <span key={i}>{s}</span>)}</div> : <span className="pt-dash">—</span>}</td>
                      <td className="end pt-price">
                        {p.price ? <b>{money(p.price)}</b> : <span className="none">No price</span>}
                        {p.unit && <small>per {p.unit}</small>}
                      </td>
                      <td className="end"><i className="fa-solid fa-chevron-right pt-go" /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {!paginatedProducts.length && (
            <div className="pt-empty">
              <i className="fa-solid fa-box-open big" />
              <h4>No products found</h4>
              <p>{searchQuery.trim() ? `Nothing matches “${searchQuery.trim()}” with these filters.` : "No products match these filters."}</p>
              {hasFilters && <button className="pt-btn" onClick={clearFilters}><i className="fa-solid fa-rotate-left" />Clear all filters</button>}
            </div>
          )}

          {/* Pagination */}
          {filteredProducts.length > 0 && (
            <nav aria-label="Product table pagination" className="pt-pager">
              <span className="pt-muted">Showing {from.toLocaleString("en-IN")}–{to.toLocaleString("en-IN")} of {filteredProducts.length.toLocaleString("en-IN")}</span>
              {totalPages > 1 && (
                <div className="pt-pages">
                  <button className="pt-page" onClick={() => handlePageChange(page - 1)} disabled={page === 1} aria-label="Previous page">
                    <i className="fa-solid fa-angle-left"></i>
                  </button>
                  {renderPageNumbers()}
                  <button className="pt-page" onClick={() => handlePageChange(page + 1)} disabled={page === totalPages} aria-label="Next page">
                    <i className="fa-solid fa-angle-right"></i>
                  </button>
                </div>
              )}
            </nav>
          )}
        </>
      )}
    </div>
  );
};

export default ProductsTable;