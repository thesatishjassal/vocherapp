"use client";
import { useState, useEffect, useMemo } from "react";
import axios from "axios";
import Link from "next/link";
import { toast } from "react-toastify";
import Cookies from "js-cookie";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

/* ---------- Styles (inline, created once — same palette as the quotation pages) ---------- */

const GOLD = "#d3a01d";
const LINE = "#eeeeee";
const MUTED = "#8a8a8a";
const INK = "#222";
const RED = "#d64545";

const STATUS = {
  active: { label: "Active", color: "#1f8a4c", bg: "#e8f6ee" },
  mature: { label: "Mature", color: "#2f5fd0", bg: "#eaf0fd" },
  lost: { label: "Lost", color: RED, bg: "#fdecec" },
};
const statusKey = (s) => (STATUS[String(s || "").toLowerCase()] ? String(s).toLowerCase() : "active");

const S = {
  card: {
    background: "#fff", borderRadius: 12, color: INK, fontSize: 13, lineHeight: 1.45,
    fontFamily: "Arial, Helvetica, sans-serif",
    boxShadow: "0 1px 3px rgba(0,0,0,.06), 0 8px 24px rgba(0,0,0,.04)", boxSizing: "border-box",
  },
  head: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 16, flexWrap: "wrap" },
  title: { margin: 0, fontSize: 18, fontWeight: 700 },
  sub: { marginTop: 2, color: MUTED, fontSize: 12 },
  addBtn: {
    display: "inline-flex", alignItems: "center", gap: 6, height: 36, padding: "0 16px",
    borderRadius: 8, background: GOLD, color: "#fff", fontWeight: 600, textDecoration: "none",
  },
  tools: { display: "flex", alignItems: "center", gap: 8, marginBottom: 12, flexWrap: "wrap" },
  searchWrap: {
    display: "flex", alignItems: "center", gap: 6, flex: "1 1 260px", height: 36, padding: "0 10px",
    border: `1px solid #e3e3e3`, borderRadius: 8, background: "#fff", color: MUTED, boxSizing: "border-box",
  },
  search: { flex: 1, minWidth: 0, border: 0, outline: 0, background: "transparent", font: "inherit", fontSize: 13, color: INK },
  clear: { border: 0, background: "transparent", color: MUTED, fontSize: 16, cursor: "pointer", padding: 0, lineHeight: 1 },
  sort: {
    height: 36, padding: "0 30px 0 10px", border: `1px solid #e3e3e3`, borderRadius: 8, outline: "none",
    font: "inherit", fontSize: 12, color: INK, cursor: "pointer", appearance: "none",
    background: "#fff url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' fill='none' stroke='%238a8a8a' stroke-width='1.5'%3E%3Cpath d='m1 1 4 4 4-4'/%3E%3C/svg%3E\") no-repeat right 10px center",
  },
  // pagination
  pager: {
    display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12,
    marginTop: 12, flexWrap: "wrap", color: MUTED, fontSize: 12,
  },
  pagerLeft: { display: "flex", alignItems: "center", gap: 8 },
  pagerBtns: { display: "flex", alignItems: "center", justifyContent: "center", flexWrap: "wrap", gap: 4 },
  pageBtn: {
    minWidth: 34, height: 34, padding: "0 8px", border: `1px solid #e3e3e3`, borderRadius: 7,
    background: "#fff", color: INK, font: "inherit", fontSize: 12, cursor: "pointer",
  },
  pageOn: { borderColor: GOLD, background: GOLD, color: "#fff", fontWeight: 700 },
  pageOff: { opacity: 0.4, cursor: "default" },
  pageGap: { padding: "0 4px", color: MUTED },
  pageSize: {
    height: 34, padding: "0 24px 0 8px", border: `1px solid #e3e3e3`, borderRadius: 7, outline: "none",
    font: "inherit", fontSize: 12, color: INK, cursor: "pointer", appearance: "none",
    background: "#fff url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='8' height='5' fill='none' stroke='%238a8a8a' stroke-width='1.5'%3E%3Cpath d='m1 1 3 3 3-3'/%3E%3C/svg%3E\") no-repeat right 8px center",
  },
};

/* ---------- List styles ----------
   Nothing scrolls sideways: the list looks at the width of its own box (container query),
   so it also fits next to a sidebar.
     wide (900px+) -> one line per quotation,  tablet -> two lines,  phone -> small card */
