// components/ClientViewQuotation.js (or appropriate location) - Client Component
"use client";
import axios from "axios";
import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import html2canvas from "html2canvas";

// const QUOTATION_API_URL = "https://api.panvic.in/switch-quotations";
// const CLIENT_API_URL = "https://api.panvic.in/clients/";
import Cookies from "js-cookie";
import SwithcQuotationItemsTable from "./SwitchQuotationItemsTable";
const API_URL = process.env.NEXT_PUBLIC_API_URL;

/* ---------- view + print preferences (remembered on this computer) ---------- */
const readPref = (k, fallback) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? fallback; } catch { return fallback; } };
const writePref = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
// columns that always stay (matched against the table heading text)
const LOCKED_COL = /^(sr|s\.?\s?no\.?|#|item name|description|qty|quantity|total( amount)?|amount)$/i;

const CVQ_CSS = `
.cvq-bar { display:flex; flex-wrap:wrap; align-items:center; gap:8px; padding:12px 16px; border-bottom:1px solid #eee; background:#fcfbf8; font-family:Arial, Helvetica, sans-serif; font-size:13px; }
.cvq-bar .cvq-title { font-weight:700; color:#333; margin-right:4px; }
.cvq-bar .cvq-sp { flex:1; }
.cvq-btn { display:inline-flex; align-items:center; gap:6px; height:34px; padding:0 12px; border:1px solid #d9d9d9; border-radius:8px; background:#fff; color:#333; font:inherit; font-weight:600; cursor:pointer; white-space:nowrap; }
.cvq-btn:hover { border-color:#d3a01d; }
.cvq-btn.pri { border-color:#d3a01d; background:#d3a01d; color:#fff; }
.cvq-btn.pri:hover { background:#b88a14; }
.cvq-btn b { min-width:18px; height:18px; padding:0 6px; border-radius:999px; background:#d3a01d; color:#fff; font-size:11px; line-height:18px; }
.cvq-seg { display:inline-flex; align-items:center; padding:3px; gap:2px; border:1px solid #e3e3e3; border-radius:9px; background:#f6f5f1; }
.cvq-seg > span { padding:0 6px 0 4px; color:#8a8a8a; font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:.03em; }
.cvq-seg button { display:inline-flex; align-items:center; gap:5px; height:26px; padding:0 10px; border:0; border-radius:6px; background:transparent; color:#777; font:inherit; font-size:12.5px; font-weight:700; cursor:pointer; }
.cvq-seg button.on { background:#fff; color:#222; box-shadow:0 1px 3px rgba(0,0,0,.15); }
.cvq-drop { position:relative; }
.cvq-menu { position:absolute; left:0; top:calc(100% + 6px); z-index:50; width:230px; padding:8px; border:1px solid #e3e3e3; border-radius:10px; background:#fff; box-shadow:0 10px 28px rgba(0,0,0,.16); }
.cvq-menu label { display:flex; align-items:center; gap:8px; margin:0; padding:7px 8px; border-radius:6px; font-size:13px; font-weight:400; cursor:pointer; }
.cvq-menu label:hover { background:#fbf5e9; }
.cvq-menu label.lock { color:#aaa; cursor:default; }
.cvq-menu label.lock:hover { background:none; }
.cvq-menu input { margin:0; accent-color:#d3a01d; }
.cvq-menu .cvq-empty { padding:8px; color:#999; font-size:12px; }
.cvq-menu .cvq-mfoot { display:flex; justify-content:space-between; margin-top:6px; padding:8px 8px 2px; border-top:1px solid #eee; }
.cvq-menu .cvq-mfoot button { border:0; background:none; padding:0; color:#8a6a10; font:inherit; font-size:12px; font-weight:700; cursor:pointer; }
.cvq-compact .cvq-items td, .cvq-compact .cvq-items th { padding-top:4px !important; padding-bottom:4px !important; font-size:11px !important; }
.cvq-remarks { margin:0 0 10px; padding:8px 10px; border-left:3px solid #d3a01d; background:#fcfaf3; font-size:13px; }
@media print { .cvq-bar { display:none !important; } }
`;

export default function ClientViewQuotation({ quote }) {
  const [userDetails, setUserDetails] = useState(null);
  const [quotation, setQuotation] = useState(null);
  const [client, setClient] = useState(null);
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  /* view + print preferences */
  const [hiddenCols, setHiddenCols] = useState([]);       // heading texts of hidden columns
  const [cols, setCols] = useState([]);                   // headings found in the items table
  const [orient, setOrient] = useState("portrait");
  const [compact, setCompact] = useState(false);
  const [showTerms, setShowTerms] = useState(true);
  const [showRemarks, setShowRemarks] = useState(true);
  const [menu, setMenu] = useState("");                   // "cols" | "sections" | ""
  const itemsRef = useRef(null);
  const barRef = useRef(null);

  useEffect(() => {
    setHiddenCols(readPref("cvq-hidden-cols", []));
    setOrient(readPref("cvq-print-orient", "portrait"));
    setCompact(readPref("cvq-compact", false));
    setShowTerms(readPref("cvq-show-terms", true));
    setShowRemarks(readPref("cvq-show-remarks", true));
  }, []);
  useEffect(() => { writePref("cvq-hidden-cols", hiddenCols); }, [hiddenCols]);
  useEffect(() => { writePref("cvq-print-orient", orient); }, [orient]);
  useEffect(() => { writePref("cvq-compact", compact); }, [compact]);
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

  // Rows with merged cells (e.g. "Sub Total" spanning several columns) can't be hidden by
  // position, so their spans are shortened by the number of hidden columns they cover.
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

  // CSS that hides the chosen columns (by position) on screen and in print;
  // rows with merged cells are skipped here and handled by fixSpans()
  const hideCss = useMemo(() => {
    const row = (part) => `.cvq-items ${part} tr:not(:has(> [colspan]:not([colspan="1"])))`;
    return hiddenIdx
      .map((n) => `${row("thead")} > :nth-child(${n}), ${row("tbody")} > :nth-child(${n}) { display:none !important; }`)
      .join("\n");
  }, [hiddenIdx]);
  const toggleCol = (l) => setHiddenCols((h) => (h.includes(l) ? h.filter((x) => x !== l) : [...h, l]));
  const hiddenCount = cols.filter((l) => l && hiddenCols.includes(l)).length;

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

// ===== GST + ADDITIONAL DISCOUNT =====
// Uses the saved discount fields when the API returns them; otherwise works the
// discount out from the totals (amount before GST + GST - final total), so older
// quotations with a discount still show it.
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
    if (diff >= 1.5) discAmt = diff;            // ignore tiny rounding differences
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
// ===========================================


  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        setError(null);
        // Fetch Quotation
        const quotationResponse = await axios.get(
          `${API_URL}/switch-quotations/${quote}`,
          {
            withCredentials: true,
          }
        );

        if (quotationResponse.data) {
          setQuotation(quotationResponse.data);
          // Fetch Client
          if (quotationResponse.data.client_id) {
            const clientResponse = await axios.get(`${API_URL}/clients/`, {
              withCredentials: true,
            });
            const foundClient = clientResponse.data.find(
              (c) => c.id === quotationResponse.data.client_id
            );
            setClient(foundClient);
            if (!foundClient) {
              setError("Client not found!");
            }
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

    if (quote) {
      fetchData();
    }
  }, [quote]);

  if (isLoading) {
    return <p>Loading...</p>;
  }

  if (error) {
    return <p>{error}</p>;
  }

  if (!quotation) {
    return <p>No quotation found!</p>;
  }


  return (
    <div className={`card tm_container my-4${compact ? " cvq-compact" : ""}`}>
      <style>{CVQ_CSS}</style>
      <style>{`@media print { @page { size: A4 ${orient}; margin: 10mm; } }`}</style>
      {hideCss && <style>{hideCss}</style>}

      {/* ---------- view / print toolbar (not printed) ---------- */}
      <div className="cvq-bar no-print" ref={barRef}>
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

        <div className="cvq-seg" role="group" aria-label="Print page">
          <span>Page</span>
          <button type="button" className={orient === "portrait" ? "on" : ""} onClick={() => setOrient("portrait")}>
            <i className="fa-regular fa-file" /> Portrait
          </button>
          <button type="button" className={orient === "landscape" ? "on" : ""} onClick={() => setOrient("landscape")}>
            <i className="fa-regular fa-file" style={{ transform: "rotate(90deg)" }} /> Landscape
          </button>
        </div>

        <div className="cvq-seg" role="group" aria-label="Text size">
          <span>Text</span>
          <button type="button" className={!compact ? "on" : ""} onClick={() => setCompact(false)}>Normal</button>
          <button type="button" className={compact ? "on" : ""} onClick={() => setCompact(true)}>Compact</button>
        </div>

        <button type="button" className="cvq-btn pri" onClick={() => window.print()}>
          <i className="fa-solid fa-print" /> Print
        </button>
      </div>

      <div className="tm_invoice_wrap">
        <div className="tm_invoice tm_style1">
          <div className="tm_invoice_in">
            <div className="tm_invoice_head tm_align_center tm_mb20 mb-1">
              <div className="tm_invoice_left">
                <div className="tm_logo">
                  <img src="/assets/img/panviclogo.jpg" alt="Logo" />
                </div>
              </div>
              <div className="tm_invoice_right tm_text_right">
                <div className="tm_primary_color tm_f50 tm_text_uppercase">
                 SWITCH QUOTATION
                </div>
                <p className="tm_invoice_number">
                  Quotation No:{" "}
                  <b className="tm_primary_color">
                    {" "}
                   {quotation.quotation_no}
                  </b>
                </p>
              </div>
            </div>
            <div className="tm_invoice_info tm_mb20 m-0">
              <div className="tm_invoice_seperator tm_gray_bg"></div>
              <div className="tm_invoice_info_list">
                <p className="tm_invoice_number">
                  Date: <b>{new Date().toLocaleDateString("en-GB")}</b>
                </p>
              </div>
            </div>
            <div className="tm_invoice_head tm_mb10">
              {client && (
                <div
                  className="tm_invoice_left mt-0"
                  style={{ flex: 1, textAlign: "left" }}
                >
                  <p className="tm_mb2">
                    <b className="tm_primary_color">Client Details:</b>
                  </p>
                  <p>
                    {client.businessname && (
                      <>
                        Business Name: <b>{client.businessname}</b>
                        <br />
                      </>
                    )}

                    {client?.client_name && (
                      <>
                        Name: <b>{client.client_name}</b>
                        <br />
                      </>
                    )}

                    {client?.city && (
                      <>
                        City: <b>{client.city}</b>
                        {client?.client_phone && " | "}
                      </>
                    )}

                    {client?.client_phone && (
                      <>
                        Phone: <b>{client.client_phone}</b>
                        <br />
                      </>
                    )}
                  </p>
                </div>
              )}
              <div
                className="tm_invoice_right tm_text_right"
                style={{ flex: 1, textAlign: "right" }}
              >
                <p className="tm_mb2">
                  <b className="tm_primary_color">PANVIK LIGHTING</b>
                </p>
                Address:
                <b>
                  Nakodar Road Beside Silver OAK Appartments <br /> Jalandhar
                  City, Punjab-144003
                </b>
                <br />
                GST: <b>03ADWPG0246P1Z8</b> <br />
                Contact no: <b> 94172-81252,98150-37755 </b> <br />
                Email id: <b> panviklighting@gmail.com </b> <br />
                Salesperson: {quotation && <b>{userDetails?.name} </b>} |
                Mobile Number : <b>{userDetails ? userDetails.phone : ""}</b>
              </div>
            </div>
            Subject:{" "}
            <span className="tm_primary_color mb-3">
              {quotation && <b>{quotation.subject}</b>}
            </span>
            <div className="tm_table tm_style1 tm_mb30">
              <div className="tm_round_border">
                <div className="tm_table_responsive cvq-items" ref={itemsRef}>
                  <SwithcQuotationItemsTable quotation_id={quotation.quotation_id} />
                </div>
              </div>
            </div>
            <div className="tm_invoice_footer my-2">
              <div className="tm_left_footer px-0">
                {showRemarks && quotation.remarks && quotation.remarks !== "N/A" && (
                  <p className="cvq-remarks"><b>Remarks:</b> {quotation.remarks}</p>
                )}
              </div>

              <div className="tm_right_footer">
                <table>
                  <tbody>
                    {totals && (totals.gst > 0 || totals.discAmt > 0) && (
                      <tr>
                        <td className="tm_width_3 tm_primary_color tm_border_none tm_bold pb-0 pt-1">
                          <p className="m-0">Amount :</p>
                        </td>
                        <td className="tm_width_2 tm_primary_color tm_text_right tm_border_none tm_bold">
                          {totals.base.toFixed(2)}
                        </td>
                      </tr>
                    )}
                    {totals && totals.gst > 0 && (
                      <tr>
                        <td className="tm_width_3 tm_primary_color tm_border_none tm_bold pb-0 pt-1">
                          <p className="m-0">Excluded GST ({totals.gstPct}%) :</p>
                        </td>
                        <td className="tm_width_2 tm_primary_color tm_text_right tm_border_none tm_bold">
                          + {totals.gst.toFixed(2)}
                        </td>
                      </tr>
                    )}
                    {totals && totals.discAmt > 0 && (
                      <tr>
                        <td className="tm_width_3 tm_border_none tm_bold pb-0 pt-1" style={{ color: "#c0392b" }}>
                          <p className="m-0">Additional Discount ({totals.discPct}%) :</p>
                        </td>
                        <td className="tm_width_2 tm_text_right tm_border_none tm_bold" style={{ color: "#c0392b" }}>
                          - {totals.discAmt.toFixed(2)}
                        </td>
                      </tr>
                    )}
                    {totals && totals.total > 0 && (
                      <tr>
                        <td className="tm_width_3 tm_primary_color tm_border_none tm_bold">
                          <p className="m-0">
                            Total Amount{totals.gst === 0 ? " (GST Included)" : ""}:
                          </p>
                        </td>
                        <td className="tm_width_2 tm_primary_color tm_text_right tm_border_none tm_bold">
                          {totals.total.toFixed(2)}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

            </div>
            <p>
              <b>
                <i>
                  Thank you for considering us for your needs. Here is the proposal as
                  you requested.
                </i>
              </b>
            </p>
            {showTerms && (
            <>
            <div className="term_box">
              <h6>Terms and Conditions:</h6>
              <p>
                GST:{" "}
                <b>
                  {!(totals && totals.gst > 0)
                    ? "Included in above prices as applicable."
                    : "Extra as applicable, as shown above."}
                </b>
              </p>
              <p>
                Payment Terms: <b>100% in advance with order.</b>
              </p>
              <p>
                Validity: <b>15 days from date of quotation.</b>
              </p>
              <p className="m-0">
                Warranty / Guarantee: <b>As per company norms {quotation.warranty_guarantee && quotation.warranty_guarantee !== "As per company norms" ? `– ${quotation.warranty_guarantee}` : ""}</b>
              </p>
              <p>
                <b>
                  No warranty in case of any type of LED burn directly connected with
                  AC current without driver or in case of any type of failure raise.
                </b>
              </p>
              <p>
                <b>
                  Our responsibility of counting of material ceases immediately after
                  delivery of material.
                </b>
              </p>
              <p>
                <b>
                  Installation &amp; fixing if any required of any kind of electrical
                  job. We will arrange technician at extra cost. As per actual.
                </b>
              </p>
              <p>
                <b>Material will take 2 Weeks from date of order.</b>
              </p>
              <p>
                <b>Freight charges extra as per actual.</b>
              </p>
              <p>
                Bank Details:{" "}
                <b>
                  PANVIK LIGHTING, ICICI BANK, A/C No. 7777-0535-3121, IFSC Code:
                  ICIC0001510, Jalandhar.
                </b>
              </p>
              <p>
                <b>
                  We hope you will find our offer in quotation &amp; looking forward to
                  your positive response. Please feel free to contact us for any
                  queries.
                </b>
              </p>
              <hr />
              <p>
                For:- Panvik Lighting This is a computer-generated document,
                hence signature is not required.
              </p>
            </div>
            </>
            )}
          </div>
        </div>
      </div>

    </div>
  );
}