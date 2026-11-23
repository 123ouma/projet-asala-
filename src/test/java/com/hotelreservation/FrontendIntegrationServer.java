package com.hotelreservation;

import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.SecureRandom;
import java.util.Base64;
import org.springframework.boot.SpringApplication;

/** Local browser-test server. Never connects to the application database. */
public final class FrontendIntegrationServer {
  private FrontendIntegrationServer() {}

  public static void main(String[] args) throws Exception {
    EmbeddedPostgres postgres = EmbeddedPostgres.builder().setPort(0).start();
    Runtime.getRuntime()
        .addShutdownHook(
            new Thread(
                () -> {
                  try {
                    postgres.close();
                  } catch (Exception ignored) {
                  }
                }));
    byte[] secret = new byte[32];
    new SecureRandom().nextBytes(secret);
    System.setProperty("spring.datasource.url", postgres.getJdbcUrl("postgres", "postgres"));
    System.setProperty("spring.datasource.username", "postgres");
    System.setProperty("spring.datasource.password", "postgres");
    System.setProperty("app.jwt.secret", Base64.getEncoder().encodeToString(secret));
    System.setProperty("app.jwt.ttl", "PT1H");
    System.setProperty("app.bootstrap.enabled", "true");
    System.setProperty("app.bootstrap.direction-email", "direction@e2e.example");
    System.setProperty("app.bootstrap.direction-password", "E2eDirector!2026Temporary");
    System.setProperty("app.bootstrap.reception-email", "reception@e2e.example");
    System.setProperty("app.bootstrap.reception-password", "E2eDesk!2026Temporary");
    System.setProperty("app.cors-origins", "http://localhost:4200");
    System.setProperty("server.port", "18080");
    var context = SpringApplication.run(HotelReservationApplication.class, args);
    String stopFile = System.getenv("E2E_STOP_FILE");
    if (stopFile != null) {
      Thread shutdownWatcher =
          new Thread(
              () -> {
                try {
                  while (!Files.exists(Path.of(stopFile))) Thread.sleep(200);
                  context.close();
                  postgres.close();
                  System.exit(0);
                } catch (Exception e) {
                  Thread.currentThread().interrupt();
                }
              },
              "frontend-e2e-shutdown");
      shutdownWatcher.setDaemon(true);
      shutdownWatcher.start();
    }
  }
}
