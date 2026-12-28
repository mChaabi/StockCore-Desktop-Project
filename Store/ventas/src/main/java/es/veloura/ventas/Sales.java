package es.veloura.ventas;

import es.veloura.inventario.CurrentUser;
import es.veloura.inventario.Stock;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;

import org.springframework.format.annotation.DateTimeFormat;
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
          @NotNull @Pattern(regexp = "CASH|CARD|PENDING|DEPOSIT|CREDIT") String paymentMethod,
          @NotEmpty @Size(max = 500) List<@NotNull @Valid Item> items,
          @Size(max = 100) String clientName,
          @Size(max = 30) String clientPhone,
          BigDecimal paid
  ) {
    public Cart(String paymentMethod, List<Item> items) {
      this(paymentMethod, items, null, null, null);
    }
  }

  public record Collect(
          @NotNull @DecimalMin("0.01") @Digits(integer = 10, fraction = 2) BigDecimal amount,
          @NotNull @Pattern(regexp = "CASH|CARD") String method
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
    String type = cart.paymentMethod;
    if (type.equals("DEPOSIT") || type.equals("CREDIT")) {
      BigDecimal paid = cart.paid == null ? BigDecimal.ZERO : cart.paid;
      if (cart.clientName == null || cart.clientName.isBlank())
        throw new IllegalArgumentException("Enter the client's name.");
      if (paid.signum() < 0 || paid.compareTo(total) >= 0
              || (type.equals("DEPOSIT") && paid.signum() == 0))
        throw new IllegalArgumentException("Check the amount paid. It must be less than the total.");
      db.update("update sales set client_name=?, client_phone=? where id=?",
              cart.clientName.trim(), cart.clientPhone, id);
      settle(id, new Payment(type));
      if (paid.signum() > 0) addPayment(id, paid);
      if (cart.clientPhone != null && !cart.clientPhone.isBlank())
        db.update("update sales set client_phone=? where id=?", cart.clientPhone.trim(), id);
    } else if (!type.equals("PENDING")) settle(id, new Payment(type));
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
    if (payment.method.equals("CASH") || payment.method.equals("CARD"))
      addPayment(id, db.queryForObject("select total from sales where id=?", BigDecimal.class, id));
  }

  private void addPayment(long saleId, BigDecimal amount) {
    db.update("insert into sale_payments(id,sale_id,amount,username) values(next value for ids,?,?,?)",
            saleId, amount, CurrentUser.name());
  }

  private BigDecimal paidFor(long saleId) {
    return db.queryForObject(
            "select coalesce(sum(amount),0) from sale_payments where sale_id=?", BigDecimal.class, saleId);
  }

  @PostMapping("/sales/{id}/collect")
  @Transactional
  public void collect(@PathVariable long id, @Valid @RequestBody Collect c) {
    var sale = db.queryForMap("select payment,total from sales where id=? for update", id);
    if (!List.of("DEPOSIT", "CREDIT").contains(sale.get("payment")))
      throw new IllegalArgumentException("Nothing to collect.");
    BigDecimal left = ((BigDecimal) sale.get("total")).subtract(paidFor(id));
    if (c.amount.compareTo(left) > 0)
      throw new IllegalArgumentException("The amount is more than the rest.");
    addPayment(id, c.amount);
    if (c.amount.compareTo(left) == 0)
      db.update("update sales set payment=?, paid_by=?, paid_at=current_timestamp where id=?",
              c.method, CurrentUser.name(), id);
  }

  @GetMapping("/stats/products")
  public List<Map<String, Object>> productStats(@RequestParam(defaultValue = "30") int days) {
    return db.queryForList("""
      select p.sku, p.name, coalesce(sum(case when s.id is not null then l.qty else 0 end),0) qty
      from products p
      left join variants v on v.product_id=p.id
      left join sale_lines l on l.variant_id=v.id
      left join sales s on s.id=l.sale_id and s.payment in ('CASH','CARD','CREDIT') and s.created>=?
      where p.active group by p.id,p.sku,p.name order by qty desc
      """, java.sql.Timestamp.valueOf(java.time.LocalDateTime.now().minusDays(days)));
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
                    "update sales set payment='REFUNDED', closed_by=?, closed_at=current_timestamp where id=? and payment in ('CASH','CARD','DEPOSIT','CREDIT')",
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
    BigDecimal paid = paidFor(id);
    if (paid.signum() != 0) addPayment(id, paid.negate());
  }

  @GetMapping("/sales")
  public List<Map<String, Object>> sales() {
    return db.queryForList(
            "select s.*, (select coalesce(sum(amount),0) from sale_payments p where p.sale_id=s.id) paid from sales s order by s.id desc");
  }

  @GetMapping("/sales/{id}")
  public List<Map<String, Object>> lines(@PathVariable long id) {
    return db.queryForList("select * from sale_lines where sale_id=?", id);
  }

  @GetMapping("/reports/day")
  public Map<String, Object> dayReport(
          @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date
  ) {
    var from = java.sql.Timestamp.valueOf(date.atStartOfDay());
    var to = java.sql.Timestamp.valueOf(date.plusDays(1).atStartOfDay());
    var lines = db.queryForList("""
    select s.id, s.created, s.payment, s.sold_by, s.client_name,
      p.sku, p.name, v.size_label, v.color, l.qty, l.price
    from sales s
    join sale_lines l on l.sale_id=s.id
    join variants v on v.id=l.variant_id
    join products p on p.id=v.product_id
    where s.created>=? and s.created<?
    order by s.id
    """, from, to);
    var received = db.queryForObject(
            "select coalesce(sum(amount),0) from sale_payments where created>=? and created<?",
            BigDecimal.class, from, to);
    return Map.of("lines", lines, "received", received);
  }
}