package es.veloura.ventas;

import es.veloura.inventario.CurrentUser;
import es.veloura.inventario.Stock;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin")
public class Sales {

  private final JdbcTemplate db;
  private final Stock stock;

  public Sales(JdbcTemplate db, Stock stock) {
    this.db = db;
    this.stock = stock;
  }

  public record Item(
    @Positive long variantId,
    @Min(1) @Max(1000000) int quantity,
    @DecimalMin("0") @Digits(integer = 10, fraction = 2)
    @NotNull BigDecimal price
  ) {}

  public record Cart(
    @NotNull @Pattern(regexp = "CASH|CARD|PENDING") String paymentMethod,
    @NotEmpty @Size(max = 500) List<@NotNull @Valid Item> items
  ) {}

  public record Payment(
    @NotNull @Pattern(regexp = "CASH|CARD") String method
  ) {}

  @PostMapping("/pos/sale")
  @Transactional
  public Map<String, Object> create(@Valid @RequestBody Cart cart) {
    long id = db.queryForObject("select next value for ids", Long.class);
    db.update("insert into sales(id,payment,sold_by) values(?,'PENDING',?)", id, CurrentUser.name());
    BigDecimal total = BigDecimal.ZERO;
    for (Item i : cart.items) {
      int count = db.update(
              """
              insert into sale_lines(sale_id,variant_id,label,price,list_price,qty)
              select ?,v.id,concat(p.sku,' · ',p.name,' / ',v.size_label,' / ',v.color),
                cast(? as decimal(12,2)),p.price,?
              from variants v join products p on p.id=v.product_id
              where v.id=? and p.active and v.stock>=?
              """,
              id, i.price, i.quantity, i.variantId, i.quantity
      );
      if (count != 1) throw new IllegalArgumentException(
        "Check the item's price, status and stock."
      );
      total = total.add(i.price.multiply(BigDecimal.valueOf(i.quantity)));
    }
    db.update("update sales set total=? where id=?", total, id);
    if (!cart.paymentMethod.equals("PENDING")) settle(
      id,
      new Payment(cart.paymentMethod)
    );
    return Map.of("id", id, "total", total);
  }

  @PostMapping("/sales/{id}/pay")
  @Transactional
  public void settle(
    @PathVariable long id,
    @Valid @RequestBody Payment payment
  ) {
    if (
            db.update(
                    "update sales set payment=?, paid_by=?, paid_at=current_timestamp where id=? and payment='PENDING'",
                    payment.method, CurrentUser.name(), id) != 1
    ) throw new IllegalArgumentException("The order is no longer pending.");
    var lines = db.queryForList(
      """
      select l.variant_id,l.qty,p.active from sale_lines l join variants v on v.id=l.variant_id
      join products p on p.id=v.product_id where sale_id=? order by l.variant_id
      """,
      id
    );
    for (var line : lines) {
      if (
        !Boolean.TRUE.equals(line.get("active"))
      ) throw new IllegalArgumentException("Product archived.");
      stock.change(
        (Long) line.get("variant_id"),
        -((Integer) line.get("qty")),
        "Sale",
        id
      );
    }
  }

  @PostMapping("/sales/{id}/cancel")
  public void cancel(@PathVariable long id) {
    if (
            db.update(
                    "update sales set payment='CANCELLED', closed_by=?, closed_at=current_timestamp where id=? and payment='PENDING'",
                    CurrentUser.name(), id) != 1
    ) throw new IllegalArgumentException(
      "Only pending orders can be cancelled."
    );
  }

  @PostMapping("/sales/{id}/return")
  @Transactional
  public void refund(@PathVariable long id) {
    if (
            db.update(
                    "update sales set payment='REFUNDED', closed_by=?, closed_at=current_timestamp where id=? and payment in ('CASH','CARD')",
                    CurrentUser.name(), id) != 1
    ) throw new IllegalArgumentException("Only paid sales can be returned.");
    var lines = db.queryForList(
            "select variant_id,qty from sale_lines where sale_id=? order by variant_id",
            id
    );
    for (var line : lines) stock.change(
            (Long) line.get("variant_id"),
            (Integer) line.get("qty"),
            "Return",
            id
    );
  }

  @GetMapping("/sales")
  public List<Map<String, Object>> sales() {
    return db.queryForList("select * from sales order by id desc");
  }

  @GetMapping("/sales/{id}")
  public List<Map<String, Object>> lines(@PathVariable long id) {
    return db.queryForList("select * from sale_lines where sale_id=?", id);
  }
}