const CSS = `
.ql { container-type:inline-size; padding:20px; --act:34px; }
.ql, .ql * { box-sizing:border-box; }
.ql-tabs { display:flex; padding:3px; border-radius:8px; background:#f3f3f3; }
.ql-tab { display:inline-flex; align-items:center; justify-content:center; gap:5px; height:34px; padding:0 12px; border:0; border-radius:6px; background:transparent; color:#6b6b6b; font:inherit; font-size:12px; font-weight:600; white-space:nowrap; cursor:pointer; }
.ql-tab i { font-style:normal; font-weight:400; }
.ql-tab[aria-selected="true"] { background:#fff; color:#222; box-shadow:0 1px 3px rgba(0,0,0,.1); }

.ql-head { display:none; }
.ql-row { display:grid; gap:6px 8px; align-items:center; padding:14px 0; border-top:1px solid #eee; grid-template-columns:minmax(0,1fr) auto;
  grid-template-areas:"no total" "client status" "date acts" "person acts"; }
.ql-row.draft { grid-template-areas:"no total" "client person" "date acts"; }
.ql-row > * { min-width:0; }
.ql-no { grid-area:no; } .ql-client { grid-area:client; } .ql-date { grid-area:date; } .ql-person { grid-area:person; }
.ql-total { grid-area:total; text-align:right; font-weight:700; white-space:nowrap; font-variant-numeric:tabular-nums; }
.ql-status { grid-area:status; justify-self:end; }
.ql-acts { grid-area:acts; justify-self:end; display:flex; gap:4px; }
.ql-cut { display:block; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.ql-sub { color:#707070; font-size:12px; }
.ql-date, .ql-person { color:#707070; font-size:12px; }
.ql-row.draft .ql-person { text-align:right; }
.ql a.ql-link { color:#222; font-weight:700; text-decoration:none; }
.ql a.ql-link:hover { color:#946c00; }
.ql-status select { height:28px; padding:0 24px 0 10px; border:0; border-radius:999px; font:inherit; font-size:12px; font-weight:600; cursor:pointer; appearance:none; }

/* coloured action icons */
.ql .ql-act { display:inline-flex; align-items:center; justify-content:center; flex:0 0 var(--act); width:var(--act); height:var(--act); padding:0; border:0; border-radius:8px; color:var(--c); background:var(--b); cursor:pointer; text-decoration:none; touch-action:manipulation; transition:background .12s, color .12s; }
.ql .ql-act:hover { color:#fff; background:var(--c); }
.ql-act.view { --c:#2f5fd0; --b:#eaf0fd; }
.ql-act.edit { --c:#a87900; --b:#fbf1d8; }
.ql-act.copy { --c:#1f8a4c; --b:#e8f6ee; }
.ql-act.del  { --c:#d03a3a; --b:#fdecec; }
.ql-act:focus-visible, .ql-tab:focus-visible, .ql-status select:focus-visible { outline:2px solid #d3a01d; outline-offset:1px; }
.ql-empty { padding:40px 10px; border-top:1px solid #eee; color:#707070; text-align:center; }

/* phone: tabs share the full width, count under the name */
@container (max-width:519px) {
  .ql-tabs { flex:1 1 100%; }
  .ql-tab { flex:1 1 auto; flex-direction:column; gap:0; height:42px; padding:0 4px; line-height:1.25; }
  .ql-tools select { flex:1 1 100%; }
}
/* tablet: two lines */
@container (min-width:620px) {
  .ql-row { gap:6px 14px; grid-template-columns:minmax(0,1.3fr) minmax(0,1fr) 104px calc(4 * var(--act) + 12px);
    grid-template-areas:"no client total acts" "date person . status"; }
  .ql-row.draft { grid-template-areas:"no client total acts" "date person . ."; }
  .ql-row.draft .ql-person { text-align:left; }
}
/* wide: one line with headings */
@container (min-width:900px) {
  .ql-head, .ql-row, .ql-row.draft { display:grid; gap:14px; padding:12px 8px;
    grid-template-columns:minmax(0,1.6fr) minmax(0,1.5fr) 84px minmax(0,1fr) 100px 100px calc(4 * var(--act) + 12px);
    grid-template-areas:"no client date person total status acts"; }
  .ql-head { padding:8px; color:#707070; font-size:12px; font-weight:600; }
  .ql-head .ql-total { font-weight:600; }
  .ql-head .ql-status { justify-self:start; }
  .ql-row:hover { background:#fafafa; }
  .ql-status { justify-self:start; }
  .ql-date, .ql-person { font-size:13px; }
}
@media (max-width:640px) { .ql { padding:14px; } }
/* touch screens: bigger targets, and 16px text so iPad / iPhone don't zoom in */
@media (pointer:coarse) {
  .ql { --act:40px; }
  .ql input, .ql .ql-tools select { font-size:16px !important; }
  .ql-tools select, .ql-tools label { height:42px !important; }
  .ql-tab { height:40px; }
  .ql-status select { height:34px; font-size:16px; padding-left:12px; }
}
`;

