import { money } from "./api";

function esc(v) {
  return String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function buildRevisionHtml({ items, store, categoryName }) {
  const totalStock = items.reduce((sum, x) => sum + (Number(x.stock_qty) || 0), 0);
  const lowStockCount = items.filter((x) => (Number(x.stock_qty) || 0) <= 5).length;
  const today = new Date().toLocaleDateString("en-GB");

  const rowsHtml = items
    .map((x, idx) => {
      const stock = Number(x.stock_qty) || 0;
      const isLow = stock <= 5;
      const isActive = x.active !== false;
      return `
        <tr class="${isLow ? "row-low" : ""}">
          <td class="num">${idx + 1}</td>
          <td class="mono"><strong>${esc(x.sku)}</strong></td>
          <td>${esc(x.name)}</td>
          <td><span class="pill">${esc(x.category_name || "—")}</span></td>
          <td class="right">${esc(money(x.price ?? 0))}</td>
          <td class="center ${isLow ? "stock-low" : "stock-ok"}">${stock}</td>
          <td class="center"><span class="status ${isActive ? "st-ok" : "st-off"}">${isActive ? "Active" : "Archived"}</span></td>
          <td class="blank"></td>
          <td class="blank"></td>
          <td class="blank wide"></td>
        </tr>`;
    })
    .join("");

  return `<!doctype html><html><head><meta charset="utf-8"/><style>
    @page{size:A4 landscape;margin:10mm}*{box-sizing:border-box}
    body{margin:0;font-family:"Segoe UI",Arial,sans-serif;color:#15181e;background:#fff;font-size:10.5px}
    .header{display:flex;justify-content:space-between;align-items:center;padding:10px 14px;border-radius:8px;background:#121418;color:#f6f7f9;border-bottom:3px solid #d4af37;margin-bottom:10px}
    .brand{font-size:16px;font-weight:700;letter-spacing:.12em;color:#f4d06f}
    .sub{font-size:10.5px;color:#b8c0cc}.meta{text-align:right;font-size:10.5px;line-height:1.45}
    .summary{display:flex;gap:10px;margin-bottom:10px}
    .kpi{flex:1;padding:7px 10px;border-radius:6px;border:1px solid #e2e6ec;background:#f8f9fb}
    .kpi small{display:block;color:#5c6573;font-size:9.5px;text-transform:uppercase}.kpi strong{font-size:14px}
    .kpi.warn{background:#fff5f5;border-color:#f3c2c2}.kpi.warn strong{color:#b42318}
    table{width:100%;border-collapse:collapse}
    thead th{background:#1c2028;color:#f4d06f;text-align:left;padding:6px 7px;border:1px solid #2b313d}
    tbody td{padding:5px 7px;border:1px solid #dde2e8}
    tbody tr.row-low{background:#fff3f3}
    .num{color:#6b7280;width:32px}.mono{font-family:Consolas,monospace}.right{text-align:right}.center{text-align:center}
    .stock-ok{color:#067647;font-weight:700;background:#ecfdf3}.stock-low{color:#b42318;font-weight:700;background:#fef3f2}
    .pill,.status{display:inline-block;padding:2px 6px;border-radius:999px;font-size:9.5px;font-weight:600}
    .pill{background:#eef2f6;color:#334155}.st-ok{background:#dcfce7;color:#166534}.st-off{background:#f1f5f9;color:#475569}
    .blank{min-width:68px;background:#fff!important}.blank.wide{min-width:120px}
  </style></head><body>
    <div class="header">
      <div><div class="brand">GAVILIA · STORE REVISION</div><div class="sub">Inventory Audit &amp; Price Verification Sheet</div></div>
      <div class="meta"><div><strong>Branch:</strong> ${esc((store || "Store").toUpperCase())}</div><div><strong>Filter:</strong> ${esc(categoryName || "All categories")}</div><div><strong>Date:</strong> ${esc(today)}</div></div>
    </div>
    <div class="summary">
      <div class="kpi"><small>References</small><strong>${items.length}</strong></div>
      <div class="kpi"><small>Total Stock</small><strong>${totalStock}</strong></div>
      <div class="kpi warn"><small>Low Stock (&le; 5)</small><strong>${lowStockCount}</strong></div>
    </div>
    <table><thead><tr><th>#</th><th>SKU / Ref</th><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th><th>Counted</th><th>New Price</th><th>Notes</th></tr></thead><tbody>${rowsHtml}</tbody></table>
  </body></html>`;
}

export function exportRevisionPdf(opts) {
  const html = buildRevisionHtml(opts) + `<script>window.onload=()=>setTimeout(()=>{window.focus();window.print();},150);</script>`;
  const win = window.open("", "_blank", "width=1100,height=760");
  if (!win) return;
  win.document.open();
  win.document.write(html);
  win.document.close();
}

export async function downloadRevisionPdf(opts) {
  const html = buildRevisionHtml(opts);
  const branch = (opts.store || "store").toLowerCase();
  const filename = `GAVILIA-Revision-${branch}-${new Date().toISOString().slice(0, 10)}.pdf`;

  if (window.gaviliaDesktop?.saveRevisionPdf) {
    return window.gaviliaDesktop.saveRevisionPdf(html, filename);
  }
  // Browser fallback if not running inside Electron preload
  exportRevisionPdf(opts);
  return { saved: false, fallback: true };
}