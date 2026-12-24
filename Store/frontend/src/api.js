export async function api(path, body, method = body ? "POST" : "GET") {
  const r = await fetch("/api/admin/" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await r.json().catch(() => null);
  if (!r.ok)
    throw Error(data?.message || "Error de servidor (" + r.status + ")");
  return data;
}
export const money = (n) =>
  new Intl.NumberFormat("es-ES", { style: "currency", currency: "USD" }).format(
    n,
  );
export const date = (s) =>
  new Date(s).toLocaleString("es-ES", {
    dateStyle: "medium",
    timeStyle: "short",
  });
export const label = (v) =>
  v.sku + " · " + v.name + " / " + v.size_label + " / " + v.color;
export const methods = {
  CASH: "Efectivo",
  CARD: "Tarjeta",
  PENDING: "Pendiente",
  CANCELLED: "Cancelado",
};
export const values = (e) => {
  e.preventDefault();
  return Object.fromEntries(new FormData(e.currentTarget));
};
