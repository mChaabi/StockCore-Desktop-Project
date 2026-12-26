package es.veloura.servidor;

import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
public class Users {

    private final JdbcTemplate db;

    public Users(JdbcTemplate db) {
        this.db = db;
    }

    public record Member(
            @NotBlank @Size(max = 50) String username,
            @NotNull @Size(min = 8, max = 72) String password,
            @NotNull @Pattern(regexp = "OWNER|MANAGER|EMPLOYEE") String role
    ) {}

    @PostMapping("/users")
    public void save(@Valid @RequestBody Member m, HttpSession session) {
        String name = m.username().trim();
        if (name.equalsIgnoreCase((String) session.getAttribute("user")))
            throw new IllegalArgumentException("You can't change your own account.");
        String hash = new BCryptPasswordEncoder().encode(m.password());
        if (db.update("update app_users set password=?, role=? where username=?", hash, m.role(), name) == 0)
            db.update("insert into app_users values(next value for ids,?,?,?)", name, hash, m.role());
    }

    @GetMapping("/users")
    public List<Map<String, Object>> list(HttpSession session) {
        if (!"OWNER".equals(session.getAttribute("role")))
            throw new IllegalArgumentException("Owners only.");
        return db.queryForList("select username, role from app_users order by role, username");
    }
}