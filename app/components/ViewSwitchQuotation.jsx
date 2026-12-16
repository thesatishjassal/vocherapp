// components/ClientViewQuotation.js - Client Component (Switch quotation view)
"use client";
import axios from "axios";
import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import Cookies from "js-cookie";
import SwithcQuotationItemsTable from "./SwitchQuotationItemsTable";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

/* ------------------------------------------------------------------ */
/*  Company details (edit here) – same as the lighting quotation view  */
/* ------------------------------------------------------------------ */
const COMPANY = {
  name: "PANVIK LIGHTING",
  addressLines: [
    "Nakodar Road, Near Ravidass Chowk,",
    "Jalandhar City-144003, Punjab",
  ],
  gst: "03ADWPG0246P1Z8",
  phone: "+91 9417281252 / 9815037755",
  email: "sales@panvik.com",
  website: "www.panvik.com",
  bank: "PANVIK LIGHTING, ICICI BANK, A/C No. 7777-0535-3121, IFSC Code: ICIC0001510, Jalandhar.",
};

/* ---------- view preferences (remembered on this computer) ---------- */
const readPref = (k, fallback) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? fallback; } catch { return fallback; } };
const writePref = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
// columns that always stay (matched against the table heading text)
const LOCKED_COL = /^(sr|sr\.? ?no\.?|s\.?\s?no\.?|#|item name|description|qty|quantity|total( amount)?|amount)$/i;

/* ------------------------------------------------------------------ */
/*  Embedded CSS – "pvq-" = same look as the lighting quotation view,  */
/*  "cvq-" = the small toolbar (not printed)                           */
/* ------------------------------------------------------------------ */
const PVQ_CSS = `
.pvq-root{
  --pvq-maroon:#7a0a0a;
  --pvq-red:#c0141b;
  --pvq-gold:#d4a91c;
  --pvq-ink:#1c1c1c;
  --pvq-muted:#555;
  --pvq-soft:#faf6f0;
  font-family:"Segoe UI",Arial,Helvetica,sans-serif;
  color:var(--pvq-ink);
  max-width:900px;
  margin:16px auto;
  padding:0 8px;
  box-sizing:border-box;
  -webkit-print-color-adjust:exact;
  print-color-adjust:exact;
}
.pvq-root *,.pvq-root *::before,.pvq-root *::after{box-sizing:border-box}
.pvq-root p{margin:0;font-size:12px}
.pvq-status{padding:32px 16px;text-align:center;font-size:15px}

/* Sheet */
.pvq-sheet{background:#fff;border:1px solid var(--pvq-ink);overflow:hidden}

/* Header */
.pvq-head{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;padding:14px 16px 10px}
.pvq-brand{flex:1 1 55%;min-width:0}
.pvq-logo{display:block;width:100%;max-width:170px;height:auto}
.pvq-brand-line{display:flex;align-items:center;gap:10px;margin:10px auto}
.pvq-brand-line::before,.pvq-brand-line::after{content:"";flex:1;height:2px;background:var(--pvq-gold)}
.pvq-brand-name{color:var(--pvq-gold);font-weight:700;font-size:clamp(15px,3.2vw,24px);letter-spacing:.18em;white-space:nowrap}
.pvq-head-right{text-align:right}
.pvq-title{margin:0;font-size:clamp(20px,4vw,27px);font-weight:400;letter-spacing:.08em;text-transform:uppercase}
.pvq-meta{margin-top:6px;font-size:14px;line-height:1.6}
.pvq-meta b{font-weight:700}
.pvq-bar{height:14px;background:var(--pvq-maroon)}

/* Client + company */
.pvq-parties{display:flex;justify-content:space-between;align-items:flex-start;gap:20px;padding:12px 16px 6px}
.pvq-client{flex:1 1 50%;min-width:0}
.pvq-heading{margin:0 0 8px;font-size:18px;font-weight:700}
.pvq-details{display:grid;grid-template-columns:max-content 1fr;gap:4px 16px;margin:0;font-size:14px}
.pvq-details dt{margin:0;font-weight:400}
.pvq-details dd{margin:0;font-weight:700;overflow-wrap:anywhere}
.pvq-company{flex:1 1 50%;min-width:0;text-align:right;font-size:14px;line-height:1.75}
.pvq-company a{color:inherit;text-decoration:none}

/* Subject row */
.pvq-subject-row{display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap;gap:6px 16px;padding:8px 16px 10px;font-size:14px}
.pvq-subject-row b{font-weight:700}

/* Items table (styles the SwitchQuotationItemsTable output) */
.pvq-table-scroll{overflow-x:auto;-webkit-overflow-scrolling:touch}
.pvq-table-scroll table{width:100%;min-width:640px;border-collapse:collapse;font-size:13px;margin:0}
.pvq-table-scroll thead th,.pvq-table-scroll thead td{
  background:var(--pvq-maroon);color:#fff!important;font-weight:700;text-align:center;padding:8px 6px;line-height:1.2;
  border:0!important;border-left:1px solid #e3e3e7!important;
}
.pvq-table-scroll thead th:first-child{border-left:0!important}
.pvq-table-scroll tbody td,.pvq-table-scroll tfoot td{
  padding:10px 6px;text-align:center;vertical-align:middle;border:1px solid var(--pvq-ink);background:#fff;
}
.pvq-table-scroll tbody td:first-child{border-left:0}
.pvq-table-scroll tbody td:last-child{border-right:0;font-weight:700}
.pvq-table-scroll img{max-width:70px;max-height:60px;height:auto;object-fit:contain}

/* Totals */
.pvq-footer{display:flex;justify-content:flex-end;padding:14px 16px}
.pvq-totals{width:100%;max-width:340px;border-collapse:collapse;font-size:14px}
.pvq-totals td{padding:6px 10px;font-weight:600}
.pvq-totals td:last-child{text-align:right;white-space:nowrap}
.pvq-totals tr + tr td{border-top:1px solid #e3d9c6}
.pvq-total-row td{font-size:15px;font-weight:700;border-top:0!important}
.pvq-discount td{color:var(--pvq-red)}

/* Thank-you + terms */
.pvq-thanks{padding:0 16px 12px;font-size:14px;font-style:italic;font-weight:700}
.pvq-terms{margin:0 16px 16px;padding:12px 14px;font-size:13px;line-height:1.55}
.pvq-terms-title{margin:0 0 8px;font-size:15px;font-weight:700;color:var(--pvq-maroon)}
.pvq-terms p + p{margin-top:6px}
.pvq-terms hr{border:0;border-top:1px solid #dccfb4;margin:12px 0 8px}
.pvq-sign{display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;color:var(--pvq-ink)}
.pvq-remarks{padding:0 16px 12px;font-size:13px;white-space:pre-wrap}

/* Toolbar (screen only) */
.cvq-bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:0 0 10px;padding:10px 12px;border:1px solid #e6e1d6;border-radius:10px;background:#fcfbf8;font-family:"Segoe UI",Arial,sans-serif;font-size:13px}
.cvq-title{font-weight:700;color:#333;margin-right:4px}
.cvq-sp{flex:1}
.cvq-btn{display:inline-flex;align-items:center;gap:6px;height:34px;padding:0 12px;border:1px solid #d9d9d9;border-radius:8px;background:#fff;color:#333;font:inherit;font-weight:600;cursor:pointer;white-space:nowrap}
.cvq-btn:hover{border-color:var(--pvq-gold)}
.cvq-btn.pri{border-color:var(--pvq-maroon);background:var(--pvq-maroon);color:#fff}
.cvq-btn.pri:hover{background:var(--pvq-red)}
.cvq-btn b{min-width:18px;height:18px;padding:0 6px;border-radius:999px;background:var(--pvq-gold);color:#fff;font-size:11px;line-height:18px}
.cvq-drop{position:relative}
.cvq-menu{position:absolute;left:0;top:calc(100% + 6px);z-index:50;width:230px;padding:8px;border:1px solid #e3e3e3;border-radius:10px;background:#fff;box-shadow:0 10px 28px rgba(0,0,0,.16)}
.cvq-menu label{display:flex;align-items:center;gap:8px;margin:0;padding:7px 8px;border-radius:6px;font-size:13px;font-weight:400;cursor:pointer}
.cvq-menu label:hover{background:var(--pvq-soft)}
.cvq-menu label.lock{color:#aaa;cursor:default}
.cvq-menu label.lock:hover{background:none}
.cvq-menu input{margin:0;accent-color:var(--pvq-maroon)}
.cvq-empty{padding:8px;color:#999;font-size:12px}
.cvq-mfoot{display:flex;justify-content:space-between;margin-top:6px;padding:8px 8px 2px;border-top:1px solid #eee}
.cvq-mfoot button{border:0;background:none;padding:0;color:var(--pvq-maroon);font:inherit;font-size:12px;font-weight:700;cursor:pointer}

/* Tablet & mobile */
@media (max-width:768px){
  .pvq-root{padding:0 6px;margin:8px auto}
  .pvq-head,.pvq-parties{padding-left:12px;padding-right:12px}
  .pvq-subject-row,.pvq-footer{padding-left:12px;padding-right:12px}
  .pvq-thanks{padding-left:12px;padding-right:12px}
  .pvq-terms{margin-left:12px;margin-right:12px}
}
@media (max-width:600px){
  .pvq-head{flex-direction:column;gap:8px}
  .pvq-head-right{text-align:left;width:100%}
  .pvq-brand{width:100%;flex-basis:auto}
  .pvq-parties{flex-direction:column;gap:14px}
  .pvq-company{text-align:left;width:100%}
  .pvq-subject-row{flex-direction:column;gap:4px}
  .pvq-totals{max-width:none}
}

/* Print */
@media print{
  .pvq-no-print,.cvq-bar{display:none!important}
  .pvq-root{margin:0;padding:0;max-width:none}
  .pvq-sheet{border:0}
}
`;

const money = (v) =>
  `₹${(Number(v) || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const showText = (v) => v && String(v).trim() && !["0", "N/A", "NULL"].includes(String(v).trim().toUpperCase());

export default function ClientViewQuotation({ quote }) {
  const [userDetails, setUserDetails] = useState(null);
  const [quotation, setQuotation] = useState(null);
  const [client, setClient] = useState(null);
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  /* ---------------- view preferences ---------------- */
  const [hiddenCols, setHiddenCols] = useState([]);   // heading texts of hidden columns
  const [cols, setCols] = useState([]);               // headings found in the items table
  const [showTerms, setShowTerms] = useState(true);
  const [showRemarks, setShowRemarks] = useState(true);
  const [menu, setMenu] = useState("");               // "cols" | "sections" | ""
  const itemsRef = useRef(null);
  const barRef = useRef(null);

  useEffect(() => {
    setHiddenCols(readPref("cvq-hidden-cols", []));
    setShowTerms(readPref("cvq-show-terms", true));
    setShowRemarks(readPref("cvq-show-remarks", true));
  }, []);
  useEffect(() => { writePref("cvq-hidden-cols", hiddenCols); }, [hiddenCols]);
  useEffect(() => { writePref("cvq-show-terms", showTerms); }, [showTerms]);
  useEffect(() => { writePref("cvq-show-remarks", showRemarks); }, [showRemarks]);

  // close menus on outside click / Esc
  useEffect(() => {
    if (!menu) return;
    const off = (e) => { if (barRef.current && !barRef.current.contains(e.target)) setMenu(""); };
    const esc = (e) => { if (e.key === "Escape") setMenu(""); };
    document.addEventListener("mousedown", off);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", off); document.removeEventListener("keydown", esc); };
  }, [menu]);

  // positions (1-based) of the hidden columns
  const hiddenIdx = useMemo(
    () => cols.map((l, i) => (l && hiddenCols.includes(l) ? i + 1 : 0)).filter(Boolean),
    [cols, hiddenCols]
  );
  const hiddenIdxRef = useRef(hiddenIdx);
  hiddenIdxRef.current = hiddenIdx;

  // Rows with merged cells (e.g. "Sub Total") get their span shortened by the hidden columns they cover
  const fixSpans = useCallback(() => {
    const box = itemsRef.current;
    if (!box) return;
    const hid = hiddenIdxRef.current;
    box.querySelectorAll("tr").forEach((tr) => {
      const cells = Array.from(tr.cells);
      if (!cells.some((c) => c.colSpan > 1 || c.dataset.cvqSpan)) return;
      let pos = 1;
      cells.forEach((cell) => {
        const span = Number(cell.dataset.cvqSpan || cell.colSpan || 1);
        cell.dataset.cvqSpan = span;
        const covered = hid.filter((n) => n >= pos && n < pos + span).length;
        if (span - covered <= 0) cell.style.display = "none";
        else { cell.style.display = ""; cell.colSpan = span - covered; }
        pos += span;
      });
    });
  }, []);

  // read the column headings once the items table has loaded (it fetches its own data)
  useEffect(() => {
    const box = itemsRef.current;
    if (!box) return;
    const scan = () => {
      const ths = box.querySelectorAll("thead th");
      const labels = Array.from(ths).map((th) => th.textContent.replace(/\s+/g, " ").trim());
      setCols((prev) => (prev.join("|") === labels.join("|") ? prev : labels));
      fixSpans();
    };
    scan();
    const mo = new MutationObserver(scan);
    mo.observe(box, { childList: true, subtree: true });
    return () => mo.disconnect();
  }, [quotation, fixSpans]);
  useEffect(() => { fixSpans(); }, [hiddenIdx, fixSpans]);

  // hides the chosen columns (by position) on screen and in print
  const hideCss = useMemo(() => {
    const row = (part) => `.cvq-items ${part} tr:not(:has(> [colspan]:not([colspan="1"])))`;
    return hiddenIdx
      .map((n) => `${row("thead")} > :nth-child(${n}), ${row("tbody")} > :nth-child(${n}) { display:none !important; }`)
      .join("\n");
  }, [hiddenIdx]);
  const toggleCol = (l) => setHiddenCols((h) => (h.includes(l) ? h.filter((x) => x !== l) : [...h, l]));
  const hiddenCount = cols.filter((l) => l && hiddenCols.includes(l)).length;

  /* ---------------- Salesperson from cookie ---------------- */
  useEffect(() => {
    const userDetailsCookie = Cookies.get("user_details");
    if (userDetailsCookie) {
      try {
        setUserDetails(JSON.parse(userDetailsCookie));
      } catch (err) {
        console.error("Invalid cookie JSON:", err);
      }
    }
  }, []);

  /* ---------------- GST + additional discount ----------------
     Uses the saved discount fields when the API returns them; otherwise works the discount
     out from the totals (amount + GST - final total), so older quotations still show it. */
  const totals = useMemo(() => {
    if (!quotation) return null;
    const base = Number(quotation.without_gst) || 0;
    const gst = Number(quotation.gst_amount) || 0;
    const total = Number(quotation.amount_with_gst) || 0;
    const beforeDiscount = base + gst;

    let discAmt = Number(quotation.additional_discount_amount) || 0;
    let discPct = Number(quotation.additional_discount_percentage) || 0;
    if (!discAmt) {
      const diff = beforeDiscount - total;
      if (diff >= 1.5) discAmt = diff;           // ignore tiny rounding differences
    }
    if (discAmt && !discPct && beforeDiscount) discPct = (discAmt / beforeDiscount) * 100;

    const gstPct = quotation.gst_percentage != null && Number(quotation.gst_percentage) > 0
      ? Number(quotation.gst_percentage)
      : base ? (gst / base) * 100 : 0;

    return {
      base, gst, total, discAmt,
      discPct: Math.round(discPct * 100) / 100,
      gstPct: Math.round(gstPct * 100) / 100,
    };
  }, [quotation]);

  /* ---------------- Fetch quotation + client ---------------- */
  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        setError(null);
        const quotationResponse = await axios.get(`${API_URL}/switch-quotations/${quote}`, { withCredentials: true });
        if (quotationResponse.data) {
          setQuotation(quotationResponse.data);
          if (quotationResponse.data.client_id) {
            const clientResponse = await axios.get(`${API_URL}/clients/`, { withCredentials: true });
            const foundClient = clientResponse.data.find((c) => c.id === quotationResponse.data.client_id);
            setClient(foundClient);
            if (!foundClient) setError("Client not found!");
          }
        } else {
          setError("No quotation found!");
        }
      } catch (err) {
        setError("Failed to load quotation details!");
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    };
    if (quote) fetchData();
  }, [quote]);

  /* ---------------- Guard states ---------------- */
  if (isLoading || error || !quotation) {
    return (
      <div className="pvq-root">
        <style>{PVQ_CSS}</style>
        <div className="pvq-status">
          {isLoading ? (
            <div className="app-loading">
              <div className="app-loading__spinner" aria-label="Loading" />
            </div>
          ) : (
            error || "No quotation found!"
          )}
        </div>
      </div>
    );
  }

  const quoteDate = quotation?.created_at ? new Date(quotation.created_at) : new Date();
  const salesperson = showText(quotation?.salesperson) ? quotation.salesperson : userDetails?.name;
  // Saved number first. If none is saved, use the logged-in user's, but only when they are the salesperson.
  const isOwnQuotation = !!salesperson && salesperson.trim() === userDetails?.name?.trim();
  const salespersonPhone = quotation?.salesperson_phone ?? (isOwnQuotation ? userDetails?.phone : null);
  const gstAdded = totals && totals.gst > 0;

  return (
    <div className="pvq-root">
      <style>{PVQ_CSS}</style>
      {hideCss && <style>{hideCss}</style>}

      {/* ===== Toolbar (not printed) ===== */}
      <div className="cvq-bar pvq-no-print" ref={barRef}>
        <span className="cvq-title">{quotation.quotation_no}</span>

        <div className="cvq-drop">
          <button type="button" className="cvq-btn" onClick={() => setMenu(menu === "cols" ? "" : "cols")} aria-expanded={menu === "cols"}>
            <i className="fa-solid fa-table-columns" /> Columns {hiddenCount > 0 && <b>{hiddenCount} hidden</b>}
          </button>
          {menu === "cols" && (
            <div className="cvq-menu" role="menu">
              {cols.filter(Boolean).length === 0 && <div className="cvq-empty">Columns appear once the items load.</div>}
              {cols.map((l, i) => l && (
                <label key={l + i} className={LOCKED_COL.test(l) ? "lock" : ""} title={LOCKED_COL.test(l) ? "Always shown" : ""}>
                  <input type="checkbox" checked={!hiddenCols.includes(l)} disabled={LOCKED_COL.test(l)} onChange={() => toggleCol(l)} />
                  {l}
                </label>
              ))}
              <div className="cvq-mfoot">
                <button type="button" onClick={() => setHiddenCols([])}>Show all</button>
                <button type="button" onClick={() => setMenu("")}>Done</button>
              </div>
            </div>
          )}
        </div>

        <div className="cvq-drop">
          <button type="button" className="cvq-btn" onClick={() => setMenu(menu === "sections" ? "" : "sections")} aria-expanded={menu === "sections"}>
            <i className="fa-solid fa-layer-group" /> Sections
          </button>
          {menu === "sections" && (
            <div className="cvq-menu" role="menu">
              <label><input type="checkbox" checked={showRemarks} onChange={() => setShowRemarks((v) => !v)} /> Remarks</label>
              <label><input type="checkbox" checked={showTerms} onChange={() => setShowTerms((v) => !v)} /> Terms &amp; Conditions</label>
              <div className="cvq-mfoot">
                <button type="button" onClick={() => { setShowRemarks(true); setShowTerms(true); }}>Show all</button>
                <button type="button" onClick={() => setMenu("")}>Done</button>
              </div>
            </div>
          )}
        </div>

        <span className="cvq-sp" />
        <button type="button" className="cvq-btn pri" onClick={() => window.print()}>
          <i className="fa-solid fa-print" /> Print
        </button>
      </div>

      <div className="pvq-sheet">
        {/* ===== Header ===== */}
        <div className="pvq-head">
          <div className="pvq-brand">
            <img className="pvq-logo" src="/assets/img/panvik_colored_logo.png" alt="Panvik logo" />
          </div>
          <div className="pvq-head-right">
            <h1 className="pvq-title">Switch Quotation</h1>
            <p className="pvq-meta">
              Quotation No: <b>{quotation.quotation_no}</b>
            </p>
            <p className="pvq-meta">
              <b>Date:</b> {quoteDate.toLocaleDateString("en-GB")}
            </p>
          </div>
        </div>
        <div className="pvq-brand-line">
          <span className="pvq-brand-name">{COMPANY.name}</span>
        </div>
        <div className="pvq-bar" />

        {/* ===== Client + company ===== */}
        <div className="pvq-parties">
          {client && (
            <div className="pvq-client">
              <h2 className="pvq-heading">Client Details:</h2>
              <dl className="pvq-details">
                {client.businessname && (<><dt>Business Name:</dt><dd>{client.businessname}</dd></>)}
                {client.client_name && (<><dt>Name:</dt><dd>{client.client_name}</dd></>)}
                {client.city && (<><dt>City:</dt><dd>{client.city}</dd></>)}
                {client.client_phone && (<><dt>Phone:</dt><dd>{client.client_phone}</dd></>)}
                {client.gst_number && (<><dt>GST:</dt><dd>{client.gst_number}</dd></>)}
              </dl>
            </div>
          )}
          <div className="pvq-company">
            {COMPANY.addressLines.map((line) => (
              <div key={line}>{line}</div>
            ))}
            <div>GST: {COMPANY.gst}</div>
            <div>{COMPANY.phone}</div>
            <div>{COMPANY.email}</div>
            <div>{COMPANY.website}</div>
          </div>
        </div>

        {/* ===== Subject + salesperson ===== */}
        <div className="pvq-subject-row">
          <span>
            <b>Subject:</b> {quotation.subject}
          </span>
          <span>
            Salesperson: <b>{salesperson || "—"}</b>
            {salespersonPhone && (
              <>
                {" "}| Mobile: <b>{salespersonPhone}</b>
              </>
            )}
          </span>
        </div>

        {/* ===== Items table ===== */}
        <div className="pvq-table-scroll cvq-items" ref={itemsRef}>
          <SwithcQuotationItemsTable quotation_id={quotation.quotation_id} />
        </div>

        {/* ===== Totals ===== */}
        <div className="pvq-footer">
          <table className="pvq-totals">
            <tbody>
              <tr>
                <td>Amount:</td>
                <td>{money(totals.base)}</td>
              </tr>
              {gstAdded && (
                <tr>
                  <td>GST ({totals.gstPct}%):</td>
                  <td>+ {money(totals.gst)}</td>
                </tr>
              )}
              {totals.discAmt > 0 && (
                <tr className="pvq-discount">
                  <td>Additional Discount ({totals.discPct}%):</td>
                  <td>- {money(totals.discAmt)}</td>
                </tr>
              )}
              <tr className="pvq-total-row">
                <td>Total Amount{gstAdded ? "" : " (GST incl.)"}:</td>
                <td>{money(totals.total)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {showRemarks && showText(quotation.remarks) && (
          <p className="pvq-remarks">
            <b>Remarks:</b> {quotation.remarks}
          </p>
        )}

        <p className="pvq-thanks">
          Thank you for considering us for your needs. Here is the proposal as
          you requested.
        </p>

        {/* ===== Terms ===== */}
        {showTerms && (
          <div className="pvq-terms">
            <h6 className="pvq-terms-title">Terms and Conditions:</h6>
            <p>
              <b>GST:</b> {gstAdded ? "Extra as applicable, as shown above." : "Included in above prices as applicable."}
            </p>
            <p><b>Payment Terms:</b> 100% in advance with order.</p>
            <p><b>Validity:</b> 15 days from date of quotation.</p>
            <p>
              <b>Warranty / Guarantee:</b>{" "}
              {showText(quotation.warranty_guarantee) ? quotation.warranty_guarantee : "As per company norms."}
            </p>
            <p>
              No warranty in case of any type of LED burn directly connected with
              AC current without driver or in case of any type of failure raise.
            </p>
            <p>
              Our responsibility of counting of material ceases immediately after
              delivery of material.
            </p>
            <p>
              Installation &amp; fixing if any required of any kind of electrical job.
              We will arrange technician at extra cost. As per actual.
            </p>
            <p>Material will take 2 Weeks from date of order.</p>
            <p>Freight charges extra as per actual.</p>
            <p>
              Bank Details: <b>{COMPANY.bank}</b>
            </p>
            <p>
              <b>
                We hope you will find our offer in quotation &amp; looking forward to
                your positive response. Please feel free to contact us for any
                queries.
              </b>
            </p>
            <hr />
            <div className="pvq-sign">
              <span>
                Regards,
                <br />
                <b>Panvik Lighting</b>
              </span>
              {salesperson && (
                <span style={{ textAlign: "right" }}>
                  <b>{salesperson}</b>
                  {salespersonPhone && (
                    <>
                      <br />
                      Mob: <b>{salespersonPhone}</b>
                    </>
                  )}
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}