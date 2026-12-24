package es.veloura.servidor;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.web.context.WebServerInitializedEvent;
import org.springframework.context.event.EventListener;

@SpringBootApplication(scanBasePackages = "es.veloura")
public class Application {

  public static void main(String[] args) {
    SpringApplication.run(Application.class, args);
  }

  @EventListener
  public void ready(WebServerInitializedEvent event) {
    System.out.println("VELOURA_PORT=" + event.getWebServer().getPort());
    String parent = System.getenv("VELOURA_PARENT");
    if (parent != null) ProcessHandle.of(
      Long.parseLong(parent)
    ).ifPresentOrElse(
      p -> p.onExit().thenRun(() -> System.exit(0)),
      () -> System.exit(1)
    );
  }
}
