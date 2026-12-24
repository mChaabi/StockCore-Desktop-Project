import { useState } from "react";
import { api, money, methods } from "../api";
import { Product, SearchBox, matches } from "../Ui";
export default function Pos({ products, variants, cart, setCart, run }) {
  const [q, search] = useState(""),
    [pay, setPay] = useState("CASH");
  const items = variants.filter((v) => cart[v.id]);
  const total =
    items.reduce((sum, v) => sum + Math.round(v.price * 100) * cart[v.id], 0) /
    100;
  function adjust(id, n) {
    const copy = { ...cart };
    if (n) copy[id] = n;
    else delete copy[id];
    setCart(copy);
  }
  function checkout() {
    const body = {
      paymentMethod: pay,
      items: items.map((v) => ({
        variantId: v.id,
        quantity: cart[v.id],
        price: v.price,
      })),
    };
    run(
      () => api("pos/sale", body),
      pay === "PENDING"
        ? "Pedido guardado"
        : "Venta registrada · " + money(total),
      () => setCart({}),
    );
  }
  return (
    <div className="split">
      <div>
        <SearchBox q={q} set={search} />
        {products
          .filter((p) => p.active && matches(p, q))
          .map((p) => (
            <section key={p.id}>
              <div className="toolbar">
                <Product p={p} />
                <b>{money(p.price)}</b>
              </div>
              {variants
                .filter((v) => v.product_id === p.id)
                .map((v) => (
                  <button
                    className="choice"
                    key={v.id}
                    disabled={(cart[v.id] || 0) >= v.stock}
                    onClick={() => adjust(v.id, (cart[v.id] || 0) + 1)}
                  >
                    <i style={{ background: v.hex }} />
                    {v.color} · {v.size_label} ({v.stock})
                  </button>
                ))}
            </section>
          ))}
        {!products.some((p) => p.active && matches(p, q)) && (
          <p>Sin productos disponibles.</p>
        )}
      </div>
      <section className="cart">
        <h2>Venta actual</h2>
        {!items.length && (
          <p>Elige una talla y un color para añadir un artículo.</p>
        )}
        {items.map((v) => (
          <article key={v.id}>
            <b>{v.name}</b>
            <small>
              {v.color} · {v.size_label}
            </small>
            <div className="toolbar">
              <div className="row">
                <button onClick={() => adjust(v.id, cart[v.id] - 1)}>−</button>
                {cart[v.id]}
                <button
                  disabled={cart[v.id] >= v.stock}
                  onClick={() => adjust(v.id, cart[v.id] + 1)}
                >
                  +
                </button>
                <button onClick={() => adjust(v.id, 0)}>×</button>
              </div>
              {money(v.price * cart[v.id])}
            </div>
            {(!v.active || cart[v.id] > v.stock) && (
              <span className="warn">Revisa la cantidad o el estado</span>
            )}
          </article>
        ))}
        <div className="toolbar">
          <h2>Total</h2>
          <h2>{money(total)}</h2>
        </div>
        <select value={pay} onChange={(e) => setPay(e.target.value)}>
          {["CASH", "CARD", "PENDING"].map((m) => (
            <option value={m} key={m}>
              {methods[m]}
            </option>
          ))}
        </select>
        {pay === "PENDING" && <p>El pedido no reserva stock.</p>}
        <button
          className="gold"
          disabled={
            !items.length ||
            items.some((v) => !v.active || cart[v.id] > v.stock)
          }
          onClick={checkout}
        >
          {pay === "PENDING" ? "Guardar pedido" : "Registrar cobro"}
        </button>
      </section>
    </div>
  );
}
