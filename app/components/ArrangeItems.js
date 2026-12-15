// components/ArrangeItems.js - put quotation items in the order you want, then save it
"use client";
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import axios from "axios";

const API_URL = process.env.NEXT_PUBLIC_API_URL;
const ROW = 64; // every row has this height, so dragging can work out positions

const idOf = (it) => it.id ?? it.item_id;
const amountOf = (it) => Number(it.amount ?? (Number(it.netPrice) || 0) * (Number(it.quantity) || 0)) || 0;
const inr = (v) => {
  const n = Math.round((Number(v) || 0) * 100) / 100;
  return `₹${n.toLocaleString("en-IN", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
};
const clean = (v) => (v && !["N/A", "NULL", "0", "-"].includes(String(v).trim().toUpperCase()) ? String(v).trim() : "");
const nameOf = (it) => clean(it.item_name) || clean(it.customerdescription) || clean(it.itemcode) || "Unnamed item";
const brandOf = (it) => clean(it.brand) || "No brand";
const imageOf = (it) => {
  const src = clean(it.image);
  return src.startsWith("/uploads") ? `${API_URL}${src}` : src;
};
const text = (a, b) => a.localeCompare(b, "en", { numeric: true, sensitivity: "base" });

const SORTS = {
  brand: { label: "Brand, then name", by: (a, b) => text(brandOf(a), brandOf(b)) || text(nameOf(a), nameOf(b)) },
  name: { label: "Name A to Z", by: (a, b) => text(nameOf(a), nameOf(b)) },
  code: { label: "Item code", by: (a, b) => text(clean(a.itemcode) || "~", clean(b.itemcode) || "~") },
  high: { label: "Amount: high to low", by: (a, b) => amountOf(b) - amountOf(a) },
  low: { label: "Amount: low to high", by: (a, b) => amountOf(a) - amountOf(b) },
  qty: { label: "Quantity: high to low", by: (a, b) => b.quantity - a.quantity },
};

const CSS = `
.arr{--m:#7a0a0a;--ink:#1c1c1c;--mute:#626262;--line:#e2ddd5;--soft:#faf6f0;position:fixed;inset:0;z-index:10050;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(20,10,10,.5);color:var(--ink);font-family:"Segoe UI",Arial,Helvetica,sans-serif;font-size:14px;line-height:1.4}
.arr *,.arr *::before,.arr *::after{box-sizing:border-box}
.arr button,.arr input,.arr select{font-family:inherit;margin:0;box-shadow:none}
.arr-box{display:flex;flex-direction:column;width:100%;max-width:820px;height:min(760px,100%);background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 24px 60px -16px rgba(0,0,0,.5)}
.arr-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 20px 12px}
.arr-head h2{margin:0;font-size:19px;font-weight:700;color:var(--ink)}
.arr-x{width:36px;height:36px;border:0;border-radius:8px;background:none;color:var(--mute);font-size:24px;line-height:1;cursor:pointer}
.arr-x:hover{background:var(--soft);color:var(--ink)}
.arr-tools{display:grid;grid-template-columns:minmax(0,1fr) 170px 200px;gap:8px;padding:0 20px 12px}
.arr-tools input,.arr-tools select{width:100%;height:40px;padding:0 12px;border:1px solid #cfc8bd;border-radius:8px;background-color:#fff;color:var(--ink);font-size:14px}
.arr-info{display:flex;align-items:center;flex-wrap:wrap;gap:6px 16px;min-height:40px;padding:6px 20px;border-top:1px solid var(--line);border-bottom:1px solid var(--line);background:var(--soft);font-size:13px}
.arr-info span{margin-right:auto;font-variant-numeric:tabular-nums}
.arr-link{min-height:28px;padding:0;border:0;background:none;color:var(--m);font-size:13px;font-weight:600;cursor:pointer}
.arr-link:hover{text-decoration:underline}
.arr-link:disabled{color:#a39d94;text-decoration:none;cursor:default}
.arr-list{position:relative;flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain}
.arr-list ol{margin:0;padding:0;list-style:none}
.arr-row{position:relative;display:flex;align-items:center;gap:12px;height:${ROW}px;padding:0 20px 0 8px;border-bottom:1px solid var(--line);background:#fff;cursor:grab;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
.arr-row:hover{background:#fdfaf4}
.arr.is-drag{user-select:none;-webkit-user-select:none;cursor:grabbing}
.arr.is-drag .arr-row{transition:transform .16s ease}
.arr-row.held,.arr.is-drag .arr-row.held{z-index:2;transition:none;background:#fff9ea;box-shadow:0 8px 22px -6px rgba(0,0,0,.35)}
.arr-row.just{background:#fff9ea}
.arr-grip{flex:none;display:grid;place-items:center;width:40px;height:52px;padding:0;border:0;background:none;color:#8a8378;cursor:grab;touch-action:none}
.arr.is-drag :is(.arr-row,.arr-grip){cursor:grabbing}
.arr-grip:hover{color:var(--m)}
.arr-no{flex:none;width:48px;height:36px;padding:0;border:1px solid #cfc8bd;border-radius:7px;background:#fff;color:var(--ink);font-size:15px;font-weight:700;text-align:center;font-variant-numeric:tabular-nums}
.arr-pic{flex:none;display:grid;place-items:center;width:44px;height:44px}
.arr-pic img{max-width:100%;max-height:100%;object-fit:contain}
.arr-main{flex:1;min-width:0}
.arr-name,.arr-sub{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.arr-name{font-weight:600}
.arr-sub{color:var(--mute);font-size:12.5px}
.arr-amt{flex:none;text-align:right;font-variant-numeric:tabular-nums}
.arr-amt b{display:block;font-weight:700}
.arr-amt span{color:var(--mute);font-size:12.5px}
.arr-move{flex:none;display:flex;gap:4px}
.arr-move button{display:grid;place-items:center;width:32px;height:36px;padding:0;border:1px solid var(--line);border-radius:7px;background:#fff;color:var(--ink);cursor:pointer}
.arr-move button:hover:not(:disabled){border-color:var(--m);color:var(--m)}
.arr-move button:disabled{opacity:.3;cursor:default}
.arr-note{padding:56px 20px;text-align:center;color:var(--mute)}
.arr-note .arr-link{display:block;margin:8px auto 0}
.arr-foot{display:flex;align-items:center;gap:10px;padding:12px 20px;border-top:1px solid var(--line)}
.arr-foot p{flex:1;min-width:0;margin:0;font-size:13px;color:var(--mute)}
.arr-foot p.bad{color:#b3141b;font-weight:600}
.arr-btn{flex:none;height:42px;padding:0 18px;border:1px solid #cfc8bd;border-radius:8px;background:#fff;color:var(--ink);font-size:14px;font-weight:600;cursor:pointer}
.arr-btn.main{border-color:var(--m);background:var(--m);color:#fff}
.arr-btn:disabled{opacity:.45;cursor:default}
.arr :is(button,input,select):focus-visible{outline:2px solid #d4a91c;outline-offset:1px}
@media (max-width:640px){
  .arr{padding:0}
  .arr-box{height:100%;border-radius:0}
  .arr-head,.arr-tools,.arr-info,.arr-foot{padding-left:14px;padding-right:14px}
  .arr-tools{grid-template-columns:1fr 1fr}
  .arr-tools input{grid-column:1/-1;font-size:16px}
  .arr-tools select{font-size:16px}
  .arr-no{font-size:16px;width:44px}
  .arr-row{gap:8px;padding:0 14px 0 2px}
  .arr-pic,.arr-move{display:none}
  .arr-foot{flex-wrap:wrap}
  .arr-foot p{flex-basis:100%}
  .arr-btn{flex:1}
}
@media (prefers-reduced-motion:reduce){.arr.is-drag .arr-row{transition:none}}
@media print{.arr{display:none}}
`;

/* Position box: type a number and press Enter (or leave the box) to jump there */
function PositionBox({ value, max, label, onMove }) {
  const [draft, setDraft] = useState(null);
  const commit = () => {
    const n = parseInt(draft, 10);
    setDraft(null);
    if (n >= 1 && Math.min(n, max) !== value) onMove(Math.min(n, max) - 1);
  };
  return (
    <input className="arr-no" type="text" inputMode="numeric" aria-label={label} data-typing={draft !== null || undefined} value={draft ?? value}
      onFocus={(e) => e.target.select()}
      onChange={(e) => setDraft(e.target.value.replace(/\D/g, ""))}
      onBlur={() => draft !== null && commit()}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
        if (e.key === "Escape" && draft !== null) { e.stopPropagation(); setDraft(null); }
      }} />
  );
}

export default function ArrangeItems({ quotationId, onClose, onSaved }) {
  const url = `${API_URL}/quotation/${quotationId}/items/`;
  const [items, setItems] = useState(null); // current order on screen
  const [saved, setSaved] = useState([]);   // ids in the order stored on the server
  const [past, setPast] = useState([]);     // earlier orders, for Undo
  const [query, setQuery] = useState("");
  const [brand, setBrand] = useState("");
  const [drag, setDrag] = useState(null);   // { id, from, to, dy }
  const [just, setJust] = useState(null);   // the row moved last
  const [saving, setSaving] = useState(0);  // 0 = idle, otherwise items saved + 1
  const [error, setError] = useState("");
  const [asking, setAsking] = useState(false);
  const [loadNo, setLoadNo] = useState(0);
  const listRef = useRef(null);
  const boxRef = useRef(null);
  const stopDrag = useRef(null);

  useEffect(() => {
    let alive = true;
    setError("");
    axios.get(url, { withCredentials: true })
      .then(({ data }) => { if (alive) { setItems(data); setSaved(data.map(idOf)); } })
      .catch((e) => {
        if (!alive) return;
        if (e.response?.status === 404) setItems([]); // the API answers 404 when there are no items
        else setError("Could not load the items.");
      });
    return () => { alive = false; };
  }, [url, loadNo]);

  const dirty = !!items && items.some((it, i) => idOf(it) !== saved[i]);

  const apply = useCallback((next, movedId = null) => {
    setPast((p) => [...p.slice(-49), items]);
    setItems(next);
    setJust(movedId);
    setAsking(false);
    setError("");
  }, [items]);
  const undo = () => { setItems(past[past.length - 1]); setPast((p) => p.slice(0, -1)); setJust(null); };

  /* ----- filters ----- */
  const brands = useMemo(() => [...new Set((items || []).map(brandOf))].sort(text), [items]);
  const shown = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    return (items || []).filter((it) => {
      if (brand && brandOf(it) !== brand) return false;
      const hay = [it.item_name, it.itemcode, it.customercode, it.customerdescription, it.brand].join(" ").toLowerCase();
      return words.every((w) => hay.includes(w));
    });
  }, [items, query, brand]);
  const filtered = !!items && shown.length !== items.length;
  const shownTotal = shown.reduce((s, it) => s + amountOf(it), 0);
  const placeOf = useMemo(() => new Map((items || []).map((it, i) => [idOf(it), i])), [items]);

  /* ----- moving ----- */
  const moveTo = (id, index) => {
    const it = items[placeOf.get(id)];
    const rest = items.filter((x) => idOf(x) !== id);
    rest.splice(index, 0, it);
    apply(rest, id);
  };
  // to = a place in the list on screen, which may be filtered
  const moveInView = (id, to) => moveTo(id, placeOf.get(idOf(shown[to])));
  const gather = (toTop) => {
    const picked = new Set(shown.map(idOf));
    const rest = items.filter((it) => !picked.has(idOf(it)));
    apply(toTop ? [...shown, ...rest] : [...rest, ...shown]);
  };
  // with a filter on, only the matching items are sorted, inside the places they already hold
  const sortBy = (key) => {
    const sorted = [...shown].sort(SORTS[key].by);
    const picked = new Set(shown.map(idOf));
    let n = 0;
    apply(items.map((it) => (picked.has(idOf(it)) ? sorted[n++] : it)));
  };

  /* ----- drag (mouse and touch) ----- */
  const drop = useRef(null);
  useLayoutEffect(() => { drop.current = moveInView; });
  const startDrag = (e, id, from, startY = e.clientY) => {
    if (saving || stopDrag.current || (e.pointerType === "mouse" && e.button !== 0)) return;
    e.preventDefault();
    const list = listRef.current;
    const startScroll = list.scrollTop, last = shown.length - 1;
    let y = startY, to = from, frame = 0;
    const tick = () => {
      const box = list.getBoundingClientRect();
      // scroll when held near the top or bottom edge
      const edge = y < box.top + 48 ? y - box.top - 48 : y > box.bottom - 48 ? y - box.bottom + 48 : 0;
      if (edge) list.scrollTop += Math.max(-14, Math.min(14, edge / 4));
      const dy = Math.max(-from * ROW, Math.min((last - from) * ROW, y - startY + list.scrollTop - startScroll));
      to = from + Math.round(dy / ROW);
      setDrag((d) => (d && d.dy === dy && d.to === to ? d : { id, from, to, dy }));
      frame = requestAnimationFrame(tick);
    };
    const move = (ev) => { if (ev.pointerId === e.pointerId) y = ev.clientY; };
    const finish = (commit) => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
      stopDrag.current = null;
      setDrag(null);
      if (commit && to !== from) drop.current(id, to);
    };
    const up = (ev) => { if (ev.pointerId === e.pointerId) finish(true); };
    const cancel = (ev) => { if (ev.pointerId === e.pointerId) finish(false); };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    stopDrag.current = () => finish(false);
    tick();
  };
  // Whole row: a mouse drags at once; a finger holds for a moment first, so a swipe still scrolls the list
  const stopHold = useRef(null);
  const pressRow = (e, id, from) => {
    const typing = listRef.current.querySelector("[data-typing]");
    if (typing && typing !== e.target) { typing.blur(); return; } // finish the number being typed first
    if (e.target.closest(".arr-grip")) return startDrag(e, id, from);
    if (e.target.closest("input,button")) return;
    if (e.pointerType === "mouse") { document.activeElement?.blur?.(); return startDrag(e, id, from); }
    stopHold.current?.();
    const x0 = e.clientX, y0 = e.clientY;
    let y = y0;
    const end = () => {
      clearTimeout(timer);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      stopHold.current = null;
    };
    const move = (ev) => { y = ev.clientY; if (ev.pointerId !== e.pointerId || Math.hypot(ev.clientX - x0, y - y0) > 8) end(); };
    const timer = setTimeout(() => { end(); navigator.vibrate?.(15); startDrag(e, id, from, y); }, 280);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
    stopHold.current = end;
  };
  useEffect(() => {
    const list = listRef.current;
    const noScroll = (ev) => { if (stopDrag.current && ev.cancelable) ev.preventDefault(); };
    list.addEventListener("touchmove", noScroll, { passive: false });
    return () => { list.removeEventListener("touchmove", noScroll); stopHold.current?.(); stopDrag.current?.(); };
  }, []);
  const shift = (i, id) => {
    if (!drag) return undefined;
    if (id === drag.id) return { transform: `translateY(${drag.dy}px)` };
    if (i > drag.from && i <= drag.to) return { transform: `translateY(${-ROW}px)` };
    if (i < drag.from && i >= drag.to) return { transform: `translateY(${ROW}px)` };
    return undefined;
  };

  /* ----- save: one small update per item, quantity and discount are sent back unchanged ----- */
  const save = async () => {
    setError("");
    setAsking(false);
    setSaving(1);
    try {
      const { data: fresh } = await axios.get(url, { withCredentials: true });
      const now = new Map(fresh.map((it) => [idOf(it), it]));
      if (fresh.length !== items.length || items.some((it) => !now.has(idOf(it)))) {
        setError("Items were added or removed while this was open. Close and open it again.");
        return;
      }
      const queue = items.map((it, position) => ({ id: idOf(it), position }));
      let failed = null;
      const worker = async () => {
        while (queue.length && !failed) {
          const { id, position } = queue.shift();
          const { quantity, discount } = now.get(id);
          try {
            await axios.put(`${url}${id}`, { position, quantity, discount }, { withCredentials: true });
            setSaving((n) => n + 1);
          } catch (e) { failed = e; }
        }
      };
      await Promise.all([worker(), worker(), worker(), worker()]);
      if (failed) throw failed;
      onSaved();
    } catch (e) {
      console.error("Save order failed:", e);
      setSaved([]); // some rows may already be stored, so keep Save available
      setError("The order was not fully saved. Press Save order to try again.");
    } finally {
      setSaving(0);
    }
  };

  /* ----- close, Esc, focus ----- */
  const close = () => { if (saving) return; if (dirty) setAsking(true); else onClose(); };
  const onKeyDown = (e) => {
    if (e.key === "Escape") { if (stopDrag.current) stopDrag.current(); else close(); }
    if (e.key === "Tab") { // keep Tab inside the window
      const els = [...boxRef.current.querySelectorAll("button,input,select")].filter((x) => !x.disabled && x.offsetParent);
      const a = els[0], z = els[els.length - 1];
      if (e.shiftKey && (document.activeElement === a || !els.includes(document.activeElement))) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && (document.activeElement === z || !boxRef.current.contains(document.activeElement))) { e.preventDefault(); a.focus(); }
    }
  };
  // on window, so Esc still works after a focused button (like "Show all") disappears
  const keys = useRef(null);
  useLayoutEffect(() => { keys.current = onKeyDown; });
  useEffect(() => {
    const onKey = (e) => keys.current(e);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => {
    const before = document.activeElement, overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    boxRef.current?.focus();
    return () => { document.body.style.overflow = overflow; before?.focus?.(); };
  }, []);

  const clear = () => { setQuery(""); setBrand(""); };
  const busy = saving > 0;

  return createPortal(
    <div className={`arr${drag ? " is-drag" : ""}`} onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <style>{CSS}</style>
      <div className="arr-box" ref={boxRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="arr-title" style={{ outline: "none" }}>
        <div className="arr-head">
          <h2 id="arr-title">Arrange items</h2>
          <button type="button" className="arr-x" onClick={close} aria-label="Close">×</button>
        </div>

        <div className="arr-tools">
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Find by name or code" aria-label="Find items" />
          <select value={brand} onChange={(e) => setBrand(e.target.value)} aria-label="Filter by brand">
            <option value="">All brands</option>
            {brands.map((b) => <option key={b} value={b}>{b}</option>)}
          </select>
          <select value="" disabled={busy || shown.length < 2} onChange={(e) => sortBy(e.target.value)} aria-label="Sort items">
            <option value="" disabled>Sort by…</option>
            {Object.entries(SORTS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
          </select>
        </div>

        <div className="arr-info">
          <span>
            {items ? `${filtered ? `${shown.length} of ${items.length}` : items.length} ${items.length === 1 ? "item" : "items"} · ${inr(shownTotal)}` : " "}
          </span>
          {filtered && shown.length > 0 && (
            <>
              <button type="button" className="arr-link" disabled={busy} onClick={() => gather(true)}>Move these to top</button>
              <button type="button" className="arr-link" disabled={busy} onClick={() => gather(false)}>Move to bottom</button>
            </>
          )}
          {(query || brand) && <button type="button" className="arr-link" onClick={clear}>Show all</button>}
          <button type="button" className="arr-link" disabled={!past.length || busy} onClick={undo}>Undo</button>
        </div>

        <div className="arr-list" ref={listRef}>
          {!items && !error && <div className="arr-note">Loading items…</div>}
          {!items && error && <div className="arr-note">{error}<button type="button" className="arr-link" onClick={() => setLoadNo((n) => n + 1)}>Try again</button></div>}
          {items && !shown.length && (
            <div className="arr-note">{items.length ? "No items match." : "This quotation has no items."}
              {items.length > 0 && <button type="button" className="arr-link" onClick={clear}>Show all items</button>}
            </div>
          )}
          <ol>
            {shown.map((it, i) => {
              const id = idOf(it), name = nameOf(it), place = placeOf.get(id), img = imageOf(it);
              return (
                <li key={id} className={`arr-row${drag?.id === id ? " held" : ""}${just === id ? " just" : ""}`} style={shift(i, id)}
                  onPointerDown={(e) => pressRow(e, id, i)} onContextMenu={(e) => (stopDrag.current || stopHold.current) && e.preventDefault()}>
                  <button type="button" className="arr-grip" aria-label={`Drag ${name}. Or use the up and down arrow keys.`} title="Drag to move"
                    onKeyDown={(e) => {
                      const to = e.key === "ArrowUp" ? i - 1 : e.key === "ArrowDown" ? i + 1 : -1;
                      if (e.key === "ArrowUp" || e.key === "ArrowDown") e.preventDefault();
                      if (to >= 0 && to < shown.length && !busy) {
                        const el = e.currentTarget;
                        moveInView(id, to);
                        requestAnimationFrame(() => { el.focus(); el.scrollIntoView({ block: "nearest" }); });
                      }
                    }}>
                    <svg width="14" height="20" viewBox="0 0 14 20" fill="currentColor" aria-hidden="true"><circle cx="4" cy="4" r="1.8" /><circle cx="10" cy="4" r="1.8" /><circle cx="4" cy="10" r="1.8" /><circle cx="10" cy="10" r="1.8" /><circle cx="4" cy="16" r="1.8" /><circle cx="10" cy="16" r="1.8" /></svg>
                  </button>
                  <PositionBox value={place + 1} max={items.length} label={`Position of ${name}`} onMove={(n) => !busy && moveTo(id, n)} />
                  <div className="arr-pic">{img && <img src={img} alt="" draggable={false} loading="lazy" onError={(e) => { e.currentTarget.style.visibility = "hidden"; }} />}</div>
                  <div className="arr-main">
                    <div className="arr-name" title={name}>{name}</div>
                    <div className="arr-sub">{[clean(it.itemcode), clean(it.brand)].filter(Boolean).join(" · ")}</div>
                  </div>
                  <div className="arr-amt"><b>{inr(amountOf(it))}</b><span>Qty {it.quantity}</span></div>
                  <div className="arr-move">
                    <button type="button" disabled={i === 0 || busy} onClick={() => moveInView(id, i - 1)} aria-label={`Move ${name} up`}>↑</button>
                    <button type="button" disabled={i === shown.length - 1 || busy} onClick={() => moveInView(id, i + 1)} aria-label={`Move ${name} down`}>↓</button>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>

        <div className="arr-foot">
          <p className={items && error ? "bad" : ""} role="status">
            {asking ? "Save the new order before closing?" : busy ? `Saving ${Math.min(saving - 1, items.length)} of ${items.length}…` : items && error ? error : dirty ? "Order changed, not saved yet." : ""}
          </p>
          <button type="button" className="arr-btn" disabled={busy} onClick={dirty ? onClose : close}>{dirty ? "Discard" : "Close"}</button>
          <button type="button" className="arr-btn main" disabled={!dirty || busy} onClick={save}>Save order</button>
        </div>
      </div>
    </div>,
    document.body
  );
}