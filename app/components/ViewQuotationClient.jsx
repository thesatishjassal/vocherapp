// components/ClientViewQuotation.js - Client Component
"use client";
import axios from "axios";
import QuotationItemsTable from "./QuotationItemsTable"; // Adjust path as needed
import ArrangeItems from "./ArrangeItems";
import React, { useState, useEffect } from "react";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import Cookies from "js-cookie";

/* ------------------------------------------------------------------ */
/*  Company details (edit here)                                        */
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

/* ------------------------------------------------------------------ */
/*  Embedded CSS – every class is prefixed with "pvq-"                 */
/* ------------------------------------------------------------------ */
const PVQ_CSS = `
.pvq-root{
  --pvq-maroon:#7a0a0a;
  --pvq-red:#c0141b;
  --pvq-gold:#d4a91c;
  --pvq-ink:#000;
  --pvq-soft:#faf6f0;
  font-family:"Segoe UI",Arial,Helvetica,sans-serif;
  color:var(--pvq-ink);
  max-width:900px;
  margin:16px auto;
  padding:0 8px;
  box-sizing:border-box;
  -webkit-print-color-adjust:exact;
  print-color-adjust:exact;
  -webkit-text-size-adjust:100%;
  text-size-adjust:100%;
}
.pvq-root *,.pvq-root *::before,.pvq-root *::after{box-sizing:border-box}
.pvq-root p {
    margin: 0;
    font-size: 12px;
}
.pvq-status{padding:32px 16px;text-align:center;font-size:15px}

/* Sheet */
.pvq-sheet{background:#fff;border:1px solid var(--pvq-ink);overflow:hidden}

/* All body text is black, whatever colour the site theme gives p, td, h6... */
.pvq-sheet :where(p,div,span,b,dt,dd,td,h1,h2,h6){color:var(--pvq-ink)}
.pvq-sheet tbody td{color:var(--pvq-ink)!important}

/* Header */
.pvq-head{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;padding:14px 16px 10px}
.pvq-brand{flex:1 1 55%;min-width:0}

.pvq-logo{display:block;width:100%;max-width:170px;height:auto}
.pvq-brand-line {
    display: flex;
    align-items: center;
    gap: 10px;
    margin: 10px auto;
}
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

/* Items table (styles the QuotationItemsTable output) */
.pvq-table-scroll{overflow-x:auto;-webkit-overflow-scrolling:touch}
.pvq-table-scroll table{width:100%;min-width:640px;border-collapse:collapse;font-size:13px;margin:0}
.pvq-table-scroll thead th, .pvq-table-scroll thead td {
    background: var(--pvq-maroon);
    color: #fff!important;
    font-weight: 700;
    text-align: center;
    padding: 8px 6px;
    line-height: 1.2;
    border: 0!important;
    border-left: 1px solid #e3e3e7 !important;
}
.pvq-table-scroll thead th:first-child{border-left:0!important}
.pvq-table-scroll tbody td{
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

/* Thank-you + terms */
.pvq-thanks{padding:0 16px 12px;font-size:14px;font-style:italic;font-weight:700}
.pvq-terms{margin:0 16px 16px;padding:12px 14px;font-size:13px;line-height:1.55}
.pvq-terms-title{margin:0 0 8px;font-size:15px;font-weight:700}
.pvq-terms p + p{margin-top:6px}
.pvq-terms hr{border:0;border-top:1px solid #dccfb4;margin:12px 0 8px}
.pvq-sign{display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;color:var(--pvq-ink)}
.pvq-remarks{padding:0 16px 12px;font-size:13px;white-space:pre-wrap}

/* Staff toolbar (not printed) */
.pvq-tools{display:flex;justify-content:flex-end;margin-bottom:10px}

/* Actions */
.pvq-actions{display:flex;justify-content:center;padding:16px}
.pvq-btn{
  display:inline-flex;align-items:center;gap:8px;cursor:pointer;border:0;border-radius:4px;
  background:var(--pvq-maroon);color:#fff;font:600 14px/1 "Segoe UI",Arial,sans-serif;padding:12px 20px;
}
.pvq-btn:hover{background:var(--pvq-red)}
.pvq-btn:focus-visible{outline:3px solid var(--pvq-gold);outline-offset:2px}
.pvq-btn:disabled{opacity:.6;cursor:wait}

/* Tablet & mobile. "screen" keeps these rules out of the A4 print */
@media screen and (max-width:768px){
  .pvq-root{padding:0 6px;margin:8px auto}
  .pvq-head,.pvq-parties{padding-left:12px;padding-right:12px}
  .pvq-subject-row,.pvq-footer{padding-left:12px;padding-right:12px}
  .pvq-thanks{padding-left:12px;padding-right:12px}
  .pvq-terms{margin-left:12px;margin-right:12px}
}
@media screen and (max-width:640px){
  .pvq-table-scroll{overflow:visible}
  .pvq-tools .pvq-btn{width:100%;justify-content:center;min-height:44px}
}
@media screen and (max-width:600px){
  .pvq-head{flex-direction:column;gap:8px}
  .pvq-head-right{text-align:left;width:100%}
  .pvq-brand{width:100%;flex-basis:auto}
  .pvq-parties{flex-direction:column;gap:14px}
  .pvq-company{text-align:left;width:100%}
  .pvq-subject-row{flex-direction:column;gap:4px}
  .pvq-totals{max-width:none}
  .pvq-btn{width:100%;justify-content:center}
}

/* Print: always the full A4 layout, also when printing from a phone */
@media print{
  html,body{width:auto!important;min-width:0!important;margin:0!important;padding:0!important;background:#fff!important}
  .pvq-no-print{display:none!important}
  .pvq-root{width:100%;max-width:none;margin:0;padding:0}
  .pvq-sheet{border:0;overflow:visible}
  .pvq-table-scroll{overflow:visible}
  .pvq-table-scroll table{min-width:0}
  .pvq-table-scroll thead{display:table-header-group}
  .pvq-table-scroll thead th{padding:6px 4px}
  .pvq-table-scroll tbody td{padding:5px 4px}
  .pvq-table-scroll tr{break-inside:avoid;page-break-inside:avoid}

  .pvq-head{padding:0 0 4px}
  .pvq-logo{max-width:140px}
  .pvq-title{font-size:22px}
  .pvq-meta{margin-top:2px;font-size:12px}
  .pvq-brand-line{margin:4px 0 6px}
  .pvq-brand-name{font-size:18px}
  .pvq-bar{height:8px}
  .pvq-parties{padding:8px 0 4px}
  .pvq-heading{font-size:14px;margin-bottom:4px}
  .pvq-details{font-size:12px;gap:2px 12px}
  .pvq-company{font-size:12px;line-height:1.5}
  .pvq-subject-row{padding:4px 0 8px;font-size:12px}
  .pvq-footer{padding:8px 0}
  .pvq-totals{font-size:12px;max-width:300px}
  .pvq-totals td{padding:4px 8px}
  .pvq-total-row td{font-size:13px}
  .pvq-remarks,.pvq-thanks{padding:0 0 8px}
  .pvq-terms{margin:0;padding:4px 0 0;line-height:1.4}
  .pvq-terms-title{font-size:13px;margin-bottom:4px}
  .pvq-terms p{font-size:11px}
  .pvq-terms p + p{margin-top:3px}
  .pvq-terms hr{margin:8px 0 6px}
  .pvq-terms-title{break-after:avoid;page-break-after:avoid}
  .pvq-parties,.pvq-footer,.pvq-terms p,.pvq-sign{break-inside:avoid;page-break-inside:avoid}
}
`;

