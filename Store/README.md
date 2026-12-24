# Veloura · Inventario y caja

Aplicación local para una tienda y un usuario de confianza. El ZIP incluye el código fuente y el JAR ejecutable con React y H2 integrados. La primera apertura crea una base vacía. Las pruebas usan datos independientes.

## Arranque rápido

1. Extrae todo el ZIP en una carpeta con permisos de escritura. Abre una terminal en Store. Comprueba que `java -version` muestra Java 21.
2. En Windows ejecuta **iniciar.cmd**. En Linux o macOS ejecuta `java -jar bin/veloura.jar`.
3. Cuando aparezca VELOURA_PORT=8080, abre [Veloura](http://127.0.0.1:8080/). Mantén la consola abierta mientras trabajas. Detén el servidor con Ctrl+C antes de cambiar a Electron.

Si el puerto está ocupado, ejecuta `java -jar bin/veloura.jar --server.port=8090` y abre [el puerto alternativo](http://127.0.0.1:8090/). El JAR funciona sin descargar dependencias. Las imágenes remotas requieren conexión.

## Escritorio

Con Java 21 y Node.js 22.12+ o 24 en PATH, ejecuta **escritorio.cmd** en Windows. La primera vez npm descarga las dependencias. En Linux o macOS, desde frontend, ejecuta en orden:

```sh
npm ci
node node_modules/electron/install.js
npm run desktop
```

Electron lanza bin/veloura.jar en un puerto local libre y abre el frontal servido por Spring. Al cerrar la ventana, Java detecta la salida del proceso y libera H2. Espera unos segundos antes de volver a abrir. Si falla el inicio, consulta backend.log en los datos de usuario de Electron. Usa solo un modo de arranque a la vez.

## Primer recorrido

1. Crea una categoría en **Categorías**.
2. En **Productos** añade el SKU, precio en USD, categoría y al menos una combinación de talla y color. Para artículos simples usa talla Única. Cada variante tiene sus propias unidades. Puedes editar el producto o desmarcar su disponibilidad para archivarlo sin perder ventas anteriores.
3. En **Inventario** añade variantes o registra entradas y salidas con motivo. Una salida que supere las existencias se rechaza. El historial muestra el saldo tras cada operación.
4. En **Caja** busca por nombre o SKU, selecciona variantes y ajusta cantidades. Efectivo y tarjeta registran el medio de pago declarado por el vendedor. No realizan un cargo bancario. Un pedido pendiente conserva el precio y no reserva existencias.
5. En **Ventas** cobra o cancela los pendientes y abre el detalle para imprimir un comprobante interno. El cobro valida el stock de todas las líneas. Si una falla se revierte la operación completa.
6. **Resumen** calcula ingresos por ventas cobradas, pedidos pendientes, productos y alertas para productos activos con cinco unidades o menos en total. Inventario destaca también las variantes bajas.

## Datos y copias

La base está en `%USERPROFILE%\.veloura\store.mv.db` en Windows o `~/.veloura/store.mv.db` en Linux y macOS. Para usar una ruta de imagen como `/uploads/bota.jpg`, coloca la foto en `.veloura/media/uploads/bota.jpg` dentro del directorio personal. Solo coloca recursos públicos en media.

Para respaldar, cierra la aplicación y comprueba que Java terminó. Copia la carpeta .veloura completa a un lugar seguro. Para restaurar, con la aplicación cerrada, conserva primero una copia de la carpeta actual y reemplázala por la copia elegida. Guarda una copia antes de actualizar. El esquema inicial usa SQL idempotente. Los cambios futuros de estructura necesitarán migraciones.

La API escucha en 127.0.0.1 y no tiene cuentas ni autenticación. No la expongas a la red. H2 local no está cifrada. Se requiere proteger la cuenta del sistema. El historial se carga completo, adecuado para una tienda pequeña. La moneda de esta versión es USD, como en el proyecto original.

## Desarrollo

Requisitos para reconstruir el proyecto: JDK 21 con JAVA_HOME y bin en PATH, Maven 3.9+, Node.js 22.12+ o 24 y npm. Se necesita internet para la primera instalación. En Windows ejecuta `compilar.cmd` o en Linux/macOS `sh compilar.sh`. Ambos generan React, ejecutan Maven con las pruebas y copian el JAR a bin. El JAR de bin es el que usa Electron en desarrollo.

Para editar React con recarga automática, deja el JAR escuchando en 8080 y ejecuta `npm run dev` en frontend tras instalar las dependencias. Abre [Vite](http://127.0.0.1:5173/). Tras editar vuelve a compilar para actualizar el JAR. Para trabajar solo con Java, importa el pom.xml raíz en tu IDE y ejecuta es.veloura.servidor.Application. Maven incorpora frontend/dist si ya existe. Para ejecutar las cinco pruebas usa `mvn test`.

| Módulo | Responsabilidad |
|---|---|
| inventario | Variantes, ajustes, historial y control de existencias. Expone Stock a catálogo y ventas. |
| catalogo | Altas y cambios de categorías y productos. Crea las variantes dentro de la misma transacción. |
| ventas | Pedidos, líneas con precio histórico, cobro y cancelación. Usa Stock para descontar unidades. |
| servidor | Ensambla los módulos, inicializa H2, sirve React y aplica controles locales y manejo de errores. |
| frontend | React, Vite y proceso principal de Electron. |

Las rutas relativas de la API empiezan por `/api/admin/`. Las listas se leen con GET en categories, products, variants, movements y sales. Los formularios utilizan POST en categories, products, products/{id}/variants, movements y pos/sale. Para editar usa PUT en categories/{id} o products/{id}. DELETE en categories/{id} requiere que esté vacía. GET sales/{id} devuelve las líneas. POST sales/{id}/pay y sales/{id}/cancel procesan pendientes. Los contratos están en los records de Java y las llamadas en frontend/src/pages.

## Crear el instalador para Windows x64

En un equipo Windows x64 con las herramientas de desarrollo anteriores y JDK 21 x64 completo, ejecuta **instalador.cmd**. Usa jlink para incluir Java y electron-builder para generar un instalador NSIS en frontend/release. El equipo de destino no debería necesitar Java, Maven ni Node instalados. El instalador no está firmado. Revisa las licencias de la distribución de Java antes de distribuirla.

La generación del EXE y su instalación en Windows quedan pendientes de validación. Prueba en una máquina limpia el arranque, la impresión, la persistencia tras cerrar y reabrir y la actualización conservando la carpeta de datos.

## Verificación de esta entrega

- Compilación de React y empaquetado Maven correctos. Cinco pruebas de integración superadas, incluyendo reversión de operaciones parciales y doble cobro de un pedido.
- Prueba en Chromium con el JAR, desde el alta de categoría y producto hasta la venta, el ajuste y la consulta del ticket. Se comprobó el contenido de H2 tras reiniciar, el cobro posterior de un pendiente con tarjeta y la salida de Java al finalizar el proceso padre.
- El entorno Linux de pruebas impidió abrir la ventana nativa de Electron. Quedan pendientes la prueba en un escritorio real, la impresión y la validación del instalador Windows.
