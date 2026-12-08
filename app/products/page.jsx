"use client";
import { useEffect, useState } from "react";
import AddProductForm from "../components/AddProductForm";
import CategoryTable from "../components/CategoryTable";
import SubcategoryTable from "../components/SubcategoryTable";
import ProductsTable from "../components/ProductsTable";
import PriceUploadModal from "../components/PriceUploadModal";

const Products = () => {
  const [showModal, setShowModal] = useState(false);
  const [activeTab, setActiveTab] = useState("products");
  const [tableKey, setTableKey] = useState(0); // bump to reload the products table

  const closeModal = () => setShowModal(false);
  const onProductSaved = () => {
    setShowModal(false);
    setActiveTab("products");
    setTableKey((k) => k + 1); // ProductsTable re-mounts and fetches again
  };

  // Esc closes the popup; page behind does not scroll while it is open
  useEffect(() => {
    if (!showModal) return;
    const onKey = (e) => e.key === "Escape" && closeModal();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [showModal]);

  return (
    <>
      <div className="mini_banner warehouse">
        <div className="content_box">
          <div>
            <h2 className="title">Products</h2>
            <p className="description">Add/Edit Your Products</p>
          </div>
        </div>
      </div>

      <div className="container my-4 p-0">
        {/* Toolbar */}
        <div className="d-flex justify-content-end align-items-center gap-2 mb-3">
          <PriceUploadModal onUpdated={() => window.location.reload()} />
          <button type="button" className="btn btn-warning fw-bold" onClick={() => setShowModal(true)}>
            <i className="fa-solid fa-plus" /> &nbsp;Add Product
          </button>
        </div>

        {/* Nav Tabs */}
        <ul className="nav nav-tabs">
          <li className="nav-item">
            <button className={`nav-link ${activeTab === "products" ? "active" : ""}`} onClick={() => setActiveTab("products")}>
              Products
            </button>
          </li>
          <li className="nav-item">
            <button className={`nav-link ${activeTab === "category" ? "active" : ""}`} onClick={() => setActiveTab("category")}>
              Category
            </button>
          </li>
          <li className="nav-item">
            <button className={`nav-link ${activeTab === "subcategory" ? "active" : ""}`} onClick={() => setActiveTab("subcategory")}>
              Subcategory
            </button>
          </li>
        </ul>

        {/* Tab Content */}
        <div className="tab-content">
          {activeTab === "products" && (
            <div className="tab-pane fade show active">
              <ProductsTable key={tableKey} />
            </div>
          )}
          {activeTab === "category" && (
            <div className="tab-pane fade show active">
              <CategoryTable />
            </div>
          )}
          {activeTab === "subcategory" && (
            <div className="tab-pane fade show active">
              <SubcategoryTable />
            </div>
          )}
        </div>
      </div>

      {/* Add Product popup */}
      {showModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Add product"
          onMouseDown={(e) => e.target === e.currentTarget && closeModal()}
          style={{
            position: "fixed", inset: 0, zIndex: 1060, display: "flex", alignItems: "flex-start",
            justifyContent: "center", padding: "40px 12px", background: "rgba(0,0,0,.45)", overflowY: "auto",
          }}
        >
          <div style={{ width: "100%", maxWidth: 820, background: "#fff", borderRadius: 12, boxShadow: "0 10px 30px rgba(0,0,0,.18)" }}>
            <div className="d-flex justify-content-between align-items-center" style={{ padding: "14px 18px", borderBottom: "1px solid #eee" }}>
              <h5 className="m-0 fw-bold">Add Product</h5>
              <button type="button" onClick={closeModal} aria-label="Close"
                style={{ border: 0, background: "transparent", fontSize: 24, lineHeight: 1, color: "#8a8a8a", cursor: "pointer" }}>
                &times;
              </button>
            </div>
            <div style={{ padding: 18 }}>
              <AddProductForm
                onClose={closeModal}
                setShowModal={setShowModal}
                onSuccess={onProductSaved}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Products;