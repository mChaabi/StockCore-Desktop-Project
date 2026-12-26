export async function api(path, body, method = body ? "POST" : "GET") {
  const r = await fetch(path.startsWith("/") ? path : "/api/admin/" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (r.status === 401) location.reload();
  const data = await r.json().catch(() => null);
  if (!r.ok)
    throw Error(data?.message || "Error de servidor (" + r.status + ")");
  return data;
}
export const money = (n) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(
    n,
  );
export const date = (s) =>
  new Date(s).toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  });
export const label = (v) =>
  v.sku + " · " + v.name + " / " + v.size_label + " / " + v.color;
export const methods = {
  CASH: "Cash",
  CARD: "Card",
  PENDING: "Pending",
  CANCELLED: "Cancelled",
  REFUNDED: "Refunded",
  DEPOSIT: "3arbon", 
  CREDIT: "Credit",
};
export const values = (e) => {
  e.preventDefault();
  return Object.fromEntries(new FormData(e.currentTarget));
};
