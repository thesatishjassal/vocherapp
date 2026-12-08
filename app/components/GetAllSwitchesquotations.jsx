'use client';

import { useState, useEffect, useMemo } from "react";
import axios from "axios";
import Link from "next/link";
import { toast } from "react-toastify";

const API_URL = process.env.NEXT_PUBLIC_API_URL;
const ADD_URL = "/addswitchquotation";   // create page (Artisa / Nowa / Venia / Custom in one place)
const PER_PAGE = 25;

const STATUSES = [
  { key: "active", label: "Active", color: "#1f8a4c", bg: "#e8f6ee" },
  { key: "mature", label: "Mature", color: "#2457c5", bg: "#e9f0fd" },
  { key: "lost", label: "Lost", color: "#c0392b", bg: "#fdecea" },
];
const statusOf = (s) => (s || "active").toLowerCase();
const statusInfo = (s) => STATUSES.find((x) => x.key === statusOf(s)) || STATUSES[0];

const DATE_RANGES = [
  { key: "all", label: "All time" },
  { key: "today", label: "Today" },
  { key: "7", label: "7 days" },
  { key: "30", label: "30 days" },
  { key: "month", label: "This month" },
];

const SORTS = [
  { key: "latest", label: "Newest first" },
  { key: "oldest", label: "Oldest first" },
  { key: "amount_high", label: "Amount: high to low" },
  { key: "amount_low", label: "Amount: low to high" },
];

const inr = (n) => (n == null || n === "" ? "—" : `₹${Number(n).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`);

const formatQuotationNo = (qtNo) => {
  if (!qtNo) return "N/A";
  return /^\d+$/.test(qtNo) ? `PLQT-${qtNo}` : qtNo;
};

const formatDate = (iso) => {
  if (!iso) return { d: "—", t: "" };
  const date = new Date(iso);
  if (isNaN(date.getTime())) return { d: "—", t: "" };
  return {
    d: date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }),
    t: date.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" }),
  };
};

const inRange = (iso, range) => {
  if (range === "all") return true;
  const d = new Date(iso);
  if (isNaN(d.getTime())) return false;
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (range === "today") return d >= startOfToday;
  if (range === "month") return d >= new Date(now.getFullYear(), now.getMonth(), 1);
  const days = Number(range);
  return d >= new Date(startOfToday.getTime() - (days - 1) * 86400000);
};

