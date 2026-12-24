package es.veloura.catalogo;

import es.veloura.inventario.Stock;
import es.veloura.inventario.Stock.Variant;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin")
public class Catalog {

  private final JdbcTemplate db;
  private final Stock stock;

  public Catalog(JdbcTemplate db, Stock stock) {
    this.db = db;
    this.stock = stock;
  }

  public record Category(
    @NotBlank @Size(max = 100) String name,
    @Size(max = 2000) String description
  ) {}

  public record Product(
    @NotBlank @Size(max = 120) String name,
    @NotBlank @Size(max = 60) String sku,
    @NotNull
    @DecimalMin("0")
    @Digits(integer = 10, fraction = 2)
    BigDecimal price,
    @Size(max = 2000) String description,
    @Size(max = 2048) String imageUrl,
    @Positive long categoryId,
    boolean active,
    List<@NotNull @Valid Variant> variants
  ) {}

  private void check(int count) {
    if (count != 1) throw new IllegalArgumentException(
      "El registro ya no existe."
    );
  }

  @GetMapping("/categories")
  public List<Map<String, Object>> categories() {
    return db.queryForList("select * from categories order by name");
  }

  @PostMapping("/categories")
  public void createCategory(@Valid @RequestBody Category c) {
    db.update(
      "insert into categories values(next value for ids,?,?)",
      c.name.trim(),
      c.description
    );
  }

  @PutMapping("/categories/{id}")
  public void editCategory(
    @PathVariable long id,
    @Valid @RequestBody Category c
  ) {
    check(
      db.update(
        "update categories set name=?,description=? where id=?",
        c.name.trim(),
        c.description,
        id
      )
    );
  }

  @DeleteMapping("/categories/{id}")
  public void deleteCategory(@PathVariable long id) {
    check(db.update("delete from categories where id=?", id));
  }

  @GetMapping("/products")
  public List<Map<String, Object>> products() {
    return db.queryForList(
      """
      select p.*,c.name category_name,(select sum(stock) from variants where product_id=p.id) stock_qty
      from products p join categories c on p.category_id=c.id order by p.id desc
      """
    );
  }

  @PostMapping("/products")
  @Transactional
  public Map<String, Long> create(@Valid @RequestBody Product p) {
    if (
      p.variants == null || p.variants.isEmpty()
    ) throw new IllegalArgumentException("Añade una variante.");
    long id = db.queryForObject("select next value for ids", Long.class);
    db.update(
      "insert into products(id,category_id,name,sku,price,description,image_url,active) values(?,?,?,?,?,?,?,?)",
      id,
      p.categoryId,
      p.name.trim(),
      p.sku.trim().toUpperCase(Locale.ROOT),
      p.price,
      p.description,
      p.imageUrl,
      p.active
    );
    p.variants.forEach(v -> stock.add(id, v));
    return Map.of("id", id);
  }

  @PutMapping("/products/{id}")
  public void edit(@PathVariable long id, @Valid @RequestBody Product p) {
    check(
      db.update(
        "update products set category_id=?,name=?,sku=?,price=?,description=?,image_url=?,active=? where id=?",
        p.categoryId,
        p.name.trim(),
        p.sku.trim().toUpperCase(Locale.ROOT),
        p.price,
        p.description,
        p.imageUrl,
        p.active,
        id
      )
    );
  }
}
