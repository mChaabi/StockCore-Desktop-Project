package es.veloura.servidor;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.Map;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class Auth {

    private final JdbcTemplate db;
    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();

    public Auth(JdbcTemplate db) {
        this.db = db;
    }

    public record Credentials(
            @NotBlank @Size(max = 50) String username,
            @NotNull @Size(min = 8, max = 72) String password
    ) {}

    @GetMapping("/me")
    public Map<String, Object> me(HttpServletRequest req) {
        var session = req.getSession(false);
        Object user = session == null ? null : session.getAttribute("user");
        return Map.of("setup", noUsers(), "user", user == null ? "" : user);
    }

    @PostMapping("/setup")
    public synchronized void setup(@Valid @RequestBody Credentials c, HttpServletRequest req) {
        if (!noUsers()) throw new IllegalArgumentException("Setup is already done.");
        db.update(
                "insert into app_users values(next value for ids,?,?,'ADMIN')",
                c.username().trim(),
                encoder.encode(c.password())
        );
        start(req, c.username().trim());
    }

    @PostMapping("/login")
    public void login(@Valid @RequestBody Credentials c, HttpServletRequest req) {
        var hashes = db.queryForList(
                "select password from app_users where username=?",
                String.class,
                c.username().trim()
        );
        if (hashes.isEmpty() || !encoder.matches(c.password(), hashes.getFirst()))
            throw new IllegalArgumentException("Wrong username or password.");
        start(req, c.username().trim());
    }

    @PostMapping("/logout")
    public void logout(HttpServletRequest req) {
        var session = req.getSession(false);
        if (session != null) session.invalidate();
    }

    private boolean noUsers() {
        return db.queryForObject("select count(*) from app_users", Long.class) == 0;
    }

    private void start(HttpServletRequest req, String username) {
        req.getSession();
        req.changeSessionId();
        req.getSession().setAttribute("user", username);
    }
}