const CSS = `
.sl { --ink:#1f2328; --text:#3d434b; --muted:#7a828c; --line:#e7e9ee; --gold:#d3a01d; --gold-soft:#fbf5e6; color:var(--text); }
.sl *, .sl *::before, .sl *::after { box-sizing:border-box; }
.sl a, .sl a:hover { text-decoration:none; }

.sl-head { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:12px; padding:18px 20px 6px; }
.sl-head h5 { margin:0; color:var(--ink); font-size:18px; font-weight:700; }
.sl-head p { margin:2px 0 0; color:var(--muted); font-size:13px; }
.sl .sl-add { display:inline-flex !important; align-items:center; gap:8px; height:40px; padding:0 18px !important; border:0 !important; border-radius:10px !important;
  background:var(--gold) !important; color:#fff !important; font-size:14px; font-weight:700; box-shadow:0 8px 18px -10px rgba(211,160,29,.9) !important; white-space:nowrap; }
.sl .sl-add:hover { background:#b88a14 !important; color:#fff !important; }

.sl-stats { display:flex; flex-wrap:wrap; gap:8px; padding:8px 20px 4px; }
.sl .sl-stat { display:inline-flex; align-items:center; gap:8px; height:34px; padding:0 12px; border:1px solid var(--line) !important; border-radius:999px !important;
  background:#fff !important; color:var(--text) !important; font-size:13px; font-weight:600; cursor:pointer; box-shadow:none !important; }
.sl .sl-stat b { font-variant-numeric:tabular-nums; }
.sl .sl-stat i.dot { width:8px; height:8px; border-radius:50%; display:inline-block; }
.sl .sl-stat.on { border-color:var(--ink) !important; background:var(--ink) !important; color:#fff !important; }

.sl-tools { display:flex; flex-wrap:wrap; align-items:center; gap:8px; padding:10px 20px 12px; }
.sl-search { position:relative; flex:1 1 260px; max-width:380px; }
.sl-search > i { position:absolute; left:12px; top:50%; transform:translateY(-50%); color:#a3a9b2; font-size:13px; pointer-events:none; }
.sl .sl-search input { width:100% !important; height:38px !important; margin:0 !important; padding:0 34px !important; border:1px solid #d6d9df !important; border-radius:9px !important;
  background:#fff !important; color:var(--ink) !important; font-size:14px !important; box-shadow:none !important; outline:none !important; }
.sl .sl-search input:focus { border-color:var(--gold) !important; box-shadow:0 0 0 3px rgba(211,160,29,.2) !important; }
.sl .sl-x { position:absolute; right:6px; top:50%; transform:translateY(-50%); width:26px; height:26px; padding:0 !important; border:0 !important; border-radius:50% !important;
  background:#f1f2f4 !important; color:var(--muted) !important; font-size:12px; cursor:pointer; }
.sl-seg { display:inline-flex; align-items:center; max-width:100%; overflow-x:auto; scrollbar-width:none; padding:3px; gap:2px; border:1px solid var(--line); border-radius:10px; background:#f6f6f4; }
.sl-seg::-webkit-scrollbar { display:none; }
.sl .sl-seg button { height:30px; padding:0 10px !important; margin:0 !important; border:0 !important; border-radius:7px !important; background:transparent !important; color:var(--muted) !important;
  font-size:12.5px; font-weight:700; cursor:pointer; box-shadow:none !important; white-space:nowrap; }
.sl .sl-seg button.on { background:#fff !important; color:var(--ink) !important; box-shadow:0 1px 3px rgba(0,0,0,.14) !important; }
.sl .sl-select { height:38px !important; margin:0 !important; padding:0 32px 0 12px !important; border:1px solid #d6d9df !important; border-radius:9px !important; color:var(--ink) !important; font-size:13.5px !important;
  background:#fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' fill='none' stroke='%237a828c' stroke-width='1.6'%3E%3Cpath d='m1 1.5 5 5 5-5'/%3E%3C/svg%3E") no-repeat right 11px center !important;
  -webkit-appearance:none !important; appearance:none !important; box-shadow:none !important; cursor:pointer; }
.sl .sl-clear { border:0 !important; background:none !important; padding:0 4px !important; color:#8a6a10 !important; font-size:13px; font-weight:700; cursor:pointer; box-shadow:none !important; }
.sl-sum { margin-left:auto; color:var(--muted); font-size:13px; white-space:nowrap; }
.sl-sum b { color:var(--ink); }

/* ---- compact table: 6 columns, fixed layout, no sideways scroll ---- */
.sl-wrap { border-top:1px solid var(--line); }
.sl .sl-table { width:100%; margin:0; border-collapse:collapse; table-layout:fixed; }
.sl .sl-table th, .sl .sl-table td { border:0 !important; text-align:left !important; vertical-align:middle !important; }
.sl .sl-table th { padding:7px 10px !important; background:#fafafa !important; border-bottom:1px solid var(--line) !important; color:var(--muted); font-size:10.5px !important;
  font-weight:700; letter-spacing:.05em; text-transform:uppercase; white-space:nowrap; }
.sl .sl-table td { padding:7px 10px !important; border-bottom:1px solid #f1f2f4 !important; font-size:13px !important; line-height:1.35; color:var(--text); overflow:hidden; }
.sl .sl-table .end { text-align:right !important; }
.sl .sl-table tbody tr:hover { background:#fcfbf7; }
.sl-num { color:#b0b5bc; font-size:12px; font-variant-numeric:tabular-nums; }
.sl-no { color:var(--ink); font-weight:700; white-space:nowrap; }
.sl-trunc { display:block; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.sl-client { color:var(--ink); font-weight:600; }
.sl-small { display:block; margin-top:1px; color:var(--muted); font-size:11.5px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.sl-small i { width:12px; margin-right:3px; font-size:10px; color:#b0b5bc; text-align:center; }
.sl-dotsep { margin:0 5px; color:#ccd0d5; }
.sl-amt { color:var(--ink); font-weight:700; white-space:nowrap; font-variant-numeric:tabular-nums; }
.sl .sl-status { width:auto; max-width:100%; height:24px !important; padding:0 22px 0 9px !important; margin:0 !important; border:0 !important; border-radius:999px !important; font-size:11.5px !important; font-weight:700;
  -webkit-appearance:none !important; appearance:none !important; cursor:pointer; box-shadow:none !important;
  background-repeat:no-repeat !important; background-position:right 8px center !important; }
.sl-acts { display:flex; justify-content:flex-end; gap:4px; }
/* action icons: each has its own colour, so they're easy to tell apart */
.sl .sl-ib { display:inline-grid !important; place-items:center; width:28px; height:28px; padding:0 !important; margin:0 !important; border:0 !important; border-radius:7px !important;
  font-size:12px; cursor:pointer; box-shadow:none !important; transition:background .12s, color .12s; }
.sl .sl-ib.view { background:#eef3fd !important; color:#2457c5 !important; }
.sl .sl-ib.view:hover { background:#2457c5 !important; color:#fff !important; }
.sl .sl-ib.edit { background:var(--gold-soft) !important; color:#a07810 !important; }
.sl .sl-ib.edit:hover { background:var(--gold) !important; color:#fff !important; }
.sl .sl-ib.danger { background:#fdecea !important; color:#c0392b !important; }
.sl .sl-ib.danger:hover { background:#c0392b !important; color:#fff !important; }

/* phones: each row becomes a small card */
@media (max-width:760px) {
  .sl .sl-table thead { display:none; }
  .sl .sl-table, .sl .sl-table tbody { display:block; }
  .sl .sl-table tr { display:grid; grid-template-columns:minmax(0,1fr) auto; gap:4px 10px; padding:10px 14px; border-bottom:1px solid #f1f2f4; }
  .sl .sl-table td { display:block; padding:0 !important; border:0 !important; }
  .sl .sl-table td.c-num { display:none; }
  .sl .sl-table td.c-qt { grid-column:1; grid-row:1; }
  .sl .sl-table td.c-total { grid-column:2; grid-row:1; }
  .sl .sl-table td.c-client { grid-column:1 / -1; grid-row:2; }
  .sl .sl-table td.c-status { grid-column:1; grid-row:3; }
  .sl .sl-table td.c-acts { grid-column:2; grid-row:3; }
  .sl .sl-ib { width:32px; height:32px; }
}

.sl-empty { padding:48px 18px; text-align:center; }
.sl-empty i.big { display:block; margin-bottom:10px; font-size:28px; color:#d6d9df; }
.sl-empty h6 { margin:0 0 4px; color:var(--ink); font-size:16px; font-weight:700; }
.sl-empty p { margin:0 0 14px; color:var(--muted); font-size:13.5px; }
.sl-skel { height:14px; border-radius:6px; background:linear-gradient(90deg,#f1f2f5 25%,#e7e9ee 37%,#f1f2f5 63%); background-size:400% 100%; animation:slsk 1.3s ease infinite; }
@keyframes slsk { 0% { background-position:100% 50%; } 100% { background-position:0 50%; } }

.sl-pager { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:10px; padding:12px 20px; border-top:1px solid var(--line); color:var(--muted); font-size:13px; }
.sl-pages { display:flex; gap:4px; }
.sl .sl-page { min-width:34px; height:34px; padding:0 8px !important; margin:0 !important; border:1px solid var(--line) !important; border-radius:8px !important; background:#fff !important;
  color:var(--text) !important; font-size:13px; cursor:pointer; box-shadow:none !important; }
.sl .sl-page.on { border-color:var(--ink) !important; background:var(--ink) !important; color:#fff !important; font-weight:700; }
.sl .sl-page:disabled { opacity:.35; cursor:not-allowed; }

.sl-dlg { position:fixed; inset:0; z-index:10050; display:flex; align-items:center; justify-content:center; padding:20px; background:rgba(17,24,39,.5); }
.sl-dlg-box { width:100%; max-width:400px; padding:26px 24px 20px; border-radius:16px; background:#fff; text-align:center; box-shadow:0 30px 60px -20px rgba(0,0,0,.45); }
.sl-dlg-ic { display:inline-grid; place-items:center; width:52px; height:52px; border-radius:50%; background:#fdecea; color:#c0392b; font-size:19px; }
.sl-dlg h6 { margin:14px 0 6px; color:var(--ink); font-size:18px; font-weight:700; }
.sl-dlg p { margin:0 0 20px; color:var(--muted); font-size:14px; line-height:1.5; }
.sl-dlg-row { display:grid; grid-template-columns:1fr 1fr; gap:10px; }
.sl .sl-dlg-row button { height:44px; border-radius:10px !important; font-size:14px; font-weight:700; cursor:pointer; box-shadow:none !important; }
.sl .sl-no-btn { border:1px solid var(--line) !important; background:#fff !important; color:var(--ink) !important; }
.sl .sl-yes-btn { border:1px solid #c0392b !important; background:#c0392b !important; color:#fff !important; }
.sl .sl-yes-btn:disabled { opacity:.7; cursor:wait; }

@media (max-width:700px) {
  .sl-head, .sl-stats, .sl-tools { padding-left:14px; padding-right:14px; }
  .sl-search { flex-basis:100%; max-width:none; }
  .sl-sum { margin-left:0; width:100%; }
  .sl .sl-add { width:100%; justify-content:center; }
}
`;

