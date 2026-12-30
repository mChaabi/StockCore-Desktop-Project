import { useState } from "react";

export function usePages(items) {
  const [page, setPage] = useState(1),
   [size, setSize] = useState(10);
  const last = Math.max(1, Math.ceil(items.length / size));
  const now = Math.min(page, last);
  const numbers = [...new Set([1, now - 1, now, now + 1, last])]
    .filter((n) => n >= 1 && n <= last);

  const bar = items.length > 10 && (
    <div className="pager">
      <span>{(now - 1) * size + 1}–{Math.min(now * size, items.length)} / {items.length}</span>
      <select value={size} onChange={(e) => { setSize(Number(e.target.value)); setPage(1); }}>
        {[10, 25, 50].map((n) => <option key={n} value={n}>{n}</option>)}
      </select>
      <button type="button" disabled={now === 1} onClick={() => setPage(now - 1)}>‹</button>
      {numbers.map((n, i) => (
        <span key={n}>
          {i > 0 && n - numbers[i - 1] > 1 && "… "}
          <button type="button" className={n === now ? "gold" : ""} onClick={() => setPage(n)}>{n}</button>
        </span>
      ))}
      <button type="button" disabled={now === last} onClick={() => setPage(now + 1)}>›</button>
    </div>
  );
  return [items.slice((now - 1) * size, now * size), bar];
}