"use client";
import { useCallback, useState } from "react";
import AddProductForm from "../components/AddProductForm";
import CategoryTable from "../components/CategoryTable";
import SubcategoryTable from "../components/SubcategoryTable";
import ProductsTable from "../components/ProductsTable";
import PriceUploadModal from "../components/PriceUploadModal";

const Products = () => {
  const [showModal, setShowModal] = useState(false);
  const [activeTab, setActiveTab] = useState("products");
  const [tableKey, setTableKey] = useState(0); // bump to reload the products table
const closeModal = useCallback(() => setShowModal(false), []);
  // const closeModal = () => setShowModal(false);
  const onProductSaved = () => {
    setShowModal(false);
    setActiveTab("products");
    setTableKey((k) => k + 1); // ProductsTable re-mounts and fetches again
  };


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

      {/* Add Product popup (AddProductForm has its own modal) */}
<AddProductForm
  show={showModal}
  onClose={closeModal}
  onSave={onProductSaved}
/>
    </>
  );
};

export default Products;