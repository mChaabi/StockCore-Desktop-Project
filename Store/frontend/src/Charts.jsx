import { useEffect, useState } from "react";
import { api, money, methods } from "./api";

function Bars({ title, rows, format = (n) => n }) {
  const max = Math.max(1, ...rows.map((r) => r[1]));
  return (
    <section>
      <h2>{title}</h2>
      {rows.map(([label, value]) => (
        <div className="bar" key={label}>
          <span>{label}</span>
          <div><i style={{ width: (value / max) * 100 + "%" }} /></div>
          <b>{format(value)}</b>
        </div>
      ))}
    </section>
  );
}

export default function Charts({ sales }) {
  const [days, setDays] = useState(7), [products, setProducts] = useState([]);
  useEffect(() => {
    api("stats/products?days=" + days).then(setProducts).catch(() => setProducts([]));
  }, [days, sales]);
  const key = (d) => new Date(d).toLocaleDateString("en-CA");
  const dates = [...Array(days)].map((_, i) => key(Date.now() - (days - 1 - i) * 86400000));
  const done = sales.filter((s) => ["CASH", "CARD", "CREDIT"].includes(s.payment) && dates.includes(key(s.created)));
  const group = (name) => Object.entries(done.reduce((a, s) => {
    a[name(s)] = (a[name(s)] || 0) + Number(s.total);
    return a;
  }, {}));
  const byDay = Object.fromEntries(group((s) => key(s.created)));
  const owed = sales.filter((s) => ["DEPOSIT", "CREDIT"].includes(s.payment))
    .reduce((t, s) => t + Number(s.total) - Number(s.paid), 0);
  const label = (p) => p.sku + " " + p.name;

  return (
    <>
      <div className="toolbar">
        <select value={days} onChange={(e) => setDays(Number(e.target.value))}>
          <option value={7}>Last 7 days</option>
          <option value={30}>Last 30 days</option>
        </select>
        <b>To collect: {money(owed)}</b>
      </div>
      <Bars title="Sales per day" rows={dates.map((d) => [d, byDay[d] || 0])} format={money} />
      <div className="grid">
        <Bars title="Top 5 products (pairs)" rows={products.slice(0, 5).map((p) => [label(p), Number(p.qty)])} />
        <Bars title="Weakest products (pairs)" rows={products.slice(-5).reverse().map((p) => [label(p), Number(p.qty)])} />
        <Bars title="By seller" rows={group((s) => s.sold_by || "Unknown")} format={money} />
        <Bars title="By payment type" rows={group((s) => methods[s.payment])} format={money} />
      </div>
    </>
  );
}