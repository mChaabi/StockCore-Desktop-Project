const fs = require("node:fs");
const path = require("node:path");

const dictionary = `
Guardado. Actualiza para ver los datos.|Saved. Refresh to see the data.
Crea una categoría y añade tu primer producto con sus tallas, colores y cantidades.|Create a category and add your first product with its sizes, colors and quantities.
Productos activos con 5 unidades o menos|Active products with 5 units or fewer
Elige una talla y un color para añadir un artículo.|Choose a size and color to add an item.
Gestiona las variantes y existencias en Inventario.|Manage variants and stock in Inventory.
Revisa la cantidad o el estado|Check the quantity or status
El pedido no reserva stock.|The order does not reserve stock.
Sin productos disponibles.|No products available.
Buscar por nombre o SKU|Search by name or SKU
Imagen (URL o /uploads/…)|Image (URL or /uploads/…)
Categoría, SKU o variante duplicados, o registro vinculado a otros datos.|Duplicate category, SKU or variant, or record linked to other data.
Revisa los campos obligatorios, cantidades y precios.|Check the required fields, quantities and prices.
Revisa el precio, el estado y las existencias del artículo.|Check the item's price, status and stock.
Stock insuficiente, variante inexistente o cantidad fuera de rango.|Not enough stock, unknown variant or quantity out of range.
Solo se pueden cancelar pedidos pendientes.|Only pending orders can be cancelled.
El pedido ya no está pendiente.|The order is no longer pending.
El servidor se ha detenido. Comprueba si otra instancia tiene abierta la base de datos.|The server stopped. Check if another instance has the database open.
Tiempo de inicio agotado.|Startup timed out.
Consulta |Check 
El registro ya no existe.|The record no longer exists.
Añade una variante.|Add a variant.
Producto archivado.|Product archived.
Stock inicial|Initial stock
Prepara tu inventario|Set up your inventory
Aún no hay pedidos|No orders yet
Por fecha de creación|By creation date
Fecha de creación|Creation date
Todos los estados|All statuses
Todas las categorías|All categories
Crear primera categoría|Create first category
Disponible en caja|Available at checkout
¿Registrar cobro de|Record payment of
¿Cancelar pedido|Cancel order
" en "|" by "
Inventario actualizado|Inventory updated
Categoría guardada|Category saved
Categoría eliminada|Category deleted
Producto guardado|Product saved
Pedido guardado|Order saved
Pedido cancelado|Order cancelled
Venta registrada|Sale recorded
Guardar producto|Save product
Guardar pedido|Save order
Registrar cobro|Record payment
Venta actual|Current sale
Editar producto|Edit product
Nuevo producto|New product
Añadir producto|Add product
Crear producto|Create product
Crear categoría|Create category
Nueva variante|New variant
Añadir variante|Add variant
Ventas cobradas|Paid sales
Últimos pedidos|Latest orders
Ver ventas|View sales
Stock bajo|Low stock
Conectando…|Connecting…
MI TIENDA|MY STORE
Tienda local|Local store
GESTIÓN|MANAGEMENT
COMERCIO|SALES
Precio (USD)|Price (USD)
Selecciona…|Select…
Sin registros|No records
Categorías|Categories
Categoría|Category
Productos|Products
Producto|Product
Inventario|Inventory
Movimientos|Movements
Existencias|Stock
Unidades|Units
Variante|Variant
Acciones|Actions
Descripción|Description
Actualizar|Refresh
Resumen|Dashboard
Ingresos|Revenue
Pendientes|Pending
Pendiente|Pending
Cancelado|Cancelled
Cancelar|Cancel
Archivado|Archived
Activo|Active
Efectivo|Cash
Tarjeta|Card
Entrada|Stock in
Salida|Stock out
Motivo|Reason
Ajustar|Adjust
Guardar|Save
Editar|Edit
Eliminar|Delete
Detalle|Details
Volver|Back
Imprimir|Print
Nombre|Name
Precio|Price
Estado|Status
Fecha|Date
Cambio|Change
Saldo|Balance
Ventas|Sales
Venta|Sale
Caja|Checkout
Pago|Payment
Talla|Size
Tono|Shade
Inicial|Initial
Única|One size
Negro|Black
N.º|No.
es-ES|en-US
lang="es"|lang="en"
`;

const pairs = dictionary.trim().split("\n")
  .map((line) => line.split("|"))
  .sort((a, b) => b[0].length - a[0].length);

const files = [
  "frontend/index.html",
  "frontend/src/App.jsx",
  "frontend/src/Ui.jsx",
  "frontend/src/api.js",
  ...["Dashboard", "Products", "Categories", "Inventory", "Pos", "Sales"]
    .map((n) => `frontend/src/pages/${n}.jsx`),
  "frontend/electron/main.cjs",
  "catalogo/src/main/java/es/veloura/catalogo/Catalog.java",
  "inventario/src/main/java/es/veloura/inventario/Stock.java",
  "ventas/src/main/java/es/veloura/ventas/Sales.java",
  "servidor/src/main/java/es/veloura/servidor/Errors.java",
];

for (const file of files) {
  const full = path.join(__dirname, file);
  if (!fs.existsSync(full + ".bak")) fs.copyFileSync(full, full + ".bak");
  let text = fs.readFileSync(full, "utf8");
  for (const [es, en] of pairs) {
    const escaped = es.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    text = text.replace(new RegExp(escaped.replace(/ /g, "\\s+"), "g"), () => en.trim());
  }
  if (file.endsWith("main.cjs")) text = text.replace('"\\nCheck"', '"\\nCheck "');
  fs.writeFileSync(full, text);
  console.log("Translated:", file);
}