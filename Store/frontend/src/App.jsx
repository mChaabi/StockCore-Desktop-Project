import { useState, useEffect } from "react";
import {
  LayoutDashboard,
  Tags,
  Package,
  ArrowLeftRight,
  ShoppingBag,
  ReceiptText,
  RotateCw,
  Layers3,
} from "lucide-react";
import { api } from "./api";
import Dashboard from "./pages/Dashboard";
import Products from "./pages/Products";
import Categories from "./pages/Categories";
import Inventory from "./pages/Inventory";
import Pos from "./pages/Pos";
import Sales from "./pages/Sales";
const pages = [
  ["Resumen", LayoutDashboard, Dashboard],
  ["Productos", Package, Products],
  ["Categorías", Tags, Categories],
  ["Inventario", ArrowLeftRight, Inventory],
  ["Caja", ShoppingBag, Pos],
  ["Ventas", ReceiptText, Sales],
];
export default function App() {
  const [page, setPage] = useState(0),
    [data, setData] = useState(),
    [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(),
    [cart, setCart] = useState({});
  const [title, , Page] = pages[page];
  async function load() {
    const [categories, products, variants, movements, sales] =
      await Promise.all(
        ["categories", "products", "variants", "movements", "sales"].map((p) =>
          api(p),
        ),
      );
    const byId = new Map(products.map((p) => [p.id, p]));
    setData({
      categories,
      products,
      variants: variants.map((v) => ({ ...byId.get(v.product_id), ...v })),
      movements,
      sales,
    });
  }
  async function run(action, success, done) {
    if (busy) return;
    setBusy(true);
    setNotice(null);
    let saved = false;
    try {
      if (action) {
        const result = await action();
        saved = true;
        done?.();
        setNotice({
          text: success + (result?.id ? " · N.º " + result.id : ""),
        });
      }
      await load();
    } catch (e) {
      setNotice({
        error: true,
        text: saved ? "Guardado. Actualiza para ver los datos." : e.message,
      });
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    run();
  }, []);
  function go(i) {
    setPage(i);
    setNotice(null);
  }
  return (
    <>
      <aside>
        <div className="brand">
          <Layers3 /> VELOURA
        </div>
        {pages.map(([name, Icon], i) => (
          <div key={name}>
            {i === 0 && <small>GESTIÓN</small>}
            {i === 4 && <small>COMERCIO</small>}
            <button
              disabled={busy}
              className={i === page ? "selected" : ""}
              onClick={() => go(i)}
            >
              <Icon size={18} />
              {name}
              {i === 4 && Object.keys(cart).length > 0 && (
                <b> · {Object.keys(cart).length}</b>
              )}
            </button>
          </div>
        ))}
        <div className="foot">
          <i /> Tienda local<small>Veloura Desktop · 1.0</small>
        </div>
      </aside>
      <main>
        <header>
          <div>
            <small>MI TIENDA &nbsp; / &nbsp; {title.toUpperCase()}</small>
            <h1>{title}</h1>
          </div>
          <button title="Actualizar" disabled={busy} onClick={() => run()}>
            <RotateCw size={16} />
            Actualizar
          </button>
        </header>
        {notice && (
          <div
            role="status"
            className={"notice " + (notice.error ? "bad" : "")}
          >
            {notice.text}
            <button onClick={() => setNotice(null)}>×</button>
          </div>
        )}
        {data ? (
          <fieldset disabled={busy}>
            <Page {...data} run={run} go={go} cart={cart} setCart={setCart} />
          </fieldset>
        ) : (
          busy && "Conectando…"
        )}
      </main>
    </>
  );
}
