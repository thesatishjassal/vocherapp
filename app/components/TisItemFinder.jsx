'use client';

import { useState, useEffect, useMemo, useRef } from "react";
import { TIS_ITEMS, TIS_CATEGORIES } from "./tisItems";

/*
  TIS automation item finder (modal).

  Browse only:   <TisItemFinder open={open} onClose={close} />
  Pick items:    <TisItemFinder open={open} onClose={close} onAdd={(item, qty) => ...} />

  With onAdd, every card gets a quantity stepper and an Add button.
*/

const inr = (n) => `₹${Number(n).toLocaleString("en-IN")}`;

const CSS = `
.tis { --ink:#1f2328; --text:#3d434b; --muted:#6b737d; --line:#e7e9ee; --gold:#d3a01d; position:fixed; inset:0; z-index:10040; display:flex; align-items:center; justify-content:center; padding:20px; background:rgba(17,24,39,.5); color:var(--text); text-align:left; }
.tis *, .tis *::before, .tis *::after { box-sizing:border-box; }
.tis-box { display:flex; flex-direction:column; width:100%; max-width:1040px; height:min(780px,100%); border-radius:16px; background:#fff; overflow:hidden; box-shadow:0 30px 60px -20px rgba(0,0,0,.45); }
.tis-head { display:flex; align-items:center; gap:12px; padding:16px 20px 10px; }
.tis-head h5 { margin:0; color:var(--ink); font-size:18px; font-weight:700; }
.tis-head span { color:var(--muted); font-size:13px; }
.tis .tis-close { margin-left:auto; width:36px; height:36px; padding:0 !important; border:0 !important; border-radius:9px !important; background:#f1f2f4 !important; color:var(--ink) !important; font-size:15px; cursor:pointer; box-shadow:none !important; }
.tis-tools { padding:0 20px 12px; border-bottom:1px solid var(--line); }
.tis .tis-tools input { display:block; width:100% !important; height:42px !important; margin:0 0 10px !important; padding:0 14px !important; border:1px solid #d6d9df !important; border-radius:9px !important; background:#fff !important; color:var(--ink) !important; font-size:16px !important; box-shadow:none !important; outline:none !important; }
.tis .tis-tools input:focus { border-color:var(--gold) !important; box-shadow:0 0 0 3px rgba(211,160,29,.2) !important; }
.tis-cats { display:flex; gap:6px; overflow-x:auto; scrollbar-width:none; }
.tis-cats::-webkit-scrollbar { display:none; }
.tis .tis-cat { flex:none; height:32px; padding:0 12px !important; margin:0 !important; border:1px solid var(--line) !important; border-radius:999px !important; background:#fff !important; color:var(--text) !important; font-size:13px; font-weight:600; white-space:nowrap; cursor:pointer; box-shadow:none !important; }
.tis .tis-cat.on { border-color:var(--ink) !important; background:var(--ink) !important; color:#fff !important; }
.tis-list { flex:1; min-height:0; overflow-y:auto; padding:16px 20px 20px; }
.tis-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(220px,1fr)); gap:12px; }
.tis-card { display:flex; flex-direction:column; border:1px solid var(--line); border-radius:12px; overflow:hidden; background:#fff; }
.tis-pic { display:flex; align-items:center; justify-content:center; height:124px; padding:12px; border-bottom:1px solid #f1f2f4; }
.tis-pic img { max-width:100%; max-height:100%; object-fit:contain; }
.tis-info { display:flex; flex-direction:column; flex:1; padding:11px 12px 12px; }
.tis-name { color:var(--ink); font-size:14px; font-weight:700; line-height:1.35; }
.tis-sub { margin-top:3px; color:var(--muted); font-size:12px; line-height:1.4; overflow-wrap:anywhere; }
.tis-price { margin-top:auto; padding-top:9px; color:var(--ink); font-size:16px; font-weight:700; font-variant-numeric:tabular-nums; }
.tis-buy { display:flex; gap:8px; margin-top:9px; }
.tis-qty { display:flex; align-items:center; border:1px solid var(--line); border-radius:9px; }
.tis .tis-qty button { width:32px; height:36px; padding:0 !important; margin:0 !important; border:0 !important; background:none !important; color:var(--ink) !important; font-size:17px; cursor:pointer; box-shadow:none !important; }
.tis .tis-qty button:disabled { opacity:.3; cursor:not-allowed; }
.tis-qty b { min-width:22px; text-align:center; font-size:14px; font-variant-numeric:tabular-nums; }
.tis .tis-add { flex:1; height:38px; padding:0 10px !important; margin:0 !important; border:0 !important; border-radius:9px !important; background:var(--gold) !important; color:#1f2328 !important; font-size:14px; font-weight:700; cursor:pointer; box-shadow:none !important; }
.tis .tis-add.done { background:#1f8a4c !important; color:#fff !important; }
.tis-none { padding:56px 16px; text-align:center; color:var(--muted); font-size:14px; }
.tis button:focus-visible { outline:2px solid var(--gold) !important; outline-offset:2px; }
@media (max-width:640px) {
  .tis { padding:0; }
  .tis-box { height:100%; border-radius:0; }
  .tis-head, .tis-tools, .tis-list { padding-left:14px; padding-right:14px; }
  .tis-grid { grid-template-columns:1fr; gap:10px; }
  .tis-card { flex-direction:row; }
  .tis-pic { flex:none; width:112px; height:auto; border-bottom:0; border-right:1px solid #f1f2f4; }
  .tis-info { min-width:0; }
}
`;

