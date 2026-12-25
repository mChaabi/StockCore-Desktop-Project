import { useState } from "react";
import { api, money, methods } from "../api";
import { Product, SearchBox, matches } from "../Ui";

export default function Pos({
  products,
  variants,
  cart,
  setCart,
  run,
  prices,
  setPrices,
}) {
  const [q, search] = useState(""),
    [pay, setPay] = useState("CASH");
  const priceOf = (v) => prices[v.id] ?? v.price;
  const items = variants.filter((v) => cart[v.id]);
  const total =
    items.reduce(
      (sum, v) => sum + Math.round(priceOf(v) * 100) * cart[v.id],
      0,
    ) / 100;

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
        price: priceOf(v),
      })),
    };
    run(
      () => api("pos/sale", body),
      pay === "PENDING" ? "Order saved" : "Sale recorded · " + money(total),
      () => {
        setCart({});
        setPrices({});
      },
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
          <p>No products available.</p>
        )}
      </div>
      <section className="cart">
        <h2>Current sale</h2>
        {!items.length && <p>Choose a size and color to add an item.</p>}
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
              {money(priceOf(v) * cart[v.id])}
            </div>
            {(!v.active || cart[v.id] > v.stock) && (
              <span className="warn">Check the quantity or status</span>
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
        {pay === "PENDING" && <p>The order does not reserve stock.</p>}
        <button
          className="gold"
          disabled={
            !items.length ||
            items.some((v) => !v.active || cart[v.id] > v.stock) ||
            items.some((v) => priceOf(v) === "")
          }
          onClick={checkout}
        >
          {pay === "PENDING" ? "Save order" : "Record payment"}
        </button>
      </section>
    </div>
  );
}