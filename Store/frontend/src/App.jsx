import { useState, useEffect } from "react";
import {
  LayoutDashboard,
  Tags,
  Package,
  ArrowLeftRight,
  ShoppingBag,
  ReceiptText,
  RotateCw,
  DatabaseBackup,
  UserPlus,
  HandCoins,
  Wallet,
  KeyRound,
} from "lucide-react";
import { api } from "./api";
import Dashboard from "./pages/Dashboard";
import Products from "./pages/Products";
import Categories from "./pages/Categories";
import Inventory from "./pages/Inventory";
import Pos from "./pages/Pos";
import Sales from "./pages/Sales";
import Users from "./pages/Users";
import Debts from "./pages/Debts";
import Expenses from "./pages/Expenses";
import Account from "./pages/Account";
import { LanguageSelect } from "./i18n";
import gaviliaLogo from "./assets/gaviliaLogo.png";
import { ThemeSelect } from "./theme.jsx";

const pages = [
  ["Dashboard", LayoutDashboard, Dashboard],
  ["Products", Package, Products],
  ["Categories", Tags, Categories],
  ["Inventory", ArrowLeftRight, Inventory],
  ["Checkout", ShoppingBag, Pos],
  ["Sales", ReceiptText, Sales],
  ["Users", UserPlus, Users],
  ["Client debts", HandCoins, Debts],
  ["Expenses", Wallet, Expenses],
  ["My account", KeyRound, Account],
];

// Added store, startPage, and switchStore so multi-branch switching works cleanly
export default function App({
  user,
  role,
  logout,
  store,
  startPage,
  switchStore,
}) {
  // Respect an explicit startPage (including 0); otherwise keep the RBAC default
  const [page, setPage] = useState(startPage ?? (role === "EMPLOYEE" ? 4 : 0)),
    [data, setData] = useState(),
    [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(),
    [cart, setCart] = useState({});
  const [title, , Page] = pages[page];
  const [prices, setPrices] = useState({});
  const [invoiceId, setInvoiceId] = useState(null);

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
          text: success + (result?.id ? " · No. " + result.id : ""),
        });
      }
      await load();
    } catch (e) {
      setNotice({
        error: true,
        text: saved ? "Saved. Refresh to see the data." : e.message,
      });
    } finally {
      setBusy(false);
    }
  }

  // 1. Load the data when the app opens
  useEffect(() => {
    run();
  }, []);

  // 2. Hide the green message after 4 seconds
  useEffect(() => {
    if (!notice || notice.error) return;
    const timer = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  function go(i) {
    setPage(i);
    setNotice(null);
  }

  return (
    <>
      <aside>
        <div className="brand">
          <img src={gaviliaLogo} alt="Gavilia" className="brand-logo" />
          <span>GAVILIA</span>
        </div>
        <LanguageSelect />
        <ThemeSelect />
        {/* Branch switcher: highlights active store and avoids no-op switches */}
        <small>STORE</small>
        <select
          aria-label="Store"
          disabled={busy}
          value={store}
          onChange={(e) => switchStore(e.target.value)}
        >
          <option value="tetouan">Gavilia Tetouan</option>
          <option value="martil">Gavilia Martil</option>
        </select>
        {pages.map(([name, Icon], i) => (
          <div
            key={name}
            hidden={
              (role === "EMPLOYEE" && ![4, 5, 7, 8, 9].includes(i)) ||
              (i === 6 && role !== "OWNER")
            }
          >
            {i === 0 && <small>MANAGEMENT</small>}
            {i === 4 && <small>SALES</small>}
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
          <i /> Local store<small>Gavilia Desktop · 1.0</small>
        </div>
      </aside>
      <main>
        <header>
          <div>
            {/* Breadcrumb reflects the active Gavilia branch */}
            <small>
              GAVILIA {store?.toUpperCase()} &nbsp; / &nbsp;{" "}
              {title.toUpperCase()}
            </small>
            <h1>{title}</h1>
          </div>
          <div className="row">
            {role === "OWNER" && (
              <button
                disabled={busy}
                onClick={() =>
                  run(
                    () => api("backup", {}),
                    "Backup saved in .veloura\\backups",
                  )
                }
              >
                <DatabaseBackup size={16} />
                Backup
              </button>
            )}
            <button onClick={logout}>Log out ({user})</button>
            <button title="Refresh" disabled={busy} onClick={() => run()}>
              <RotateCw size={16} />
              Refresh
            </button>
          </div>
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
            <Page
              {...data}
              user={user}
              run={run}
              go={go}
              cart={cart}
              setCart={setCart}
              role={role}
              prices={prices}
              store={store}
              setPrices={setPrices}
              invoiceId={invoiceId}
              setInvoiceId={setInvoiceId}
              openInvoice={(id) => {
                setInvoiceId(id);
                setPage(5);
              }}
            />
          </fieldset>
        ) : (
          busy && "Connecting…"
        )}
      </main>
    </>
  );
}
