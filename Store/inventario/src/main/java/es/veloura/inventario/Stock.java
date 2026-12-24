package es.veloura.inventario;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin")
public class Stock {

  private final JdbcTemplate db;

  public Stock(JdbcTemplate db) {
    this.db = db;
  }

  public record Variant(
    @NotBlank @Size(max = 50) String size,
    @NotBlank @Size(max = 50) String color,
    @NotNull @Pattern(regexp = "#[a-fA-F0-9]{6}") String colorHex,
    @Min(0) @Max(1000000) int stock
  ) {}

  @Transactional
  @PostMapping("/products/{id}/variants")
  public void add(@PathVariable long id, @Valid @RequestBody Variant v) {
    long key = db.queryForObject("select next value for ids", Long.class);
    db.update(
      "insert into variants(id,product_id,size_label,color,hex) values(?,?,?,?,?)",
      key,
      id,
      v.size.trim(),
      v.color.trim(),
      v.colorHex
    );
    if (v.stock > 0) change(key, v.stock, "Initial stock", null);
  }

  @GetMapping("/variants")
  public List<Map<String, Object>> variants() {
    return db.queryForList(
      "select id,product_id,size_label,color,hex,stock from variants order by id"
    );
  }

  public record Adjustment(
    @Positive long variantId,
    @Min(-1000000) @Max(1000000) int delta,
    @NotBlank @Size(max = 200) String reason
  ) {}

  @PostMapping("/movements")
  @Transactional
  public void adjust(@Valid @RequestBody Adjustment a) {
    change(a.variantId, a.delta, a.reason.trim(), null);
  }

  @Transactional
  public void change(long id, int delta, String reason, Long sale) {
    if (
      delta == 0 ||
      db.update(
        "update variants set stock=stock+? where id=? and stock+? between 0 and 100000000",
        delta,
        id,
        delta
      ) != 1
    ) throw new IllegalArgumentException(
      "Not enough stock, unknown variant or quantity out of range."
    );
    db.update(
            """
            insert into movements(id,variant_id,delta,balance,reason,sale_id,username)
            select next value for ids,id,?,stock,?,?,? from variants where id=?
            """,
            delta, reason, sale, CurrentUser.name(), id
    ) ;
  }

  @GetMapping("/movements")
  public List<Map<String, Object>> history() {
    return db.queryForList("select * from movements order by id desc");
  }
}
