import { useState, useEffect, useRef } from "react";

const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;

const GSTCalculator = ({
  totalAmount = 0,
  onGSTChange,
  initialData = null,
}) => {
  // ✅ DEFAULT VALUES
  const [gstPercentage, setGstPercentage] = useState(18);
  const [gstType, setGstType] = useState("include");

  const [enableDiscount, setEnableDiscount] = useState(false);
  const [discountValue, setDiscountValue] = useState(0);

  // ✅ PREVENT API OVERRIDE AFTER FIRST LOAD
  const hasLoaded = useRef(false);

  // ✅ LOAD API DATA (EDIT MODE SAFE)
  useEffect(() => {
    if (initialData && !hasLoaded.current) {
      setGstPercentage(initialData.gst_percentage ?? 18);
      setGstType(initialData.gst_type ?? "include");

      const discountPercent = initialData.additional_discount_percentage ?? 0;

      setEnableDiscount(discountPercent > 0);
      setDiscountValue(discountPercent);

      hasLoaded.current = true;
    }
  }, [initialData]);

  const formatNumber = (num) =>
    parseFloat(num || 0).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  // Discount is always between 0 and 100 %
  const discountPct = enableDiscount ? Math.min(Math.max(Number(discountValue) || 0, 0), 100) : 0;

  // ✅ CALCULATION LOGIC
  // 1. GST: "exclude" adds GST on top, "include" keeps the price as it is (GST already inside)
  // 2. Additional discount is taken off the amount after GST
  const base = Number(totalAmount) || 0;
  const gstAmount = gstType === "exclude" && gstPercentage > 0 ? round2((base * gstPercentage) / 100) : 0;
  const withoutGST = base;
  const amountAfterGST = round2(base + gstAmount);
  const discountAmount = round2((amountAfterGST * discountPct) / 100);
  const finalTotal = round2(amountAfterGST - discountAmount);

  // ✅ SEND CLEAN DATA TO PARENT
  useEffect(() => {
    if (onGSTChange) {
      onGSTChange({
        gstAmount,
        totalWithGST: finalTotal,
        withoutGST,

        // backend fields
        gst_percentage: Number(gstPercentage || 0),
        gst_type: gstType,
        amount_before_discount: amountAfterGST,
        additional_discount_percentage: discountPct,
        additional_discount_amount: discountAmount,
        amount_after_discount: finalTotal,
        final_amount: finalTotal,
      });
    }
  }, [gstAmount, finalTotal, withoutGST, gstPercentage, gstType, amountAfterGST, discountPct, discountAmount, onGSTChange]);

  return (
    <div className="row m-3 p-4 border gst-calc">
      <style>{`
        .gst-calc .gst-table td { padding: 6px 8px; }
        .gst-calc .gst-disc td { color: #c0392b; }
        @media print {
          .gst-calc { margin: 0 !important; padding: 0 !important; border: 0 !important; }
          .gst-calc .gst-table { margin-top: 0 !important; }
          .gst-calc .gst-table td { padding: 2px 8px; }
        }
      `}</style>

      {/* ---------- controls (hidden when printing) ---------- */}
      <div className="col-md-4 mb-2 no-print">
        <label className="form-label">GST %</label>
        <input
          type="number"
          value={gstPercentage}
          onChange={(e) => setGstPercentage(parseFloat(e.target.value) || 0)}
          className="form-control"
        />
      </div>

      <div className="col-md-4 mb-2 no-print">
        <label className="form-label">GST Type</label>
        <select value={gstType} onChange={(e) => setGstType(e.target.value)} className="form-select">
          <option value="include">Include GST (price includes tax)</option>
          <option value="exclude">Exclude GST (tax added on top)</option>
        </select>
      </div>

      <div className="col-md-4 d-flex align-items-end mb-2 no-print">
        <div className="form-check form-switch">
          <input
            className="form-check-input"
            type="checkbox"
            id="gst-extra-disc"
            checked={enableDiscount}
            onChange={() => setEnableDiscount(!enableDiscount)}
          />
          <label className="form-check-label ms-2" htmlFor="gst-extra-disc">Additional Discount</label>
        </div>
      </div>

      {enableDiscount && (
        <div className="col-md-4 mb-3 no-print">
          <label className="form-label">Discount %</label>
          <input
            type="number"
            min="0"
            max="100"
            value={discountValue}
            onChange={(e) => setDiscountValue(parseFloat(e.target.value) || 0)}
            className="form-control"
          />
        </div>
      )}

      {/* ---------- summary (also printed) ---------- */}
      <table className="table mt-3 mb-0 gst-table">
        <tbody>
          <tr>
            <td><b>Sub Total :</b></td>
            <td className="text-end">{formatNumber(base)}</td>
          </tr>

          {gstAmount > 0 && (
            <tr>
              <td><b>GST ({gstPercentage}%) :</b></td>
              <td className="text-end">+ {formatNumber(gstAmount)}</td>
            </tr>
          )}

          {discountAmount > 0 && (
            <tr className="gst-disc">
              <td><b>Additional Discount ({discountPct}%) :</b></td>
              <td className="text-end">- {formatNumber(discountAmount)}</td>
            </tr>
          )}

          <tr className="table-success">
            <td>
              <b>Final Total{gstType === "include" && gstPercentage > 0 ? " (GST included)" : ""} :</b>
            </td>
            <td className="text-end"><b>{formatNumber(finalTotal)}</b></td>
          </tr>
        </tbody>
      </table>
    </div>
  );
};

export default GSTCalculator;