package es.veloura.servidor;

import java.io.IOException;
import java.nio.file.*;
import java.util.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/admin")
public class Upload {

    private static final Map<String, String> TYPES = Map.of(
            "image/jpeg", ".jpg", "image/png", ".png", "image/webp", ".webp");

    @PostMapping("/upload")
    public Map<String, String> save(@RequestParam("file") MultipartFile file) throws IOException {
        String extension = TYPES.get(String.valueOf(file.getContentType()));
        if (extension == null) throw new IllegalArgumentException("Use a JPG, PNG or WEBP image.");
        Path folder = Path.of(System.getProperty("user.home"), ".veloura", "media", "uploads");
        Files.createDirectories(folder);
        String name = UUID.randomUUID() + extension;
        file.transferTo(folder.resolve(name));
        return Map.of("url", "/uploads/" + name);
    }
}