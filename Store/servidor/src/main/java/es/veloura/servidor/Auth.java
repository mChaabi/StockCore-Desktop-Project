package es.veloura.servidor;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.util.List;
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
        Object role = session == null ? null : session.getAttribute("role");
        Object store = session == null ? null : session.getAttribute("store");
        return Map.of("setup", noUsers(), "user", user == null ? "" : user,
                "role", role == null ? "" : role, "store", store == null ? "tetouan" : store);
    }

    @PostMapping("/setup")
    public synchronized void setup(@Valid @RequestBody Credentials c, HttpServletRequest req) {
        if (!noUsers()) throw new IllegalArgumentException("Setup is already done.");
        db.update(
                "insert into app_users values(next value for ids,?,?,'OWNER')",
                c.username().trim(),
                encoder.encode(c.password())
        );
        start(req, c.username().trim(), "OWNER");
    }

    @PostMapping("/login")
    public void login(@Valid @RequestBody Credentials c, HttpServletRequest req) {
        var rows = db.queryForList(
                "select username,password,role from app_users where username=?",
                c.username().trim()
        );
        if (rows.isEmpty() || !encoder.matches(c.password(), (String) rows.getFirst().get("password")))
            throw new IllegalArgumentException("Wrong username or password.");
        start(
                req,
                (String) rows.getFirst().get("username"),
                (String) rows.getFirst().get("role")
        );
    }

    @PostMapping("/logout")
    public void logout(HttpServletRequest req) {
        var session = req.getSession(false);
        if (session != null) session.invalidate();
    }

    private boolean noUsers() {
        return db.queryForObject("select count(*) from app_users", Long.class) == 0;
    }

    private void start(HttpServletRequest req, String username, String role) {
        req.getSession();
        req.changeSessionId();
        req.getSession().setAttribute("user", username);
        req.getSession().setAttribute("role", role);
    }

    @PostMapping("/store")
    public void store(@RequestParam String name, HttpServletRequest req) {
        var session = req.getSession(false);
        if (session == null || session.getAttribute("user") == null)
            throw new IllegalArgumentException("Please log in.");
        if (!List.of("tetouan", "martil").contains(name))
            throw new IllegalArgumentException("Unknown store.");
        session.setAttribute("store", name);
    }

    public record PasswordChange(
            @NotNull @Size(max = 72) String current,
            @NotNull @Size(min = 8, max = 72) String password
    ) {}

    @PostMapping("/password")
    public void password(@Valid @RequestBody PasswordChange c, HttpServletRequest req) {
        var session = req.getSession(false);
        if (session == null || session.getAttribute("user") == null)
            throw new IllegalArgumentException("Please log in.");
        String name = (String) session.getAttribute("user");
        String hash = db.queryForObject(
                "select password from app_users where username=?", String.class, name);
        if (!encoder.matches(c.current(), hash))
            throw new IllegalArgumentException("Current password is wrong.");
        db.update("update app_users set password=? where username=?",
                encoder.encode(c.password()), name);
        req.changeSessionId();
    }
}