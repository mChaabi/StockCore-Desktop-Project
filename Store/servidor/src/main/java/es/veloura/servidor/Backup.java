package es.veloura.servidor;

import java.io.IOException;
import java.nio.file.*;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Map;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin")
public class Backup {

    @PostMapping("/backup")
    public Map<String, String> create() throws IOException, InterruptedException {
        Path folder = Path.of(System.getProperty("user.home"), ".veloura", "backups");
        Files.createDirectories(folder);
        String stamp = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMdd-HHmmss"));
        Path file = folder.resolve("veloura-" + stamp + ".sql");
        var command = new ProcessBuilder(
                "C:/Program Files/MySQL/MySQL Server 8.0/bin/mysqldump.exe",
                "-u" + System.getenv().getOrDefault("DB_USER", "root"),
                "--single-transaction", "--routines", "--result-file=" + file, "--databases", "gavilia");
        command.environment().put("MYSQL_PWD", System.getenv("DB_PASSWORD"));
        if (command.inheritIO().start().waitFor() != 0)
            throw new IllegalArgumentException("Backup failed.");
        return Map.of("file", file.toString());
    }
}