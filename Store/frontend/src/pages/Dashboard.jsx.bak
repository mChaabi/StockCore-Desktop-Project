import { money, methods, date } from "../api";
import { Product, Table } from "../Ui";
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
      "Ingresos",
      money(paid.reduce((sum, s) => sum + Math.round(s.total * 100), 0) / 100),
      Wallet,
      5,
    ],
    ["Ventas cobradas", paid.length, ReceiptText, 5],
    [
      "Pendientes",
      sales.filter((s) => s.payment === "PENDING").length,
      Clock,
      5,
    ],
    ["Productos", products.length, Package, 1],
    ["Stock bajo", low.length, TriangleAlert, 3],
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
          <h2>Prepara tu inventario</h2>
          <p>
            Crea una categoría y añade tu primer producto con sus tallas,
            colores y cantidades.
          </p>
          <button
            className="gold"
            onClick={() => go(categories.length ? 1 : 2)}
          >
            {categories.length ? "Añadir producto" : "Crear categoría"}{" "}
            <ArrowUpRight size={16} />
          </button>
        </section>
      )}
      <div className="split">
        <div>
          <h2>
            Stock bajo <small>Productos activos con 5 unidades o menos</small>
          </h2>
          <Table headers={["Producto", "Categoría", "Unidades"]}>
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
            Últimos pedidos<small>Por fecha de creación</small>
          </h2>
          <section>
            {!sales.length && <p className="empty">Aún no hay pedidos</p>}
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
              Ver ventas <ArrowUpRight size={14} />
            </button>
          </section>
        </div>
      </div>
    </>
  );
}
