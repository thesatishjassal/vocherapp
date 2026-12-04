// components/ClientViewQuotation.js (or appropriate location) - Client Component
"use client";
import axios from "axios";
import React, { useState, useEffect, useCallback, useMemo } from "react";
import html2canvas from "html2canvas";

// const QUOTATION_API_URL = "https://api.panvic.in/switch-quotations";
// const CLIENT_API_URL = "https://api.panvic.in/clients/";
import Cookies from "js-cookie";
import SwithcQuotationItemsTable from "./SwitchQuotationItemsTable";
const API_URL = process.env.NEXT_PUBLIC_API_URL;

export default function ClientViewQuotation({ quote }) {
  const [userDetails, setUserDetails] = useState(null);
  const [quotation, setQuotation] = useState(null);
  const [client, setClient] = useState(null);
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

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
    <div className="card tm_container my-4">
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
                <div className="tm_table_responsive">
                  <SwithcQuotationItemsTable quotation_id={quotation.quotation_id} />
                </div>
              </div>
            </div>
            <div className="tm_invoice_footer my-2">
              <div className="tm_left_footer px-0">
                <textarea
                  className="form-control tm_remarks_box no-print opacity-0"
                  placeholder="Enter remarks here..."
                  rows="1"
                  cols="30"
                  defaultValue={quotation.remarks || ""}
                  readOnly
                ></textarea>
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
                  Thank You for considering us for your needs. Here is the
                  purposal as you requested.
                </i>
              </b>
            </p>
            <div className="term_box">
              <h6>Terms and Conditions:</h6>
              {/* <p>
                GST: <b>Including in above prices as per applicable.</b>
              </p> */}
              <p>
                Payment Terms: <b>100% in advance with order.</b>
              </p>
              <p>
                Validity: <b>15 days from the date of quotation.</b>
              </p>
              <p className="m-0">
                Warranty/Guarantee:
                <b>
                  as per company norms &nbsp;
                  {quotation && quotation.warranty_guarantee}
                </b>
              </p>
              <p>
                Responsibility:
                <b>
                  Our responsibility for material counting ceases immediately
                  after delivery.
                </b>
              </p>
              <p>
                Installation & Fixing:
                <b>
                  If required, for any electrical job, we will arrange a
                  technician at extra cost. Installation will take 4-5 days from
                  the date of order.
                </b>
              </p>
              <p>
                Freight Charges: <b>Extra as per actual.</b>
              </p>
              <p>
                Bank Details:
                <b>
                  PANVIK LIGHTING, ICICI BANK, A/C No. 7777-0535-3121, IFSC
                  Code: ICIC0001510, Jalandhar.
                  <br /> We hope you will find our offer in quotation and look
                  forward to your positive response. Please feel free to contact
                  us for any queries.
                </b>
              </p>
              <hr />
              <p>
                For:- Panvik Lighting This is a computer-generated document,
                hence signature is not required.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="tm_invoice_btns no-print">
        {/* <button
          onClick={generateAndUploadPDF}
          className="tm_invoice_btn tm_color1 no-print"
        >
          <span className="tm_btn_icon">
            <i className="fa-solid fa-file-pdf"></i>
          </span>
          <span className="tm_btn_text">Generate PDF & Upload</span>
        </button> */}
        {/* <button
            type="button"
            onClick={() => window.print()}
            className="tm_invoice_btn tm_color1"
          >
            <span className="tm_btn_icon">
              <i className="fa-solid fa-print"></i>
            </span>
            <span className="tm_btn_text">Print</span>
          </button> */}
      </div>
    </div>
  );
}