import { useState } from "react";
import { api, money } from "../api";
import { Product, SearchBox, matches } from "../Ui";
import { usePages } from "../Pager";

const sizePrefix = (v) =>
  v.size_label && v.size_label !== "One size" ? v.size_label + " · " : "";

export default function Pos({ products, variants, run, openInvoice }) {
  const [q, search] = useState(""),
    [product, setProduct] = useState(),
    [variant, setVariant] = useState(),
    [price, setPrice] = useState(""),
    [qty, setQty] = useState(1),
    [items, setItems] = useState([]),
    [type, setType] = useState("CASH"),
    [client, setClient] = useState(""),
    [phone, setPhone] = useState(""),
    [paid, setPaid] = useState("");
  const later = type === "DEPOSIT" || type === "CREDIT";
  const current =
    variant && price !== "" && qty >= 1 && qty <= variant.stock
      ? { v: variant, price: Number(price), qty: Number(qty) }
      : null;
  const all = current
    ? [...items.filter((i) => i.v.id !== current.v.id), current]
    : items;
  const total =
    all.reduce((s, i) => s + Math.round(i.price * 100) * i.qty, 0) / 100;

  function pick(v) {
    setVariant(v);
    setPrice(v.price);
    setQty(1);
  }
  function addMore() {
    setItems(all);
    setProduct();
    setVariant();
    setPrice("");
    setQty(1);
  }
  function sell() {
    let id;
    run(
      async () => {
        const r = await api("pos/sale", {
          paymentMethod: type,
          items: all.map((i) => ({
            variantId: i.v.id,
            quantity: i.qty,
            price: i.price,
          })),
          clientName: client,
          clientPhone: phone,
          paid: Number(paid) || 0,
        });
        id = r.id;
        return r;
      },
      "Sale saved",
      () => {
        setItems([]);
        setProduct();
        setVariant();
        setPrice("");
        setQty(1);
        setClient("");
        setPhone("");
        setPaid("");
        openInvoice(id);
      },
    );
  }

  const [shown, pager] = usePages(
    products.filter((p) => p.active && matches(p, q)),
  );

  return (
    <div className="split">
      <div>
        <h2>1. Choose a product</h2>
        <SearchBox q={q} set={search} />
        <div className="picker">
          {shown.map((p) => (
            <button
              key={p.id}
              className={product?.id === p.id ? "on" : ""}
              onClick={() => {
                setProduct(p);
                setVariant();
              }}
            >
              <Product p={p} />
            </button>
          ))}
        </div>
        {pager}
        {product && (
          <section>
            <h2>2. Choose size and color</h2>
            {variants
              .filter((v) => v.product_id === product.id)
              .map((v) => (
                <button
                  key={v.id}
                  className={"choice " + (variant?.id === v.id ? "gold" : "")}
                  disabled={!v.stock}
                  onClick={() => pick(v)}
                >
                  {sizePrefix(v)}
                  {v.color} ({v.stock})
                </button>
              ))}
          </section>
        )}
      </div>
      <section className="cart">
        <h2>3. Price and payment</h2>
        {items.map((i) => (
          <article key={i.v.id} className="toolbar">
            {i.v.name} · {sizePrefix(i.v)}
            {i.v.color} × {i.qty}
            <span>
              {money(i.price * i.qty)}
              <button onClick={() => setItems(items.filter((x) => x !== i))}>
                ×
              </button>
            </span>
          </article>
        ))}
        {variant && (
          <>
            <p>
              {variant.name} · {sizePrefix(variant)}
              {variant.color}
            </p>
            <label>
              Sale price
              <input
                type="number"
                min="0"
                step="0.01"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
              />
            </label>
            <label>
              Quantity
              <input
                type="number"
                min="1"
                max={variant.stock}
                value={qty}
                onChange={(e) => setQty(e.target.value)}
              />
            </label>
            <button onClick={addMore} disabled={!current}>
              + Add another item
            </button>
          </>
        )}
        <label>
          Payment
          <select value={type} onChange={(e) => setType(e.target.value)}>
            <option value="CASH">Cash</option>
            <option value="CARD">Card</option>
            <option value="DEPOSIT">3arbon</option>
            <option value="CREDIT">Credit</option>
          </select>
        </label>
        {later && (
          <>
            <label>
              Client name
              <input
                value={client}
                maxLength="100"
                onChange={(e) => setClient(e.target.value)}
              />
            </label>
            -{" "}
            <label>
              Phone
              <input
                value={phone}
                maxLength="30"
                onChange={(e) => setPhone(e.target.value)}
              />
            </label>
            <label>
              Paid now
              <input
                type="number"
                min="0"
                step="0.01"
                value={paid}
                onChange={(e) => setPaid(e.target.value)}
              />
            </label>
            <p>Rest: {money(total - (Number(paid) || 0))}</p>
          </>
        )}
        <h2>Total {money(total)}</h2>
        <button
          className="gold"
          disabled={!all.length || (variant && !current)}
          onClick={sell}
        >
          Sell and show invoice
        </button>
      </section>
    </div>
  );
}