const money = (v) =>
  `₹${(Number(v) || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const showText = (v) => v && String(v).trim() && !["0", "N/A", "NULL"].includes(String(v).trim().toUpperCase());

export default function ClientViewQuotation({ quote }) {
  const API_URL = process.env.NEXT_PUBLIC_API_URL;
  const [userDetails, setUserDetails] = useState(null);
  const [quotation, setQuotation] = useState(null);
  const [client, setClient] = useState(null);
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [arranging, setArranging] = useState(false); // "Arrange items" window
  const [tableKey, setTableKey] = useState(0);       // changes after a save, so the table loads the new order

  /* ---------------- PDF generate + upload ---------------- */
  const generateAndUploadPDF = async () => {
    try {
      setIsGenerating(true);
      const sheet = document.querySelector(".pvq-sheet");

      if (!sheet) {
        alert("Quotation not found!");
        return;
      }

      // windowWidth forces the desktop layout, so the PDF looks the same on phones
      const canvas = await html2canvas(sheet, {
        scale: 1.2,
        useCORS: true,
        scrollX: 0,
        scrollY: -window.scrollY,
        windowWidth: 1000,
      });

      const imgData = canvas.toDataURL("image/jpeg", 0.7);

      const pdf = new jsPDF("p", "pt", "a4");
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();

      const imgWidth = pageWidth;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      let heightLeft = imgHeight;
      let position = 0;

      pdf.addImage(imgData, "JPEG", 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      while (heightLeft > 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, "JPEG", 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }

      const pdfBlob = pdf.output("blob");

      const formData = new FormData();
      formData.append("file", pdfBlob);
      formData.append("upload_preset", "panvik_pdf");
      formData.append("cloud_name", "dfolgsiiv");

      const cloudinaryRes = await axios.post(
        `https://api.cloudinary.com/v1_1/dfolgsiiv/auto/upload`,
        formData
      );

      const pdfUrl = cloudinaryRes.data.secure_url;

      alert("PDF Uploaded Successfully!");
      navigator.clipboard.writeText(pdfUrl);
      console.log("PDF URL:", pdfUrl);
    } catch (err) {
      console.error("PDF ERROR:", err);
      alert("PDF generation failed!");
    } finally {
      setIsGenerating(false);
    }
  };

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

  /* ---------------- Fetch quotation + client ---------------- */
  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        setError(null);

        const quotationResponse = await axios.get(
          `${API_URL}/quotation/${quote}`,
          { withCredentials: true }
        );

        if (quotationResponse.data) {
          setQuotation(quotationResponse.data);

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

  /* ---------------- Derived values ---------------- */
  const baseAmount = Number(
    quotation?.without_gst ?? quotation?.withoutGST ?? 0
  );
  const gstAmount = Number(quotation?.gst_amount ?? quotation?.gstAmount ?? 0);
  const showGst = quotation?.gst_type === "exclude" && gstAmount > 0;
  const discountPct = Number(quotation?.additional_discount_percentage ?? 0);
  const discountAmt = Number(quotation?.additional_discount_amount ?? 0);
  const gstPct = Number(quotation?.gst_percentage ?? 18);
  // When an additional discount was given, the discounted amount is the real total
  const totalAmount = Number(
    (discountAmt > 0 && Number(quotation?.amount_after_discount) > 0
      ? quotation.amount_after_discount
      : quotation?.amount_with_gst ?? quotation?.amount_including_gst) ?? 0
  );
  const quoteDate = quotation?.created_at ? new Date(quotation.created_at) : new Date();

  return (
    <div className="pvq-root">
      <style>{PVQ_CSS}</style>

      {/* ===== Staff only: needs the login cookie ===== */}
      {userDetails && (
        <div className="pvq-tools pvq-no-print">
          <button type="button" className="pvq-btn" onClick={() => setArranging(true)}>
            <i className="fa-solid fa-arrow-down-short-wide" aria-hidden="true"></i>
            <span>Arrange items</span>
          </button>
        </div>
      )}
      {arranging && (
        <ArrangeItems
          quotationId={quotation.quotation_id}
          onClose={() => setArranging(false)}
          onSaved={() => {
            setArranging(false);
            setTableKey((k) => k + 1);
          }}
        />
      )}

      <div className="pvq-sheet">
        {/* ===== Header ===== */}
        <div className="pvq-head">
          <div className="pvq-brand">
            <img
              className="pvq-logo"
              src="/assets/img/panvik_colored_logo.png"
              alt="Panvik logo"
            />
          </div>

          <div className="pvq-head-right">
            <h1 className="pvq-title">Quotation</h1>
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
                {client.businessname && (
                  <>
                    <dt>Business Name:</dt>
                    <dd>{client.businessname}</dd>
                  </>
                )}
                {client.client_name && (
                  <>
                    <dt>Name:</dt>
                    <dd>{client.client_name}</dd>
                  </>
                )}
                {client.city && (
                  <>
                    <dt>City:</dt>
                    <dd>{client.city}</dd>
                  </>
                )}
                {client.client_phone && (
                  <>
                    <dt>Phone:</dt>
                    <dd>{client.client_phone}</dd>
                  </>
                )}
                 {client.gst_number && (
                  <>
                    <dt>GST:</dt>
                    <dd>{client.gst_number}</dd>
                  </>
                )}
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
            Salesperson: <b>{quotation?.salesperson || "—"}</b>
            {userDetails?.phone && (
              <>
                {" "}| Mobile: <b>{userDetails.phone}</b>
              </>
            )}
          </span>
        </div>

        {/* ===== Items table ===== */}
        <div className="pvq-table-scroll">
          <QuotationItemsTable key={tableKey} quotation_id={quotation.quotation_id} readOnly />
        </div>

        {/* ===== Totals ===== */}
        <div className="pvq-footer">
          <table className="pvq-totals">
            <tbody>
              <tr>
                <td>Amount:</td>
                <td>{money(baseAmount)}</td>
              </tr>

              {showGst && (
                <tr>
                  <td>GST ({gstPct}%):</td>
                  <td>+ {money(gstAmount)}</td>
                </tr>
              )}

              {discountPct > 0 && (
                <tr className="pvq-discount">
                  <td>Additional Discount ({discountPct}%):</td>
                  <td>- {money(discountAmt)}</td>
                </tr>
              )}

              <tr className="pvq-total-row">
                <td>Total Amount:</td>
                <td>{money(totalAmount)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {showText(quotation.remarks) && (
          <p className="pvq-remarks">
            <b>Remarks:</b> {quotation.remarks}
          </p>
        )}

        <p className="pvq-thanks">
          Thank you for considering us for your needs. Here is the proposal as
          you requested.
        </p>

        {/* ===== Terms ===== */}
        <div className="pvq-terms">
          <h6 className="pvq-terms-title">Terms and Conditions:</h6>
          <p><b>GST:</b> Included in above prices as applicable.</p>
          <p><b>Payment Terms:</b> 100% in advance with order.</p>
          <p><b>Validity:</b> 15 days from date of quotation.</p>
          <p>
            <b>Warranty / Guarantee:</b>{" "}
            {showText(quotation.warranty_guarantee) ? quotation.warranty_guarantee : "As per company norms."}
          </p>
          <p>
            No warranty in case of any type of led burn directly connected with
            ac current without driver or in case of any type of failure raise
          </p>
          <p>
            Our responsibility of counting of material ceases immediately after
            delivery of material.
          </p>
          <p>
            Installation & fixing if any required of any kind of electrical job
            . We will arrange technician at extra cost . As per actual.
          </p>
          <p>Material will take 2 Weeks from date of order</p>
          <p>Freight charges extra as per actual</p>
          <p>
            Bank Details: <b>{COMPANY.bank}</b>
          </p>
          <p>
            <b>
              We hope you will find our offer in quotation & looking forward to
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
            {(quotation?.salesperson || userDetails?.name) && (
              <span style={{ textAlign: "right" }}>
                <b>{quotation?.salesperson || userDetails?.name}</b>
                {userDetails?.phone && (
                  <>
                    <br />
                    Mob: <b>{userDetails.phone}</b>
                  </>
                )}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* ===== Actions ===== */}
      {/* <div className="pvq-actions ]pvq-no-print">
        <button
          type="button"
          onClick={generateAndUploadPDF}
          disabled={isGenerating}
          className="pvq-btn pvq-no-print"
        >
          <i className="fa-solid fa-file-pdf" aria-hidden="true"></i>
          <span>{isGenerating ? "Generating..." : "Generate PDF & Upload"}</span>
        </button>
      </div> */}
    </div>
  );
}