"use client";
import QuotationInfo from "../components/QuotaionInfo";
import CustomerModal from "../components/customerModal";
import GetSwitchQuotationTables from "../components/GetSwitchesquotationTables";
import GSTCalculator from "../components/GSTCalculator";
import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import axios from "axios"; 
import { toast } from "react-toastify";
import Cookies from "js-cookie";

/* Compact, readable layout for tablets and for printing.
   Scoped to .qp so it only affects this page; !important beats the invoice template's spacing. */
const QP_CSS = `
.qp .qp-print-only { display:none; }

/* ---------- tablet + small laptop ---------- */
@media screen and (max-width: 1024px) {
  .qp.tm_container { margin-top:12px !important; margin-bottom:12px !important; }
  .qp .tm_invoice { padding:20px 18px !important; }
  .qp .tm_invoice_head { flex-wrap:wrap !important; gap:12px; }
  .qp .tm_invoice_head .tm_invoice_left, .qp .tm_invoice_head .tm_invoice_right { flex:1 1 280px !important; }
  .qp .tm_f50 { font-size:30px !important; line-height:1.1 !important; }
  .qp .tm_logo img { max-height:56px !important; width:auto !important; }
  .qp .tm_mb20 { margin-bottom:12px !important; }
  .qp .tm_mb30 { margin-bottom:16px !important; }
  .qp .tm_table_responsive { overflow-x:auto; -webkit-overflow-scrolling:touch; }
  .qp .tm_table_responsive table { font-size:13px; }
  .qp .tm_invoice_footer { display:flex !important; flex-direction:column !important; gap:10px; }
  .qp .tm_left_footer, .qp .tm_right_footer { width:100% !important; max-width:none !important; padding:0 !important; }
  .qp .gst-calc { margin:0 !important; padding:14px !important; }
  .qp .gst-calc > [class*="col-md-"] { flex:1 1 180px !important; max-width:none !important; width:auto !important; }
  .qp .term_box p { margin:0 0 4px !important; font-size:13px; line-height:1.45; }
  .qp .tm_invoice_btns { position:sticky; bottom:0; z-index:5; margin:0 !important; padding:10px !important; background:#fff !important; border-top:1px solid #e7e9ee; box-shadow:0 -6px 16px -10px rgba(0,0,0,.25); }
}

/* ---------- print (any device) ---------- */
@media print {
  html, body { background:#fff !important; }
  .qp.tm_container, .qp .tm_invoice_wrap, .qp .tm_invoice { width:100% !important; max-width:none !important; margin:0 !important; padding:0 !important; border:0 !important; box-shadow:none !important; }
  .qp { font-size:11.5px !important; line-height:1.35 !important; color:#000 !important; }
  .qp .tm_invoice_in { padding:0 !important; }
  .qp .tm_invoice_head { display:flex !important; flex-wrap:nowrap !important; align-items:flex-start !important; gap:16px; margin-bottom:6px !important; }
  .qp .tm_f50 { font-size:22px !important; line-height:1.1 !important; }
  .qp .tm_logo img { max-height:46px !important; width:auto !important; }
  .qp .tm_mb20, .qp .tm_mb30, .qp .tm_mb10 { margin-bottom:6px !important; }
  .qp .tm_mb2, .qp p { margin-bottom:2px !important; }
  .qp .tm_invoice_info { margin:4px 0 !important; padding:4px 0 !important; }
  .qp .tm_table_responsive { overflow:visible !important; }
  .qp .tm_table_responsive table { width:100% !important; min-width:0 !important; font-size:10.5px !important; }
  .qp .tm_table_responsive th, .qp .tm_table_responsive td { padding:3px 5px !important; line-height:1.25 !important; }
  .qp table thead { display:table-header-group; }
  .qp table tr { page-break-inside:avoid; break-inside:avoid; }
  .qp .tm_invoice_footer { display:flex !important; flex-direction:row !important; justify-content:space-between; align-items:flex-start; gap:16px; margin:6px 0 !important; }
  .qp .tm_left_footer { flex:1 1 50% !important; width:auto !important; padding:0 !important; }
  .qp .tm_right_footer { flex:0 0 46% !important; width:46% !important; padding:0 !important; }
  .qp .gst-calc { margin:0 !important; padding:0 !important; border:0 !important; }
  .qp .gst-calc .gst-table td { padding:2px 6px !important; font-size:11px !important; }
  .qp .qp-print-only { display:block; }
  .qp hr { margin:6px 0 !important; }
  .qp .term_box { break-inside:auto; }
  .qp .term_box h6 { margin:4px 0 3px !important; font-size:12px !important; }
  .qp .term_box p { margin:0 0 2px !important; font-size:10.5px !important; line-height:1.35 !important; }
  .qp .modalaction_btn, .qp .tm_invoice_btns { display:none !important; }
}

/* ---------- draft banner + "saved" tag ---------- */
.qp .qp-draft { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px;
  margin:12px 12px 0; padding:10px 14px; border-radius:10px; background:#fbf5e9; border:1px solid #ecd9a6; color:#5c4a14; font-size:13px; }
.qp .qp-draft button { height:28px; padding:0 12px; border:1px solid #e0c98a; border-radius:7px; background:#fff; color:#5c4a14; font-size:12px; font-weight:600; cursor:pointer; }
.qp .qp-draft button.qp-discard { color:#b42318; }
.qp .qp-saved { display:inline-flex; align-items:center; gap:5px; margin-right:auto; padding:0 8px; color:#1f8a4c; font-size:12px; font-weight:600; }
@media print { .qp .qp-draft, .qp .qp-saved { display:none !important; } }
`;

