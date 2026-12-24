package es.veloura.servidor;

import static org.junit.jupiter.api.Assertions.*;

import es.veloura.catalogo.Catalog;
import es.veloura.inventario.Stock;
import es.veloura.ventas.Sales;
import java.math.BigDecimal;
import java.util.*;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;

@SpringBootTest(
  properties = "spring.datasource.url=jdbc:h2:mem:test;DATABASE_TO_LOWER=TRUE"
)
class StoreTest {

  @Autowired
  Catalog catalog;

  @Autowired
  Stock stock;

  @Autowired
  Sales sales;

  @Autowired
  JdbcTemplate db;

  long category, variant;
  BigDecimal price = new BigDecimal("19.99");
  Stock.Variant v = new Stock.Variant("38", "Negro", "#000000", 5);

  Catalog.Product product(String sku, List<Stock.Variant> variants) {
    return new Catalog.Product(
      "Bota",
      sku,
      price,
      "",
      "",
      category,
      true,
      variants
    );
  }

  @BeforeEach
  void setup() {
    for (String t : List.of(
      "movements",
      "sale_lines",
      "sales",
      "variants",
      "products",
      "categories"
    ))
      db.update("delete from " + t);
    catalog.createCategory(new Catalog.Category("Calzado", ""));
    category = (Long) catalog.categories().getFirst().get("id");
    catalog.create(product("B1", List.of(v)));
    variant = (Long) stock.variants().getFirst().get("id");
  }

  int balance() {
    return (int) stock.variants().getFirst().get("stock");
  }

  long sale(String method, int qty) {
    return (Long) sales
      .create(
        new Sales.Cart(method, List.of(new Sales.Item(variant, qty, price)))
      )
      .get("id");
  }

  @Test
  void duplicateVariantRollsBackWholeProduct() {
    assertThrows(DataIntegrityViolationException.class, () ->
      catalog.create(product("B2", List.of(v, v)))
    );
    assertEquals(1, catalog.products().size());
    assertEquals(1, stock.history().size());
  }

  @Test
  void pendingChargedOnce() {
    long id = sale("PENDING", 2);
    assertEquals(5, balance());
    sales.settle(id, new Sales.Payment("CARD"));
    assertThrows(IllegalArgumentException.class, () ->
      sales.settle(id, new Sales.Payment("CASH"))
    );
    assertEquals(3, balance());
    assertEquals(
      new BigDecimal("39.98"),
      sales.sales().getFirst().get("total")
    );
  }

  @Test
  void rejectedSale() {
    assertThrows(IllegalArgumentException.class, () -> sale("CASH", 6));
    assertTrue(sales.sales().isEmpty());
    assertEquals(5, balance());
  }

  @Test
  void returnRestoresStockOnce() {
    long id = sale("CASH", 2);
    sales.refund(id);
    assertThrows(IllegalArgumentException.class, () -> sales.refund(id));
    assertEquals(5, balance());
    assertEquals("REFUNDED", sales.sales().getFirst().get("payment"));
  }

  @Test
  void secondLineRollback() {
    catalog.create(product("B2", List.of(v)));
    long second = (Long) stock.variants().getLast().get("id");
    long id = (Long) sales
      .create(
        new Sales.Cart(
          "PENDING",
          List.of(
            new Sales.Item(variant, 2, price),
            new Sales.Item(second, 4, price)
          )
        )
      )
      .get("id");
    stock.adjust(new Stock.Adjustment(second, -3, "Recuento"));
    assertThrows(IllegalArgumentException.class, () ->
      sales.settle(id, new Sales.Payment("CARD"))
    );
    assertEquals(5, balance());
    assertEquals("PENDING", sales.sales().getFirst().get("payment"));
    assertEquals(3, stock.history().size());
  }

  @Test
  void cashAndAdjustment() {
    sale("CASH", 3);
    stock.adjust(new Stock.Adjustment(variant, 1, "Entrada"));
    assertEquals(3, balance());
    assertEquals(3L, catalog.products().getFirst().get("stock_qty"));
  }
}
