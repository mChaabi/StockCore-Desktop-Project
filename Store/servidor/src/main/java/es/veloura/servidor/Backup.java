package es.veloura.servidor;

import java.io.IOException;
import java.nio.file.*;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Map;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin")
public class Backup {

    private final JdbcTemplate db;

    public Backup(JdbcTemplate db) {
        this.db = db;
    }

    @PostMapping("/backup")
    public Map<String, String> create() throws IOException {
        Path folder = Path.of(System.getProperty("user.home"), ".veloura", "backups");
        Files.createDirectories(folder);
        String stamp = LocalDateTime.now()
                .format(DateTimeFormatter.ofPattern("yyyyMMdd-HHmmss"));
        Path file = folder.resolve("veloura-" + stamp + ".zip");
        db.execute("BACKUP TO '" + file.toString().replace("'", "''") + "'");
        return Map.of("file", file.toString());
    }
}