const Card = ({ item, onAdd }) => {
  const [qty, setQty] = useState(1);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => setDone(false), 1200);
    return () => clearTimeout(t);
  }, [done]);

  const add = () => { onAdd(item, qty); setQty(1); setDone(true); };
  const showCode = item.itemcode.toLowerCase() !== item.name.toLowerCase();

  return (
    <div className="tis-card">
      <div className="tis-pic"><img src={item.image} alt="" loading="lazy" /></div>
      <div className="tis-info">
        <div className="tis-name">{item.name}</div>
        {item.description && <div className="tis-sub">{item.description}</div>}
        {showCode && <div className="tis-sub">Code: {item.itemcode}</div>}
        <div className="tis-price">{inr(item.price)}</div>
        {onAdd && (
          <div className="tis-buy">
            <div className="tis-qty">
              <button type="button" onClick={() => setQty(qty - 1)} disabled={qty === 1} aria-label={`Less ${item.name}`}>−</button>
              <b>{qty}</b>
              <button type="button" onClick={() => setQty(qty + 1)} aria-label={`More ${item.name}`}>+</button>
            </div>
            <button type="button" className={`tis-add${done ? " done" : ""}`} onClick={add}>{done ? "Added" : "Add"}</button>
          </div>
        )}
      </div>
    </div>
  );
};

const TisItemFinder = ({ open, onClose, onAdd }) => {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const inputRef = useRef(null);
  const listRef = useRef(null);
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; });

  // while open: focus the search box, Esc closes, page behind doesn't scroll
  useEffect(() => {
    if (!open) return;
    const before = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    inputRef.current?.focus();
    const esc = (e) => { if (e.key === "Escape") closeRef.current(); };
    window.addEventListener("keydown", esc);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", esc);
      before?.focus?.();
    };
  }, [open]);

  useEffect(() => { if (listRef.current) listRef.current.scrollTop = 0; }, [query, category]);

  // every typed word must match, in any order: "8 module socket"
  const matches = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    return TIS_ITEMS.filter((it) => {
      const text = `${it.brand} ${it.name} ${it.itemcode} ${it.description}`.toLowerCase();
      return words.every((w) => text.includes(w));
    });
  }, [query]);

  if (!open) return null;

  const shown = category === "all" ? matches : matches.filter((it) => it.category === category);
  const chips = [{ key: "all", label: "All" }, ...TIS_CATEGORIES];

  return (
    <div className="tis" role="dialog" aria-modal="true" aria-label="TIS automation items" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <style>{CSS}</style>
      <div className="tis-box">
        <div className="tis-head">
          <h5>TIS Automation</h5>
          <span>{shown.length} {shown.length === 1 ? "item" : "items"}</span>
          <button type="button" className="tis-close" onClick={onClose} aria-label="Close"><i className="fa-solid fa-xmark" /></button>
        </div>
        <div className="tis-tools">
          <input ref={inputRef} type="text" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name or code" aria-label="Search TIS items" />
          <div className="tis-cats" role="group" aria-label="Category">
            {chips.map((c) => (
              <button key={c.key} type="button" className={`tis-cat${category === c.key ? " on" : ""}`} aria-pressed={category === c.key} onClick={() => setCategory(c.key)}>{c.label}</button>
            ))}
          </div>
        </div>
        <div className="tis-list" ref={listRef}>
          {shown.length ? (
            <div className="tis-grid">{shown.map((it) => <Card key={it.id} item={it} onAdd={onAdd} />)}</div>
          ) : (
            <div className="tis-none">No TIS items match. Try another word or choose All.</div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TisItemFinder;