const GetAllSwitchesquotations = () => {
  const [quotations, setQuotations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");   // all | active | mature | lost
  const [dateRange, setDateRange] = useState("all");
  const [sortOrder, setSortOrder] = useState("latest");
  const [page, setPage] = useState(1);
  const [confirmId, setConfirmId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const fetchAllClients = async () => {
      try {
        const response = await axios.get(`${API_URL}/clients/`, { withCredentials: true });
        return response.data.reduce((acc, c) => {
          acc[c.id] = c.businessname || c.client_name || null;
          return acc;
        }, {});
      } catch (error) {
        console.error("Failed to fetch clients:", error);
        toast.error("Failed to load client data!");
        return {};
      }
    };
    const fetchQuotations = async () => {
      try {
        const [qtResponse, clientsMap] = await Promise.all([
          axios.get(`${API_URL}/switch-quotations/`, { withCredentials: true }),
          fetchAllClients(),
        ]);
        setQuotations(
          qtResponse.data.map((qt) => ({ ...qt, client_name: clientsMap[qt.client_id] || null, status: qt.status || "Active" }))
        );
      } catch (error) {
        toast.error("Failed to load quotations!");
        console.error("Fetch error:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchQuotations();
  }, []);

  // any filter change -> first page
  useEffect(() => { setPage(1); }, [searchQuery, statusFilter, dateRange, sortOrder]);

  // Esc closes the delete dialog
  useEffect(() => {
    if (confirmId == null) return;
    const esc = (e) => { if (e.key === "Escape" && !deleting) setConfirmId(null); };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [confirmId, deleting]);

  const handleDelete = async () => {
    const id = confirmId;
    setDeleting(true);
    try {
      const response = await axios.delete(`${API_URL}/switch-quotations/${id}/`, { withCredentials: true });
      if (response.status === 204 || response.status === 200) {
        setQuotations((prev) => prev.filter((qt) => qt.quotation_id !== id));
        toast.success("Quotation deleted successfully!");
      }
      setConfirmId(null);
    } catch (error) {
      toast.error(`Failed to delete: ${error.message}`);
    } finally {
      setDeleting(false);
    }
  };

  const handleStatusChange = async (id, newStatus) => {
    const before = quotations.find((q) => q.quotation_id === id)?.status;
    setQuotations((prev) => prev.map((qt) => (qt.quotation_id === id ? { ...qt, status: newStatus } : qt)));   // update screen right away
    try {
      const response = await axios.put(`${API_URL}/switch-quotations/${id}/`, { status: newStatus }, { withCredentials: true });
      if (response.status === 200 || response.status === 201) toast.success(`Status updated to ${statusInfo(newStatus).label}`);
    } catch (error) {
      setQuotations((prev) => prev.map((qt) => (qt.quotation_id === id ? { ...qt, status: before } : qt)));     // put it back
      toast.error(`Failed to update status: ${error.message}`);
    }
  };

  /* counts per status (within the current search + date range) */
  const base = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return quotations.filter((qt) => {
      if (!inRange(qt.created_at, dateRange)) return false;
      if (!q) return true;
      return [qt.client_name, qt.salesperson, qt.subject, qt.quotation_no, formatQuotationNo(qt.quotation_no), qt.created_by]
        .some((f) => String(f || "").toLowerCase().includes(q));
    });
  }, [quotations, searchQuery, dateRange]);

  const counts = useMemo(() => {
    const c = { all: base.length, active: 0, mature: 0, lost: 0 };
    base.forEach((qt) => { const s = statusOf(qt.status); if (s in c) c[s] += 1; });
    return c;
  }, [base]);

  const filtered = useMemo(() => {
    const list = base.filter((qt) => statusFilter === "all" || statusOf(qt.status) === statusFilter);
    const amt = (q) => Number(q.amount_with_gst) || 0;
    return [...list].sort((a, b) => {
      if (sortOrder === "oldest") return a.quotation_id - b.quotation_id;
      if (sortOrder === "amount_high") return amt(b) - amt(a);
      if (sortOrder === "amount_low") return amt(a) - amt(b);
      return b.quotation_id - a.quotation_id;   // latest
    });
  }, [base, statusFilter, sortOrder]);

  const totalValue = filtered.reduce((s, q) => s + (Number(q.amount_with_gst) || 0), 0);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const rows = filtered.slice((safePage - 1) * PER_PAGE, safePage * PER_PAGE);
  const hasFilters = searchQuery.trim() || statusFilter !== "all" || dateRange !== "all";
  const clearFilters = () => { setSearchQuery(""); setStatusFilter("all"); setDateRange("all"); };
  const confirmQt = quotations.find((q) => q.quotation_id === confirmId);

  const pageButtons = () => {
    const out = [];
    let start = Math.max(1, safePage - 2);
    const end = Math.min(totalPages, start + 4);
    start = Math.max(1, end - 4);
    for (let p = start; p <= end; p++) {
      out.push(<button key={p} type="button" className={`sl-page${p === safePage ? " on" : ""}`} onClick={() => setPage(p)}>{p}</button>);
    }
    return out;
  };

  const arrow = (color) =>
    `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' fill='none' stroke='${encodeURIComponent(color)}' stroke-width='1.6'%3E%3Cpath d='m1 1 4 4 4-4'/%3E%3C/svg%3E")`;

  return (
    <div className="card sl">
      <style>{CSS}</style>

      {/* ---------- header: one Add button ---------- */}
      <div className="sl-head">
        <div>
          <h5>Switch Quotations</h5>
          <p>Wipro Artisa, Nowa and Venia, all in one quotation.</p>
        </div>
        <Link href={ADD_URL} className="sl-add">
          <i className="fa-solid fa-plus" /> Add Switch Quotation
        </Link>
      </div>

      {/* ---------- status chips (with counts) ---------- */}
      <div className="sl-stats" role="group" aria-label="Filter by status">
        <button type="button" className={`sl-stat${statusFilter === "all" ? " on" : ""}`} onClick={() => setStatusFilter("all")}>
          All <b>{counts.all}</b>
        </button>
        {STATUSES.map((s) => (
          <button key={s.key} type="button" className={`sl-stat${statusFilter === s.key ? " on" : ""}`} onClick={() => setStatusFilter(s.key)}>
            <i className="dot" style={{ background: s.color }} /> {s.label} <b>{counts[s.key]}</b>
          </button>
        ))}
      </div>

      {/* ---------- search, date, sort ---------- */}
      <div className="sl-tools">
        <div className="sl-search">
          <i className="fa-solid fa-magnifying-glass" />
          <input type="text" placeholder="Search client, quotation no, subject, salesperson…" value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)} aria-label="Search quotations" />
          {searchQuery && (
            <button type="button" className="sl-x" onClick={() => setSearchQuery("")} aria-label="Clear search"><i className="fa-solid fa-xmark" /></button>
          )}
        </div>
        <div className="sl-seg" role="group" aria-label="Date range">
          {DATE_RANGES.map((r) => (
            <button key={r.key} type="button" className={dateRange === r.key ? "on" : ""} onClick={() => setDateRange(r.key)}>{r.label}</button>
          ))}
        </div>
        <select className="sl-select" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} aria-label="Sort">
          {SORTS.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
        </select>
        {hasFilters && <button type="button" className="sl-clear" onClick={clearFilters}>Clear filters</button>}
        <span className="sl-sum">
          <b>{filtered.length}</b> {filtered.length === 1 ? "quotation" : "quotations"} · <b>{inr(Math.round(totalValue))}</b>
        </span>
      </div>

      {/* ---------- table ---------- */}
      <div className="sl-wrap">
        <table className="sl-table">
          {/* fixed widths keep the table inside the card — the client column takes the rest */}
          <colgroup>
            <col style={{ width: 40 }} />
            <col style={{ width: 150 }} />
            <col />
            <col style={{ width: 120 }} />
            <col style={{ width: 100 }} />
            <col style={{ width: 108 }} />
          </colgroup>
          <thead>
            <tr>
              <th>#</th>
              <th>Quotation</th>
              <th>Client &amp; subject</th>
              <th className="end">Total</th>
              <th>Status</th>
              <th className="end">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading &&
              [0, 1, 2, 3, 4].map((i) => (
                <tr key={`sk${i}`}>
                  {Array.from({ length: 6 }).map((_, j) => <td key={j}><div className="sl-skel" style={{ width: j === 2 ? "80%" : "60%" }} /></td>)}
                </tr>
              ))}
            {!loading &&
              rows.map((qt, i) => {
                const dt = formatDate(qt.created_at);
                const st = statusInfo(qt.status);
                return (
                  <tr key={qt.quotation_id}>
                    <td className="c-num"><span className="sl-num">{(safePage - 1) * PER_PAGE + i + 1}</span></td>

                    <td className="c-qt">
                      <span className="sl-no">{formatQuotationNo(qt.quotation_no)}</span>
                      <span className="sl-small"><i className="fa-regular fa-calendar" />{dt.d}{dt.t ? ` · ${dt.t}` : ""}</span>
                    </td>

                    <td className="c-client">
                      <span className="sl-trunc sl-client" title={qt.client_name || ""}>
                        {qt.client_name || <span style={{ color: "var(--muted)", fontWeight: 400 }}>No client</span>}
                      </span>
                      <span className="sl-small" title={[qt.subject, qt.salesperson && `Salesperson: ${qt.salesperson}`, qt.created_by && `Created by: ${qt.created_by}`].filter(Boolean).join("\n")}>
                        <i className="fa-regular fa-file-lines" />{qt.subject || "—"}
                        {qt.salesperson && (<><span className="sl-dotsep">•</span><i className="fa-regular fa-user" />{qt.salesperson}</>)}
                      </span>
                    </td>

                    <td className="c-total end">
                      <span className="sl-amt">{inr(qt.amount_with_gst)}</span>
                      <span className="sl-small" title={`Without GST ${inr(qt.without_gst)} + GST ${inr(qt.gst_amount)}`}>excl. {inr(qt.without_gst)}</span>
                    </td>

                    <td className="c-status">
                      <select className="sl-status" value={st.key} aria-label="Status"
                        onChange={(e) => handleStatusChange(qt.quotation_id, e.target.value)}
                        style={{ background: st.bg, color: st.color, backgroundImage: arrow(st.color) }}>
                        {STATUSES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
                      </select>
                    </td>

                    <td className="c-acts end">
                      <div className="sl-acts">
                        <Link href={`/viewswitchquotation/${qt.quotation_id}`} className="sl-ib view" title="View" aria-label="View"><i className="fa-solid fa-eye" /></Link>
                        <Link href={`/editswitchquotation/${qt.quotation_id}`} className="sl-ib edit" title="Edit" aria-label="Edit"><i className="fa-solid fa-pen" /></Link>
                        <button type="button" className="sl-ib danger" title="Delete" aria-label="Delete" onClick={() => setConfirmId(qt.quotation_id)}><i className="fa-solid fa-trash" /></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>

      {!loading && rows.length === 0 && (
        <div className="sl-empty">
          <i className="fa-solid fa-file-circle-question big" />
          <h6>{quotations.length ? "No quotations match these filters" : "No switch quotations yet"}</h6>
          <p>{quotations.length ? "Try another search or clear the filters." : "Create your first one to see it here."}</p>
          {quotations.length ? (
            <button type="button" className="sl-clear" onClick={clearFilters}>Clear filters</button>
          ) : (
            <Link href={ADD_URL} className="sl-add"><i className="fa-solid fa-plus" /> Add Switch Quotation</Link>
          )}
        </div>
      )}

      {!loading && filtered.length > PER_PAGE && (
        <div className="sl-pager">
          <span>Showing {(safePage - 1) * PER_PAGE + 1}–{Math.min(safePage * PER_PAGE, filtered.length)} of {filtered.length}</span>
          <div className="sl-pages">
            <button type="button" className="sl-page" disabled={safePage === 1} onClick={() => setPage(safePage - 1)} aria-label="Previous page"><i className="fa-solid fa-angle-left" /></button>
            {pageButtons()}
            <button type="button" className="sl-page" disabled={safePage === totalPages} onClick={() => setPage(safePage + 1)} aria-label="Next page"><i className="fa-solid fa-angle-right" /></button>
          </div>
        </div>
      )}

      {/* ---------- delete confirmation ---------- */}
      {confirmId != null && (
        <div className="sl-dlg" role="alertdialog" aria-modal="true" onClick={(e) => { if (e.target === e.currentTarget && !deleting) setConfirmId(null); }}>
          <div className="sl-dlg-box">
            <span className="sl-dlg-ic"><i className="fa-solid fa-trash" /></span>
            <h6>Delete this quotation?</h6>
            <p>
              <b style={{ color: "var(--ink)" }}>{formatQuotationNo(confirmQt?.quotation_no)}</b>
              {confirmQt?.client_name ? ` for ${confirmQt.client_name}` : ""} will be removed. This cannot be undone.
            </p>
            <div className="sl-dlg-row">
              <button type="button" className="sl-no-btn" onClick={() => setConfirmId(null)} disabled={deleting}>Cancel</button>
              <button type="button" className="sl-yes-btn" onClick={handleDelete} disabled={deleting}>{deleting ? "Deleting…" : "Delete"}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GetAllSwitchesquotations;