const PAGE_SIZES = [10, 25, 50, 100];

/** Page numbers with gaps: 1 … 4 5 6 … 20 */
const pageList = (page, total) => {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const out = [1];
  const from = Math.max(2, page - 1);
  const to = Math.min(total - 1, page + 1);
  if (from > 2) out.push("…");
  for (let i = from; i <= to; i++) out.push(i);
  if (to < total - 1) out.push("…");
  out.push(total);
  return out;
};

const caret = (color) =>
  `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='8' height='5' fill='none' stroke='${encodeURIComponent(color)}' stroke-width='1.5'%3E%3Cpath d='m1 1 3 3 3-3'/%3E%3C/svg%3E") no-repeat right 9px center`;

const Icon = ({ d, size = 15 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);
const ICON = {
  edit: "M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4",
  view: "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  copy: "M9 9h11v11H9zM5 15H4V4h11v1",
  trash: "M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-5-5",
  plus: "M12 5v14M5 12h14",
  prev: "M15 18l-6-6 6-6",
  next: "M9 18l6-6-6-6",
};

/* Coloured icon for one action: a link when it has href, otherwise a button */
const Action = ({ type, icon, label, href, onClick }) =>
  href ? (
    <Link href={href} className={`ql-act ${type}`} title={label} aria-label={label}><Icon d={icon} size={16} /></Link>
  ) : (
    <button type="button" className={`ql-act ${type}`} title={label} aria-label={label} onClick={onClick}>
      <Icon d={icon} size={16} />
    </button>
  );

/* ---------- Formatting ---------- */

const formatQuotationNo = (no) => {
  if (!no) return "N/A";
  return /^\d+$/.test(no) ? `PLQOT-${no}` : no;
};
const money = (v) =>
  `₹${(Number(v) || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
const formatDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "N/A";
/** Total with GST (older rows only have amount_with_gst) */
const totalOf = (q) => Number(q.amount_including_gst ?? q.amount_with_gst) || 0;

const SORTS = [
  ["latest", "Newest first"],
  ["oldest", "Oldest first"],
  ["amount_high", "Amount: high to low"],
  ["amount_low", "Amount: low to high"],
];

/* ================================================================== */

const GetQuotationTables = () => {
  const [quotations, setQuotations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState(""); // "" = all, "drafts" = unpublished drafts
  const [drafts, setDrafts] = useState([]);
  const [draftsLoading, setDraftsLoading] = useState(true);
  const [sortOrder, setSortOrder] = useState("latest");
  const [userDetails, setUserDetails] = useState(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  useEffect(() => {
    const cookie = Cookies.get("user_details");
    if (cookie) {
      try { setUserDetails(JSON.parse(cookie)); } catch (_) {}
    }
  }, []);

  const fetchAllClients = async () => {
    try {
      const response = await axios.get(`${API_URL}/clients/`, { withCredentials: true });
      return response.data.reduce((acc, client) => {
        acc[client.id] = client.businessname;
        return acc;
      }, {});
    } catch (error) {
      console.error("Failed to fetch clients:", error);
      toast.error("Failed to load client data!");
      return {};
    }
  };

  useEffect(() => {
    const fetchQuotations = async () => {
      try {
        const [quotationsResponse, clientsMap] = await Promise.all([
          axios.get(`${API_URL}/quotation/`, { withCredentials: true }),
          fetchAllClients(),
        ]);
        setQuotations(
          quotationsResponse.data
            .map((q) => ({ ...q, client_name: clientsMap[q.client_id] || null, status: q.status || "Active" }))
            .sort((a, b) => b.quotation_id - a.quotation_id)
        );
      } catch (error) {
        toast.error("Failed to load quotations!");
        console.error("Fetch error:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchQuotations();

    // Unpublished drafts saved from the New quotation page
    axios
      .get(`${API_URL}/quotation-drafts/`)
      .then((res) => setDrafts(Array.isArray(res.data) ? res.data : []))
      .catch((err) => console.error("Drafts fetch error:", err))
      .finally(() => setDraftsLoading(false));
  }, []);

  const handleDelete = async (quotationId) => {
    if (!confirm("Are you sure you want to delete this quotation?")) return;
    try {
      const response = await axios.delete(`${API_URL}/quotation/${quotationId}/`, { withCredentials: true });
      if (response.status === 204 || response.status === 200) {
        setQuotations((prev) => prev.filter((q) => q.quotation_id !== quotationId));
        toast.success("Quotation deleted successfully!");
      }
    } catch (error) {
      toast.error(`Failed to delete quotation: ${error.message}`);
      console.error("Delete error:", error);
    }
  };

  const handleClone = async (quotationId) => {
    if (!confirm("Are you sure you want to clone this quotation?")) return;
    try {
      const response = await axios.post(`${API_URL}/quotation/${quotationId}/clone`, {}, { withCredentials: true });
      if (response.status === 200 || response.status === 201) {
        const newQuotation = {
          ...response.data,
          client_name: quotations.find((q) => q.quotation_id === quotationId)?.client_name || null,
          status: response.data.status || "Active",
        };
        setQuotations((prev) => [newQuotation, ...prev].sort((a, b) => b.quotation_id - a.quotation_id));
        toast.success("Quotation cloned successfully!");
      }
    } catch (error) {
      toast.error(`Failed to clone quotation: ${error.message}`);
      console.error("Clone error:", error);
    }
  };

  const handleStatusChange = async (quotationId, newStatus) => {
    try {
      const response = await axios.put(
        `${API_URL}/quotation/${quotationId}/`,
        { status: newStatus },
        { withCredentials: true }
      );
      if (response.status === 200 || response.status === 201) {
        setQuotations((prev) => prev.map((q) => (q.quotation_id === quotationId ? { ...q, status: newStatus } : q)));
        toast.success(`Status updated to ${newStatus}`);
      }
    } catch (error) {
      toast.error(`Failed to update status: ${error.message}`);
      console.error("Status update error:", error);
    }
  };

  const statusCounts = useMemo(
    () => quotations.reduce((acc, q) => { acc[statusKey(q.status)] += 1; return acc; }, { active: 0, mature: 0, lost: 0 }),
    [quotations]
  );

  const filteredQuotations = useMemo(() => {
    const term = searchQuery.trim().toLowerCase();
    return quotations
      .filter((q) => {
        if (statusFilter && statusKey(q.status) !== statusFilter) return false;
        if (!term) return true;
        return [q.quotation_no, formatQuotationNo(q.quotation_no), q.quotation_id, q.client_name, q.businessname, q.salesperson, q.subject, q.created_by]
          .some((v) => String(v ?? "").toLowerCase().includes(term));
      })
      .sort((a, b) => {
        if (sortOrder === "oldest") return a.quotation_id - b.quotation_id;
        if (sortOrder === "amount_high") return totalOf(b) - totalOf(a);
        if (sortOrder === "amount_low") return totalOf(a) - totalOf(b);
        return b.quotation_id - a.quotation_id;
      });
  }, [quotations, searchQuery, statusFilter, sortOrder]);

  // Back to page 1 whenever the search, filter, sort or page size changes
  useEffect(() => setPage(1), [searchQuery, statusFilter, sortOrder, pageSize]);

  const totalPages = Math.max(1, Math.ceil(filteredQuotations.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * pageSize;
  const pageRows = filteredQuotations.slice(start, start + pageSize);

  const handleDeleteDraft = async (id) => {
    if (!confirm("Delete this draft? This can't be undone.")) return;
    try {
      await axios.delete(`${API_URL}/quotation-drafts/${id}`);
      setDrafts((prev) => prev.filter((d) => d.id !== id));
      toast.success("Draft deleted");
    } catch (error) {
      toast.error(`Failed to delete draft: ${error.message}`);
    }
  };

  const shownDrafts = useMemo(() => {
    const term = searchQuery.trim().toLowerCase();
    if (!term) return drafts;
    return drafts.filter((d) =>
      [d.id, d.title, d.client_name, d.created_by].some((v) => String(v ?? "").toLowerCase().includes(term))
    );
  }, [drafts, searchQuery]);

  const tabs = [
    ["", "All", quotations.length],
    ["active", "Active", statusCounts.active],
    ["mature", "Mature", statusCounts.mature],
    ["lost", "Lost", statusCounts.lost],
    ["drafts", "Drafts", drafts.length],
  ];

  return (
    <section className="ql" style={S.card}>
      <style>{CSS}</style>

      {/* ---------- Header ---------- */}
      <header style={S.head}>
        <div>
          <h1 style={S.title}>Quotations</h1>
          <div style={S.sub}>
            {loading ? "Loading…" : `${quotations.length.toLocaleString("en-IN")} total`}
            {userDetails?.name && ` · signed in as ${userDetails.name}`}
          </div>
        </div>
        <Link href="/addquotation" style={S.addBtn}>
          <Icon d={ICON.plus} /> New quotation
        </Link>
      </header>

      {/* ---------- Search, status, sort ---------- */}
      <div className="ql-tools" style={S.tools}>
        <label style={S.searchWrap}>
          <Icon d={ICON.search} size={14} />
          <input
            type="search" style={S.search} value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search number, client, salesperson…"
            aria-label="Search quotations"
          />
          {searchQuery && (
            <button type="button" style={S.clear} onClick={() => setSearchQuery("")} aria-label="Clear search">×</button>
          )}
        </label>

        <div className="ql-tabs" role="tablist" aria-label="Filter by status">
          {tabs.map(([key, label, count]) => (
            <button key={key || "all"} type="button" role="tab" aria-selected={statusFilter === key}
              className="ql-tab" onClick={() => setStatusFilter(key)}>
              {label} <i>{count}</i>
            </button>
          ))}
        </div>

        <select style={S.sort} value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} aria-label="Sort">
          {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </div>

      {/* ---------- Drafts ---------- */}
      {statusFilter === "drafts" && (
        <div>
          {shownDrafts.map((d) => (
            <div className="ql-row draft" key={d.id}>
              <div className="ql-no">
                <Link href={`/addquotation?draft=${d.id}`} className="ql-link ql-cut">{d.title || "Untitled draft"}</Link>
                <span className="ql-sub ql-cut">Draft #{d.id}{d.created_by ? ` · by ${d.created_by}` : ""}</span>
              </div>
              <div className="ql-client ql-cut" title={d.client_name}>{d.client_name || "—"}</div>
              <div className="ql-date">{formatDate(d.updated_at || d.created_at)}</div>
              <div className="ql-person">{Number(d.item_count) || 0} {Number(d.item_count) === 1 ? "item" : "items"}</div>
              <div className="ql-total">{money(d.total)}</div>
              <div className="ql-acts">
                <Action type="edit" icon={ICON.edit} label={`Continue draft ${d.id}`} href={`/addquotation?draft=${d.id}`} />
                <Action type="del" icon={ICON.trash} label={`Delete draft ${d.id}`} onClick={() => handleDeleteDraft(d.id)} />
              </div>
            </div>
          ))}
          {!draftsLoading && shownDrafts.length === 0 && (
            <div className="ql-empty">
              {drafts.length ? "No drafts match your search." : "No drafts. On a new quotation, press “Save draft” to keep it here."}
            </div>
          )}
          {draftsLoading && <div className="ql-empty">Loading drafts…</div>}
        </div>
      )}

      {/* ---------- Quotations ---------- */}
      {statusFilter !== "drafts" && (<>
      <div>
        {pageRows.length > 0 && (
          <div className="ql-head" aria-hidden="true">
            <span className="ql-no">Quotation</span>
            <span className="ql-client">Client</span>
            <span className="ql-date" style={{ fontSize: 12 }}>Date</span>
            <span className="ql-person" style={{ fontSize: 12 }}>Salesperson</span>
            <span className="ql-total">Total</span>
            <span className="ql-status">Status</span>
            <span className="ql-acts" />
          </div>
        )}
        {pageRows.map((q) => {
          const st = STATUS[statusKey(q.status)];
          const no = formatQuotationNo(q.quotation_no);
          const client = q.client_name || q.businessname || "—";
          return (
            <div className="ql-row" key={q.quotation_id}>
              <div className="ql-no">
                <Link href={`/viewquotation/${q.quotation_id}`} className="ql-link ql-cut">{no}</Link>
                {q.subject && <span className="ql-sub ql-cut" title={q.subject}>{q.subject}</span>}
              </div>
              <div className="ql-client ql-cut" title={client}>{client}</div>
              <div className="ql-date" title={q.created_at ? new Date(q.created_at).toLocaleString("en-IN") : ""}>{formatDate(q.created_at)}</div>
              <div className="ql-person ql-cut" title={q.created_by ? `Created by ${q.created_by}` : ""}>{q.salesperson || "—"}</div>
              <div className="ql-total" title={`${money(q.without_gst)} + GST ${money(q.gst_amount)}`}>{money(totalOf(q))}</div>
              <div className="ql-status">
                <select
                  value={st.label}
                  onChange={(e) => handleStatusChange(q.quotation_id, e.target.value)}
                  style={{ color: st.color, background: `${st.bg} ${caret(st.color)}` }}
                  aria-label={`Status for ${no}`}
                >
                  {Object.values(STATUS).map((s) => <option key={s.label} value={s.label}>{s.label}</option>)}
                </select>
              </div>
              <div className="ql-acts">
                <Action type="view" icon={ICON.view} label={`View ${no}`} href={`/viewquotation/${q.quotation_id}`} />
                <Action type="edit" icon={ICON.edit} label={`Edit ${no}`} href={`/editquotation/${q.quotation_id}`} />
                <Action type="copy" icon={ICON.copy} label={`Clone ${no}`} onClick={() => handleClone(q.quotation_id)} />
                <Action type="del" icon={ICON.trash} label={`Delete ${no}`} onClick={() => handleDelete(q.quotation_id)} />
              </div>
            </div>
          );
        })}

        {!loading && filteredQuotations.length === 0 && (
          <div className="ql-empty">
            {quotations.length ? "No quotations match your search." : "No quotations yet — create your first one."}
          </div>
        )}
        {loading && <div className="ql-empty">Loading quotations…</div>}
      </div>

      {!loading && filteredQuotations.length > 0 && (
        <nav style={S.pager} aria-label="Pagination">
          <div style={S.pagerLeft}>
            <span>
              {start + 1}–{Math.min(start + pageSize, filteredQuotations.length)} of{" "}
              {filteredQuotations.length.toLocaleString("en-IN")}
              {filteredQuotations.length !== quotations.length && ` (filtered from ${quotations.length})`}
            </span>
            <select style={S.pageSize} value={pageSize} onChange={(e) => setPageSize(Number(e.target.value))}
              aria-label="Rows per page">
              {PAGE_SIZES.map((n) => <option key={n} value={n}>{n} / page</option>)}
            </select>
          </div>

          {totalPages > 1 && (
            <div style={S.pagerBtns}>
              <button type="button" style={{ ...S.pageBtn, ...(currentPage === 1 ? S.pageOff : null) }}
                disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)} aria-label="Previous page">
                <Icon d={ICON.prev} size={13} />
              </button>
              {pageList(currentPage, totalPages).map((n, i) =>
                n === "…" ? (
                  <span key={`gap-${i}`} style={S.pageGap}>…</span>
                ) : (
                  <button key={n} type="button" style={n === currentPage ? { ...S.pageBtn, ...S.pageOn } : S.pageBtn}
                    aria-current={n === currentPage ? "page" : undefined} onClick={() => setPage(n)}>
                    {n}
                  </button>
                )
              )}
              <button type="button" style={{ ...S.pageBtn, ...(currentPage === totalPages ? S.pageOff : null) }}
                disabled={currentPage === totalPages} onClick={() => setPage(currentPage + 1)} aria-label="Next page">
                <Icon d={ICON.next} size={13} />
              </button>
            </div>
          )}
        </nav>
      )}
      </>)}
    </section>
  );
};

export default GetQuotationTables;