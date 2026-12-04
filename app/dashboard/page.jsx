"use client";
import { useEffect, useMemo, useState } from "react";
import DynamicGreeting from "../components/getGreeting";
import axios from "axios";
import Cookies from "js-cookie";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

/* Who can see what (same rules as before) */
const ROLES = {
  admin: (r) => r === "Admin" || r === "admin",
  sales: (r) => r === "Sales Executive" || r === "Architect",
  stock: (r) => r === "Stock Manager",
};

/* Dashboard tiles, grouped. `count` = API list whose length is shown on the tile. */
const SECTIONS = [
  {
    title: "Sales",
    note: "Quotations, orders and reports",
    tiles: [
      { href: "/getquotation", title: "Quotation", desc: "Lighting quotations", img: "/assets/img/transaction-payment-purchase-business.webp", count: "quotation", who: ["admin", "sales"] },
      { href: "/switchquotation", title: "Switch Quotation", desc: "Wipro Artisa, Nowa & Venia", img: "/assets/img/transaction-payment-purchase-business.webp", count: "switch-quotations", who: ["admin", "sales"] },
      // { href: "/saleorders", title: "Sale Order", desc: "Confirmed customer orders", img: "/assets/img/transaction-payment-purchase-business.webp", count: "salesorder", who: ["admin", "sales"] },
      // { href: "/purchaseorder", title: "Purchase Order", desc: "Orders to suppliers", img: "/assets/img/purchase_order.png", who: ["admin", "sales"] },
      { href: "/report", title: "Reports", desc: "Sales and stock reports", img: "/assets/img/transaction-payment-purchase-business.webp", who: ["admin", "sales"] },
    ],
  },
  {
    title: "Stock",
    note: "Products and stock movement",
    tiles: [
      { href: "/products", title: "Stocks", desc: "Add and manage products", img: "/assets/img/tag-packages-box-marketing-advertisement-pack-branding-icons-4863042.png", count: "products", who: ["admin", "sales", "stock"] },
      { href: "/getinvouchers", title: "In Voucher", desc: "Stock received", img: "/assets/img/file-formats--product-invoice-purchase-record-bill-business-pack-finance-illustrations-4280960.png", count: "invouchers", who: ["admin", "stock"] },
      { href: "/getoutvouchers", title: "Out Voucher", desc: "Stock sent out", img: "/assets/img/commerce-shopping-icons-6159358.webp", count: "outvouchers", who: ["admin", "stock"] },
    ],
  },
  {
    title: "Customers",
    note: "Your client list",
    tiles: [
      { href: "/addclient", title: "Clients", desc: "Add and find clients", img: "/assets/img/Businessman-3D-professions-icon-vector.jpg", count: "clients", who: ["admin", "sales", "stock"] },
    ],
  },
];

const CSS = `
.hd { --ink:#1f2328; --text:#3d434b; --muted:#7a828c; --line:#e7e9ee; --gold:#d3a01d; --gold-soft:#fbf5e6;
  font-family: inherit; color: var(--text); }
.hd *, .hd *::before, .hd *::after { box-sizing: border-box; }
.hd a, .hd a:hover { color: inherit; text-decoration: none; }
.hd-top { display:flex; flex-wrap:wrap; align-items:flex-end; justify-content:space-between; gap:12px; margin: 4px 0 22px; }
.hd-who { display:flex; flex-wrap:wrap; align-items:center; gap:8px; margin-top:6px; color:var(--muted); font-size:13.5px; }
.hd-role { padding:3px 10px; border-radius:999px; background:var(--gold-soft); color:#8a6a10; font-size:12px; font-weight:700; }
.hd-date { color:var(--muted); font-size:13px; }

.hd-sec { margin-bottom: 26px; }
.hd-sec-head { display:flex; align-items:baseline; gap:10px; margin:0 0 12px; }
.hd-sec-head h6 { margin:0; color:var(--ink); font-size:15px; font-weight:700; letter-spacing:.01em; }
.hd-sec-head span { color:var(--muted); font-size:12.5px; }
.hd-sec-head::after { content:""; flex:1; height:1px; background:var(--line); align-self:center; }

.hd-grid { display:grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap:14px; }
.hd-tile { position:relative; display:flex; align-items:center; gap:14px; min-height:88px; padding:16px 16px 16px 16px; border:1px solid var(--line); border-radius:16px;
  background:#fff; box-shadow:0 1px 2px rgba(16,24,40,.04); transition: transform .2s ease, box-shadow .2s ease, border-color .2s ease; }
.hd-tile:hover { transform: translateY(-3px); border-color:#ecd9a6; box-shadow:0 14px 28px -16px rgba(16,24,40,.35); }
.hd-tile:focus-visible { outline:3px solid rgba(211,160,29,.45); outline-offset:2px; }
.hd-ic { flex:none; display:grid; place-items:center; width:58px; height:58px; border-radius:14px; background:var(--gold-soft); overflow:hidden; }
.hd-ic img { width:46px; height:46px; object-fit:contain; mix-blend-mode:multiply; }
.hd-tx { flex:1; min-width:0; padding-right:52px; }
.hd-tx h5 { margin:0; color:var(--ink); font-size:16px; font-weight:700; line-height:1.2; }
.hd-tx p { margin:3px 0 0; color:var(--muted); font-size:12.5px; line-height:1.35; }
.hd-count { position:absolute; top:12px; right:12px; min-width:34px; padding:3px 10px; border-radius:999px; background:#f3f4f6; color:var(--ink);
  font-size:13px; font-weight:700; text-align:center; font-variant-numeric: tabular-nums; }
.hd-count.is-err { color:var(--muted); font-weight:400; }
.hd-go { position:absolute; right:14px; bottom:12px; color:#c9ced6; font-size:12px; transition: color .2s, transform .2s; }
.hd-tile:hover .hd-go { color:var(--gold); transform: translateX(3px); }

.hd-skel { background: linear-gradient(90deg,#f1f2f5 25%,#e7e9ee 37%,#f1f2f5 63%); background-size:400% 100%; animation: hdsk 1.3s ease infinite; border-radius:8px; }
.hd-count.hd-skel { width:34px; height:22px; padding:0; }
.hd-tile.hd-skel-tile { border-color:#f0f1f4; }
@keyframes hdsk { 0% { background-position:100% 50%; } 100% { background-position:0 50%; } }

.hd-empty { padding:28px 16px; border:1px dashed var(--line); border-radius:16px; color:var(--muted); text-align:center; }

@media (max-width: 575px) {
  .hd-grid { grid-template-columns: 1fr 1fr; gap:10px; }
  .hd-tile { flex-direction:column; align-items:flex-start; gap:10px; min-height:0; padding:14px; }
  .hd-ic { width:48px; height:48px; border-radius:12px; }
  .hd-ic img { width:38px; height:38px; }
  .hd-tx { padding-right:0; }
  .hd-tx h5 { font-size:14.5px; }
  .hd-tx p { display:none; }
  .hd-go { display:none; }
}
@media (prefers-reduced-motion: reduce) { .hd-tile, .hd-go, .hd-skel { transition:none; animation:none; } }
`;

