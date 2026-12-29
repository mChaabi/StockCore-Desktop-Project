package es.veloura.ventas;

import es.veloura.inventario.CurrentStore;
import es.veloura.inventario.CurrentUser;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/expenses")
public class Expenses {

    private final JdbcTemplate db;

    public Expenses(JdbcTemplate db) {
        this.db = db;
    }

    public record Expense(
            @NotBlank @Size(max = 100) String person,
            @NotNull @Pattern(regexp = "OUT|IN") String direction,
            @NotNull @DecimalMin("0.01") @Digits(integer = 10, fraction = 2) BigDecimal amount,
            @NotBlank @Size(max = 200) String reason
    ) {}

    @GetMapping
    public List<Map<String, Object>> list() {
        return db.queryForList("select * from expenses where store=? order by id desc", CurrentStore.name());
    }

    @PostMapping
    public void create(@Valid @RequestBody Expense e) {
        db.update(
                "insert into expenses(id,person,direction,amount,reason,recorded_by,store) values(next_id(),?,?,?,?,?,?)",
                e.person().trim(), e.direction(), e.amount(), e.reason().trim(),
                CurrentUser.name(), CurrentStore.name());
    }

    @PostMapping("/{id}/cancel")
    public void cancel(@PathVariable long id) {
        db.update("update expenses set cancelled_by=? where id=? and cancelled_by is null",
                CurrentUser.name(), id);
    }
}