/* ---------- Draft autosave ----------
   Everything on this page (items, customer, subject/salesperson, remarks, warranty) is saved
   in the browser as you work, so a refresh, a closed tab or a crash doesn't lose it.
   Cleared only after a successful Submit or when you press "Discard".
   Separate key from the normal Quotation page, so the two drafts never mix. */
const DRAFT_KEY = "panvik_switch_quotation_draft_v1";
const readDraft = () => {
  try {
    const d = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null");
    return d && Array.isArray(d.rows) ? d : null;
  } catch (_) {
    return null;
  }
};
const writeDraft = (d) => {
  try { localStorage.setItem(DRAFT_KEY, JSON.stringify(d)); return true; } catch (_) { return false; }
};
const clearDraft = () => {
  try { localStorage.removeItem(DRAFT_KEY); } catch (_) {}
};
const timeAgo = (iso) => {
  const sec = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (sec < 60) return "just now";
  if (sec < 3600) return `${Math.round(sec / 60)} min ago`;
  if (sec < 86400) return `${Math.round(sec / 3600)} h ago`;
  return new Date(iso).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
};

const Quotation = () => {
  const API_URL = process.env.NEXT_PUBLIC_API_URL;
  const [infoModal, setInfoModal] = useState(false);
  const [showModalClientDetails, setShowModalClientDetails] = useState(false);
  const [totalAmount, setTotalAmount] = useState(0);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [quotationInfo, setQuotationInfo] = useState(null);
  const [quotationId, setQuotationId] = useState(1);
  const [quotationSequence, setQuotationSequence] = useState(null);
  const [rowsData, setRowsData] = useState([]);
  const [gstDetails, setGstDetails] = useState({
    gstAmount: 0,
    totalWithGST: 0,
    withoutGST: 0,
    gstPercentage: 0,
    gstType: "include",
  });
  const [remarks, setRemarks] = useState("");
  const [warrantyGuarantee, setWarrantyGuarantee] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [userDetails, setUserDetails] = useState(null);
  const [subTotal, setSubTotal] = useState(0);
  const [rows, setRows] = useState([]);
  const [gstSummary, setGstSummary] = useState({});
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

  // ---- Draft autosave ----
  const [draftLoaded, setDraftLoaded] = useState(false); // table renders only after this, so it starts with the draft rows
  const [initialItems, setInitialItems] = useState([]);
  const [restoredDraft, setRestoredDraft] = useState(null); // { count, savedAt }
  const [savedAt, setSavedAt] = useState(null);
  const draftReady = useRef(false);
  const publishing = useRef(false);

  // 1. On page load: bring back the last unsaved switch quotation
  useEffect(() => {
    const d = readDraft();
    if (d && (d.rows.length || d.remarks || d.warrantyGuarantee || d.selectedCustomer || d.quotationInfo)) {
      setInitialItems(d.rows);
      setRowsData(d.rows);
      setRemarks(d.remarks || "");
      setWarrantyGuarantee(d.warrantyGuarantee || "");
      setSelectedCustomer(d.selectedCustomer || null);
      setQuotationInfo(d.quotationInfo || null);
      setRestoredDraft({ count: d.rows.length, savedAt: d.savedAt });
      setSavedAt(d.savedAt);
    }
    setDraftLoaded(true);
    // start saving on the next tick, so the first empty render can't overwrite the draft
    const t = setTimeout(() => { draftReady.current = true; }, 0);
    return () => clearTimeout(t);
  }, []);

  // 2. Save as you work (small delay so typing stays smooth)
  useEffect(() => {
    if (!draftReady.current || publishing.current) return;
    const t = setTimeout(() => {
      const empty = !rowsData.length && !remarks && !warrantyGuarantee && !selectedCustomer && !quotationInfo;
      if (empty) {
        clearDraft();
        setSavedAt(null);
        return;
      }
      const at = new Date().toISOString();
      if (writeDraft({ rows: rowsData, remarks, warrantyGuarantee, selectedCustomer, quotationInfo, savedAt: at })) {
        setSavedAt(at);
      }
    }, 400);
    return () => clearTimeout(t);
  }, [rowsData, remarks, warrantyGuarantee, selectedCustomer, quotationInfo]);

  // 3. Ask before leaving the page with unsubmitted items
  useEffect(() => {
    const warn = (e) => {
      if (publishing.current || !rowsData.length) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [rowsData.length]);

  const discardDraft = useCallback(() => {
    if (!confirm("Discard this draft and start a new switch quotation?")) return;
    clearDraft();
    publishing.current = true; // skip the leave-page prompt
    window.location.reload();
  }, []);
  const generateItemData = useCallback(
    (item, index) => ({
      sr_no: index + 1,
      item_name: item.itemName || "N/A",
      description: item.customerDescription || "N/A",
      color: item.color || null,
      category: item.category || null,
      brand: item.brand || "N/A",
      itemcode: item.itemCode || "N/A",
      image: item.image || null,
      quantity: parseInt(item.qty, 10) || 0,
      mrp: parseFloat(item.mrp) || null,
      amount: parseFloat(item.amount) || null,
      discount_percent: parseFloat(item.discount) || 0,
      net_price: parseFloat(item.netPrice) || null,
      unit: item.unit || "pcs",
      remarks: item.comments || "N/A",
    }),
    []
  );
  // Memoized callbacks
  const handleQuotationConfirm = useCallback((data) => {
    setQuotationInfo(data);
    console.log("Quotation Info Received:", data);
  }, []);
  const closeModal = useCallback(() => {
    setShowModalClientDetails(false);
  }, []);
  const handleTotalAmountChange = useCallback((newTotalAmount) => {
    setTotalAmount(newTotalAmount);
  }, []);
  const handleRowsChange = useCallback((rows) => {
    setRowsData(rows);
  }, []);
  const handleClientConfirm = useCallback((selectedClient) => {
    console.log("Selected Client:", selectedClient);
    setSelectedCustomer(selectedClient);
  }, []);
  const handleGSTChange = useCallback((details) => {
    setGstDetails(details);
  }, []);
  const generateQuotationNumber = useMemo(() => {
    if (quotationSequence === null) return "PLSQT-Loading...";
    const sequenceStr = quotationSequence.toString().padStart(3, "0");
    return `PLQOT-${sequenceStr}`;
  }, [quotationSequence]);
  const isFormValid = useMemo(() => {
    if (rowsData.length === 0) return false;
    return rowsData.every(
      (item) =>
        item.itemCode &&
        item.itemName &&
        item.amount &&
        !isNaN(item.amount)
    );
  }, [rowsData]);
  // Fetch last quotation data
  useEffect(() => {
    const fetchLastQuotationData = async () => {
      try {
        setIsLoading(true);
        const response = await fetch(`${API_URL}/switch-quotations/`, {
          method: "GET",
          headers: { "Content-Type": "application/json" },
        });
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        const quotations = await response.json();
        console.log("Fetched quotations:", quotations);
        if (quotations?.length > 0) {
          const lastSequence = quotations
            .map((voucher) => {
              const match = voucher.quotation_no?.match(/^PLQOT-(\d+)$/);
              return match ? parseInt(match[1], 10) : 0;
            })
            .reduce((max, num) => Math.max(max, num), 0);
          console.log("Last sequence number:", lastSequence);
          const nextSequence = lastSequence + 1;
          setQuotationSequence(nextSequence);
          setQuotationId(quotations.length + 1);
        } else {
          setQuotationId(1);
          setQuotationSequence(1);
        }
      } catch (error) {
        console.error("Error fetching quotations:", error);
        setQuotationId(1);
        setQuotationSequence(1);
        toast.error("Failed to load quotation data. Using default sequence.");
      } finally {
        setIsLoading(false);
      }
    };
    fetchLastQuotationData();
  }, []);
  /**
   * Saves the quotation and its items to the API.
   * @async
   */
  const handleSaveQuotation = useCallback(async () => {
    if (quotationSequence === null || isLoading || isSaving) {
      toast.warning("Please wait while the quotation is being processed.");
      return;
    }
    if (rowsData.length === 0) {
      toast.warning("No items added to the quotation.");
      return;
    }
    let valid = true;
    for (const item of rowsData) {
      if (
        !item.itemCode ||
        !item.itemName ||
        !item.amount ||
        isNaN(item.amount)
      ) {
        valid = false;
        break;
      }
    }
    if (!valid) {
      toast.error("Please check the item details. Some items are missing required fields (Item Code, Item Name, Amount).");
      return;
    }
    setIsSaving(true);
    try {
      const items = rowsData.map((item, index) => generateItemData(item, index));
      const quotationData = {
        quotation_no: generateQuotationNumber,
        salesperson: quotationInfo?.Salesperson ,
        subject: quotationInfo?.Subject || "Quotation for Products/Services",
        amount_including_gst: Math.round(gstDetails.totalWithGST) || 0,
        without_gst: Math.round(gstDetails.withoutGST) || 0,
        gst_amount: Math.round(gstDetails.gstAmount) || 0,
        amount_with_gst: Math.round(gstDetails.totalWithGST) || 0,
        // GST + additional discount details (from GSTCalculator)
        gst_percentage: Number(gstDetails.gst_percentage) || 0,
        gst_type: gstDetails.gst_type || "include",
        amount_before_discount: Number(gstDetails.amount_before_discount) || 0,
        additional_discount_percentage: Number(gstDetails.additional_discount_percentage) || 0,
        additional_discount_amount: Number(gstDetails.additional_discount_amount) || 0,
        amount_after_discount: Number(gstDetails.amount_after_discount) || 0,
        final_amount: Number(gstDetails.final_amount) || 0,
        warranty_guarantee: warrantyGuarantee || "As per company norms",
        remarks: remarks || "N/A",
        status: "active",
        client_id: selectedCustomer?.id || 3,
        items: items,
      };
      console.log("Sending quotationData:", quotationData);
      const response = await axios.post(
        `${API_URL}/switch-quotations/`,
        quotationData,
        {
          headers: { "Content-Type": "application/json" },
        }
      );
      console.log("Saved Quotation:", response.data);
      setQuotationSequence((prev) => prev + 1);
      setQuotationId((prev) => prev + 1);
      toast.success("Quotation saved successfully!");
      publishing.current = true; // stop autosave + skip the leave-page prompt
      clearDraft();
      window.location.href = "/switchquotation";
    } catch (error) {
      console.error("Error saving quotation:", error);
      if (error.response?.status === 500) {
        const errorMessage =
          error.response.data.detail ||
          "Server error. Please check the data and try again.";
        toast.error(`Failed to save quotation: ${errorMessage}`);
      } else if (error.response?.status === 422) {
        const details = error.response.data.detail;
        let errorMessage = "Invalid data provided. Please check item details.";
        if (details && details.length > 0) {
          errorMessage = details.map(d => `${d.loc.join('.')}: ${d.msg}`).join('; ');
        }
        toast.error(`Failed to save quotation: ${errorMessage}`);
      } else {
        toast.error(
          `Failed to save quotation: ${error.message || "Unknown error"}`
        );
      }
    } finally {
      setIsSaving(false);
    }
  }, [
    quotationSequence,
    isLoading,
    isSaving,
    generateQuotationNumber,
    quotationInfo,
    gstDetails,
    warrantyGuarantee,
    remarks,
    selectedCustomer,
    rowsData,
    generateItemData,
  ]);
  return (
    <div className="card tm_container my-4 qp">
      <style>{QP_CSS}</style>
      {restoredDraft && (
        <div className="qp-draft no-print" role="status">
          <span>
            <i className="fa-solid fa-clock-rotate-left" /> <b>Draft restored</b> — {restoredDraft.count}{" "}
            {restoredDraft.count === 1 ? "item" : "items"} from{" "}
            {restoredDraft.savedAt ? timeAgo(restoredDraft.savedAt) : "your last visit"}. Nothing was lost.
          </span>
          <span style={{ display: "flex", gap: 6 }}>
            <button type="button" onClick={() => setRestoredDraft(null)}>OK</button>
            <button type="button" className="qp-discard" onClick={discardDraft}>Discard &amp; start new</button>
          </span>
        </div>
      )}
      <div className="tm_invoice_wrap">
        <div className="tm_invoice tm_style1" id="tm_download_section">
          <div className="tm_invoice_in">
            <div className="tm_invoice_head tm_align_center tm_mb20 mb-1">
              <div className="tm_invoice_left">
                <div className="tm_logo">
                  <img
                    src="/assets/img/panviclogo.jpg"
                    alt="Panvik Lighting Logo"
                    loading="lazy"
                  />
                </div>
              </div>
              <div className="tm_invoice_right tm_text_right">
                <div className="tm_primary_color tm_f50 tm_text_uppercase">
                  QUOTATION
                </div>
                <p className="tm_invoice_number tm_m0">
                  Quotation No:{" "}
                  <b className="tm_primary_color">{generateQuotationNumber}</b>
                </p>
              </div>
            </div>
            <div className="tm_invoice_info tm_mb20 m-0">
              <div className="tm_invoice_seperator tm_gray_bg"></div>
              <div className="tm_invoice_info_list">
                <p className="tm_invoice_date tm_m0">
                  Date:{" "}
                  <b className="tm_primary_color">
                    {new Date().toLocaleDateString("en-GB")}
                  </b>
                </p>
              </div>
            </div>
            <div
              className="tm_invoice_head tm_mb10"
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div
                className="tm_invoice_left mt-0"
                style={{ flex: 1, textAlign: "left" }}
              >
                <p className="tm_mb2">
                  <b className="tm_primary_color">Customer Details:</b>{" "}
                  <button
                    type="button"
                    className="btn modalaction_btn no-print"
                    onClick={() => setShowModalClientDetails(true)}
                  >
                    <i className="fa-solid fa-pen-to-square"></i>
                  </button>
                </p>
                <p style={{ textAlign: "justify" }}>
                  Name: <b>{selectedCustomer?.client_name || "N/A"}</b> <br />
                  City: <b>{selectedCustomer?.city || "N/A"}</b> <br />
                </p>
              </div>
              <div
                className="tm_invoice_right tm_text_right"
                style={{ flex: 1, textAlign: "right" }}
              >
                <div className="tm_mb2">
                  <b className="tm_primary_color">PANVIK LIGHTING</b>
                  {infoModal && (
                    <QuotationInfo
                      setInfoModal={setInfoModal}
                      onConfirm={handleQuotationConfirm}
                    />
                  )}
                  <button
                    type="button"
                    className="btn modalaction_btn no-print"
                    onClick={() => setInfoModal(true)}
                  >
                    <i className="fa-solid fa-pen-to-square"></i>
                  </button>
                </div>
                Address:{" "}
                <b>
                  Nakodar Road Beside Silver OAK Appartments Jalandhar City,
                  Punjab-144003
                </b>
                <br />
                GST: <b>03ADWPG0246P1Z8</b> <br />
                Contact no: <b> 94172-81252,98150-37755 </b> <br />
                Email id: <b> panviklighting@gmail.com </b> <br />
                Salesperson:{" "}
                {quotationInfo && <b>{quotationInfo.salesperson} </b>}{" "}
                <b>{userDetails ? userDetails.name : ""} </b> | Mobile Number :{" "}
                <b>{userDetails ? userDetails.phone : ""}</b>
              </div>
            </div>
            <div
              className="d-flex mb-2"
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <p className="tm_mb2">
                Subject:{" "}
                <b className="tm_primary_color">
                  {quotationInfo?.Subject || "N/A"}
                </b>
              </p>
            </div>
            <div className="tm_table tm_style1 tm_mb30">
              <div className="tm_round_border">
                <div className="tm_table_responsive">
                  {draftLoaded && (
                    <GetSwitchQuotationTables
                      initialItems={initialItems}
                      onTotalChange={setSubTotal}
                      onRowsChange={handleRowsChange}
                      onTotalUpdate={handleTotalAmountChange}
                    />
                  )}
                  {showModalClientDetails && (
                    <CustomerModal
                      onClose={closeModal}
                      client={showModalClientDetails}
                      onConfirm={handleClientConfirm}
                    />
                  )}
                </div>
              </div>
              <div className="tm_invoice_footer my-2">
                <div className="tm_left_footer px-0">
                  <textarea
                    className="form-control tm_remarks_box no-print"
                    placeholder="Enter remarks here..."
                    rows="1"
                    cols="30"
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                  ></textarea>
                  {remarks.trim() && (
                    <p className="qp-print-only"><b>Remarks:</b> {remarks.trim()}</p>
                  )}
                </div>
                <div className="tm_right_footer">
                  <GSTCalculator
                    totalAmount={subTotal}
                    onGSTChange={handleGSTChange}
                  />
                </div>
              </div>
            </div>
            <hr />
            <p>
              <b>
                <i>
                  Thank you for considering us for your needs. Here is the proposal as
                  you requested.
                </i>
              </b>
            </p>
            <div className="term_box">
              <h6>Terms and Conditions:</h6>
              <p>
                GST:{" "}
                <b>
                  {gstDetails.gst_type !== "exclude" || !gstDetails.gstAmount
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
                Warranty / Guarantee: <b>As per company norms {warrantyGuarantee ? `– ${warrantyGuarantee}` : ""}</b>
              <textarea
                className="form-control tm_remarks_box no-print"
                placeholder="Enter warranty/guarantee details..."
                rows="1"
                cols="30"
                value={warrantyGuarantee}
                onChange={(e) => setWarrantyGuarantee(e.target.value)}
              ></textarea>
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
                For:- Panvik Lighting This is a computer generated document,
                hence signature is not required.
              </p>
            </div>
          </div>
        </div>
        <div className="tm_invoice_btns tm_hide_print">
          {savedAt && (
            <span className="qp-saved" title={`Saved in this browser ${timeAgo(savedAt)}`}>
              <i className="fa-solid fa-circle-check" /> Draft saved
            </span>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="tm_invoice_btn tm_color1"
          >
            <span className="tm_btn_icon">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="ionicon"
                viewBox="0 0 512 512"
              >
                <path
                  d="M384 368h24a40.12 40.12 0 0040-40V168a40.12 40.12 0 00-40-40H104a40.12 40.12 0 00-40 40v160a40.12 40.12 0 0040 40h24"
                  fill="none"
                  stroke="currentColor"
                  strokeLinejoin="round"
                  strokeWidth="32"
                ></path>
                <rect
                  x="128"
                  y="240"
                  width="256"
                  height="208"
                  rx="24.32"
                  ry="24.32"
                  fill="none"
                  stroke="currentColor"
                  strokeLinejoin="round"
                  strokeWidth="32"
                ></rect>
                <path
                  d="M384 128v-24a40.12 40.12 0 00-40-40H168a40.12 40.12 0 00-40 40v24"
                  fill="none"
                  stroke="currentColor"
                  strokeLinejoin="round"
                  strokeWidth="32"
                ></path>
                <circle cx="392" cy="184" r="24" fill="currentColor"></circle>
              </svg>
            </span>
            <span className="tm_btn_text">Print</span>
          </button>
          <button
            id="tm_submit_btn"
            className="tm_invoice_btn tm_color2"
            onClick={handleSaveQuotation}
            disabled={isSaving || isLoading || !isFormValid}
          >
            <span className="tm_btn_icon">
              <i className="fa-solid fa-upload"></i>
            </span>
            <span className="tm_btn_text">
              {isSaving ? "Submitting..." : "Submit"}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
export default Quotation;