export default function Home() {
  const [userDetails, setUserDetails] = useState(null);
  const [ready, setReady] = useState(false);           // cookie read
  const [counts, setCounts] = useState({});            // { quotation: 12, ... } ; null = failed

  // who is signed in
  useEffect(() => {
    try {
      const c = Cookies.get("user_details");
      if (c) setUserDetails(JSON.parse(c));
    } catch (err) {
      console.error("Invalid user_details cookie:", err);
    }
    setReady(true);
  }, []);

  const role = userDetails?.role || "";
  const can = (who) => who.some((k) => ROLES[k](role));

  // tiles this user can see
  const sections = useMemo(
    () => SECTIONS.map((s) => ({ ...s, tiles: s.tiles.filter((t) => can(t.who)) })).filter((s) => s.tiles.length),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [role]
  );

  // fetch counts only for the tiles this user can see
  useEffect(() => {
    if (!ready) return;
    const needed = [...new Set(sections.flatMap((s) => s.tiles.map((t) => t.count).filter(Boolean)))];
    needed.forEach((key) => {
      axios
        .get(`${API_URL}/${key}/`)
        .then((res) => setCounts((p) => ({ ...p, [key]: Array.isArray(res.data) ? res.data.length : 0 })))
        .catch((err) => {
          console.error(`Error fetching ${key}:`, err);
          setCounts((p) => ({ ...p, [key]: null }));
        });
    });
  }, [ready, sections]);

  const today = new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  const Count = ({ k }) => {
    if (!k) return null;
    if (!(k in counts)) return <span className="hd-count hd-skel" aria-label="Loading" />;
    if (counts[k] === null) return <span className="hd-count is-err" title="Could not load">—</span>;
    return <span className="hd-count">{counts[k].toLocaleString("en-IN")}</span>;
  };

  return (
    <div className="hd">
      <style>{CSS}</style>

      <div className="row welcome">
        <DynamicGreeting />
      </div>

      <div className="hd-top">
        <div className="hd-who">
          {userDetails?.name && <span>Signed in as <b style={{ color: "var(--ink)" }}>{userDetails.name}</b></span>}
          {role && <span className="hd-role">{role}</span>}
        </div>
        <span className="hd-date">{today}</span>
      </div>

      {/* loading: skeleton tiles until the cookie is read */}
      {!ready && (
        <div className="hd-grid">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="hd-tile hd-skel-tile">
              <span className="hd-ic hd-skel" />
              <div className="hd-tx">
                <div className="hd-skel" style={{ height: 14, width: "60%" }} />
                <div className="hd-skel" style={{ height: 10, width: "80%", marginTop: 8 }} />
              </div>
            </div>
          ))}
        </div>
      )}

      {ready && sections.length === 0 && (
        <div className="hd-empty">
          Nothing to show for your account yet. Please log in again or ask an admin to check your role.
        </div>
      )}

      {ready &&
        sections.map((s) => (
          <section key={s.title} className="hd-sec">
            <div className="hd-sec-head">
              <h6>{s.title}</h6>
              <span>{s.note}</span>
            </div>
            <div className="hd-grid">
              {s.tiles.map((t) => (
                <a key={t.href} href={t.href} className="hd-tile">
                  <span className="hd-ic"><img src={t.img} alt="" loading="lazy" /></span>
                  <span className="hd-tx">
                    <h5>{t.title}</h5>
                    <p>{t.desc}</p>
                  </span>
                  <Count k={t.count} />
                  <i className="fa-solid fa-arrow-right hd-go" aria-hidden="true" />
                </a>
              ))}
            </div>
          </section>
        ))}
    </div>
  );
}