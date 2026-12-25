import { money, methods, date } from "../api";
import { Product, Table } from "../Ui";
import Charts from "../Charts";
import {
  Wallet,
  ReceiptText,
  Clock,
  Package,
  TriangleAlert,
  ArrowUpRight,
} from "lucide-react";
export default function Dashboard({ products, sales, go, categories }) {
  const active = products.filter((p) => p.active);
  const low = active
    .filter((p) => p.stock_qty <= 5)
    .sort((a, b) => a.stock_qty - b.stock_qty);
  const paid = sales.filter((s) => ["CASH", "CARD"].includes(s.payment));
  const stats = [
    [
      "Revenue",
      money(paid.reduce((sum, s) => sum + Math.round(s.total * 100), 0) / 100),
      Wallet,
      5,
    ],
    ["Paid sales", paid.length, ReceiptText, 5],
    [
      "Pending",
      sales.filter((s) => s.payment === "PENDING").length,
      Clock,
      5,
    ],
    ["Products", products.length, Package, 1],
    ["Low stock", low.length, TriangleAlert, 3],
  ];
  return (
    <>
      <div className="stats">
        {stats.map(([title, n, Icon, i]) => (
          <button key={title} onClick={() => go(i)}>
            <Icon size={18} />
            {title}
            <strong>{n}</strong>
          </button>
        ))}
      </div>
      {!products.length && (
        <section className="welcome">
          <h2>Set up your inventory</h2>
          <p>
            Create a category and add your first product with its sizes, colors and quantities.
          </p>
          <button
            className="gold"
            onClick={() => go(categories.length ? 1 : 2)}
          >
            {categories.length ? "Add product" : "Create category"}{" "}
            <ArrowUpRight size={16} />
          </button>
        </section>
      )}
      <Charts sales={sales} />
      <div className="split">
        <div>
          <h2>
            Low stock <small>Active products with 5 units or fewer</small>
          </h2>
          <Table headers={["Product", "Category", "Units"]}>
            {low.map((p) => (
              <tr key={p.id}>
                <td>
                  <Product p={p} />
                </td>
                <td>{p.category_name}</td>
                <td className="warn">{p.stock_qty}</td>
              </tr>
            ))}
          </Table>
        </div>
        <div>
          <h2>
            Latest orders<small>By creation date</small>
          </h2>
          <section>
            {!sales.length && <p className="empty">No orders yet</p>}
            {sales.slice(0, 6).map((s) => (
              <article key={s.id}>
                <div className="toolbar">
                  <b>
                    #{s.id} · {methods[s.payment]}
                  </b>
                  {money(s.total)}
                </div>
                <small>{date(s.created)}</small>
              </article>
            ))}
            <button onClick={() => go(5)}>
              View sales <ArrowUpRight size={14} />
            </button>
          </section>
        </div>
      </div>
    </>
  );
}
