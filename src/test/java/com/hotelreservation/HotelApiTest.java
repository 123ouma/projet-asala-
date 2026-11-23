package com.hotelreservation;

import static org.assertj.core.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.fasterxml.jackson.databind.*;
import com.hotelreservation.entity.Utilisateur;
import com.hotelreservation.enums.Role;
import com.hotelreservation.repository.UtilisateurRepository;
import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import java.time.*;
import java.util.*;
import java.util.concurrent.*;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.*;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@AutoConfigureMockMvc
class HotelApiTest {
  static final EmbeddedPostgres POSTGRES = startPostgres();

  static EmbeddedPostgres startPostgres() {
    try {
      return EmbeddedPostgres.builder().setPort(0).start();
    } catch (Exception e) {
      throw new ExceptionInInitializerError(e);
    }
  }

  @DynamicPropertySource
  static void properties(DynamicPropertyRegistry r) {
    r.add("spring.datasource.url", () -> POSTGRES.getJdbcUrl("postgres", "postgres"));
    r.add("spring.datasource.username", () -> "postgres");
    r.add("spring.datasource.password", () -> "postgres");
    r.add("app.jwt.secret", () -> Base64.getEncoder().encodeToString(new byte[32]));
    r.add("app.jwt.ttl", () -> "PT1H");
    r.add("app.bootstrap.enabled", () -> "false");
  }

  @Autowired MockMvc mvc;
  @org.springframework.boot.test.web.server.LocalServerPort int port;
  @Autowired ObjectMapper json;
  @Autowired JdbcTemplate jdbc;
  @Autowired UtilisateurRepository users;
  @Autowired PasswordEncoder passwords;
  @Autowired org.springframework.security.oauth2.jwt.JwtEncoder jwtEncoder;
  @Autowired org.springframework.transaction.PlatformTransactionManager transactionManager;
  @Autowired com.hotelreservation.service.ReservationService reservationService;

  @org.springframework.test.context.bean.override.mockito.MockitoSpyBean
  com.hotelreservation.event.ReservationEventListener eventListener;

  String reception, direction;
  LocalDate start = LocalDate.now(Clock.systemUTC()).plusDays(10);
  static String hash;

  @BeforeEach
  void prepare() throws Exception {
    jdbc.execute(
        "TRUNCATE TABLE tokens_revoques,maintenances,reservations,clients,chambres,utilisateurs"
            + " RESTART IDENTITY CASCADE");
    if (hash == null) hash = passwords.encode("TestOnlyPassword!2026");
    for (Role role : Role.values()) {
      Utilisateur u = new Utilisateur();
      u.setEmail(role.name().toLowerCase() + "@test.example");
      u.setPasswordHash(hash);
      u.setRole(role);
      users.saveAndFlush(u);
    }
    reception = login("receptionniste@test.example");
    direction = login("direction@test.example");
  }

  String login(String email) throws Exception {
    return body(mvc.perform(
                post("/api/auth/login")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(
                        json.writeValueAsString(
                            Map.of("email", email, "password", "TestOnlyPassword!2026"))))
            .andExpect(status().isOk())
            .andReturn())
        .get("accessToken")
        .asText();
  }

  JsonNode body(MvcResult r) throws Exception {
    return json.readTree(r.getResponse().getContentAsByteArray());
  }

  JsonNode send(String route, Object payload, int expected) throws Exception {
    return body(
        mvc.perform(
                post(route)
                    .header("Authorization", "Bearer " + reception)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(json.writeValueAsString(payload)))
            .andExpect(status().is(expected))
            .andReturn());
  }

  Map<String, Object> client(String email) {
    return Map.of(
        "nom", "Diallo", "prenom", "Aminata", "telephone", "+229 12345678", "email", email);
  }

  long newClient() throws Exception {
    return send("/api/clients", client("client@example.com"), 201).get("idClient").asLong();
  }

  Map<String, Object> room(String numero, String etat) {
    return Map.of("numero", numero, "type", "DOUBLE", "prix", 100, "etat", etat);
  }

  long newRoom(String numero, String etat) throws Exception {
    return send("/api/chambres", room(numero, etat), 201).get("idChambre").asLong();
  }

  Map<String, Object> stay(long client, long room, LocalDate a, LocalDate d) {
    return Map.of(
        "clientId",
        client,
        "chambreId",
        room,
        "dateArrivee",
        a.toString(),
        "dateDepart",
        d.toString());
  }

  ResultActions getAs(String route, String token) throws Exception {
    return mvc.perform(get(route).header("Authorization", "Bearer " + token));
  }

  @Test
  void authenticationAndRevocation() throws Exception {
    getAs("/api/auth/me", reception)
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.role").value("RECEPTIONNISTE"))
        .andExpect(jsonPath("$.passwordHash").doesNotExist());
    mvc.perform(
            post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"receptionniste@test.example\",\"password\":\"wrong\"}"))
        .andExpect(status().isUnauthorized());
    mvc.perform(
            post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"unknown@test.example\",\"password\":\"wrong\"}"))
        .andExpect(status().isUnauthorized());
    getAs("/api/clients", "invalid")
        .andExpect(status().isUnauthorized())
        .andExpect(jsonPath("$.status").value(401));
    mvc.perform(get("/api/clients")).andExpect(status().isUnauthorized());
    mvc.perform(post("/api/auth/logout").header("Authorization", "Bearer " + reception))
        .andExpect(status().isNoContent());
    getAs("/api/auth/me", reception).andExpect(status().isUnauthorized());
  }

  @Test
  void permissionsAreEnforcedForBothRoles() throws Exception {
    for (String path : List.of("/api/clients", "/api/chambres", "/api/reservations"))
      getAs(path, direction).andExpect(status().isForbidden());
    for (String path :
        List.of(
            "/api/statistiques/kpi", "/api/statistiques/occupation", "/api/rapports/occupation")) {
      getAs(path, reception).andExpect(status().isForbidden());
      getAs(path, direction).andExpect(status().isOk());
    }
    mvc.perform(
            post("/api/clients")
                .header("Authorization", "Bearer " + direction)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(client("forbidden@test.example"))))
        .andExpect(status().isForbidden());
  }

  @Test
  void clientCrudSearchAndDuplicates() throws Exception {
    long id = newClient();
    send("/api/clients", client("CLIENT@example.com"), 409);
    getAs("/api/clients/" + id, reception).andExpect(status().isOk());
    mvc.perform(
            put("/api/clients/" + id)
                .header("Authorization", "Bearer " + reception)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(client("updated@example.com"))))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.email").value("updated@example.com"));
    for (String keyword : List.of("Diallo", "Aminata", "12345678", "updated@example.com"))
      getAs("/api/clients/recherche?keyword=" + keyword, reception)
          .andExpect(status().isOk())
          .andExpect(jsonPath("$.totalElements").value(1));
    getAs("/api/clients?size=1&sort=nom,desc", reception)
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.size").value(1));
    mvc.perform(delete("/api/clients/" + id).header("Authorization", "Bearer " + reception))
        .andExpect(status().isNoContent());
    getAs("/api/clients/" + id, reception).andExpect(status().isNotFound());
    send("/api/clients", Map.of("nom", "", "prenom", "X", "telephone", "bad", "email", "bad"), 400);
  }

  @Test
  void roomCrudFiltersAndValidation() throws Exception {
    long id = newRoom("101", "DISPONIBLE");
    newRoom("102", "MAINTENANCE");
    send("/api/chambres", room("101", "DISPONIBLE"), 409);
    send(
        "/api/chambres",
        Map.of("numero", "103", "type", "SIMPLE", "prix", -1, "etat", "DISPONIBLE"),
        400);
    send("/api/chambres", room("104", "OCCUPEE"), 400);
    getAs("/api/chambres?numero=101&type=DOUBLE&etat=DISPONIBLE", reception)
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.totalElements").value(1));
    mvc.perform(
            put("/api/chambres/" + id)
                .header("Authorization", "Bearer " + reception)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(room("201", "DISPONIBLE"))))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.numero").value("201"));
    mvc.perform(delete("/api/chambres/" + id).header("Authorization", "Bearer " + reception))
        .andExpect(status().isNoContent());
    getAs("/api/chambres/" + id, reception).andExpect(status().isNotFound());
  }

  @Test
  void availabilityOverlapAdjacentCancellationAndMaintenance() throws Exception {
    long c = newClient(), r = newRoom("101", "DISPONIBLE");
    newRoom("102", "MAINTENANCE");
    String url =
        "/api/chambres/disponibles?dateArrivee=" + start + "&dateDepart=" + start.plusDays(2);
    getAs(url, reception)
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.totalElements").value(1));
    long booking =
        send("/api/reservations", stay(c, r, start, start.plusDays(2)), 201)
            .get("idReservation")
            .asLong();
    getAs(url, reception)
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.totalElements").value(0));
    send("/api/reservations", stay(c, r, start.plusDays(1), start.plusDays(3)), 409);
    send("/api/reservations", stay(c, r, start.plusDays(2), start.plusDays(3)), 201);
    mvc.perform(
            patch("/api/reservations/" + booking + "/annulation")
                .header("Authorization", "Bearer " + reception))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.statut").value("ANNULEE"));
    getAs(url, reception)
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.totalElements").value(1));
    send("/api/reservations", stay(c, r, start, start.plusDays(2)), 201);
    getAs("/api/chambres/disponibles?dateArrivee=" + start + "&dateDepart=" + start, reception)
        .andExpect(status().isBadRequest());
  }

  @Test
  void reservationValidationModificationAndHistory() throws Exception {
    long c = newClient(), r = newRoom("101", "DISPONIBLE"), r2 = newRoom("102", "DISPONIBLE");
    send("/api/reservations", stay(c, r, start, start), 400);
    send("/api/reservations", stay(999, c, start, start.plusDays(1)), 404);
    send("/api/reservations", stay(c, 999, start, start.plusDays(1)), 404);
    var booking = send("/api/reservations", stay(c, r, start, start.plusDays(3)), 201);
    assertThat(booking.get("montant").decimalValue()).isEqualByComparingTo("300.00");
    long id = booking.get("idReservation").asLong();
    mvc.perform(
            put("/api/reservations/" + id)
                .header("Authorization", "Bearer " + reception)
                .contentType(MediaType.APPLICATION_JSON)
                .content(
                    json.writeValueAsString(stay(c, r2, start.plusDays(1), start.plusDays(3)))))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.montant").value(200));
    getAs(
            "/api/reservations?clientId="
                + c
                + "&chambreId="
                + r2
                + "&statut=CONFIRMEE&keyword=Diallo&dateDebut="
                + start
                + "&dateFin="
                + start.plusDays(5),
            reception)
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.totalElements").value(1));
    getAs("/api/reservations/" + id, reception).andExpect(status().isOk());
    mvc.perform(delete("/api/clients/" + c).header("Authorization", "Bearer " + reception))
        .andExpect(status().isConflict());
    mvc.perform(delete("/api/chambres/" + r2).header("Authorization", "Bearer " + reception))
        .andExpect(status().isConflict());
    mvc.perform(
            put("/api/chambres/" + r2)
                .header("Authorization", "Bearer " + reception)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(room("102", "MAINTENANCE"))))
        .andExpect(status().isConflict());
    mvc.perform(
            patch("/api/reservations/999/annulation")
                .header("Authorization", "Bearer " + reception))
        .andExpect(status().isNotFound());
    mvc.perform(
            patch("/api/reservations/" + id + "/annulation")
                .header("Authorization", "Bearer " + reception))
        .andExpect(status().isOk());
    mvc.perform(
            put("/api/reservations/" + id)
                .header("Authorization", "Bearer " + reception)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(stay(c, r2, start, start.plusDays(2)))))
        .andExpect(status().isConflict());
  }

  @Test
  void simultaneousReservationsOnlyOneSucceeds() throws Exception {
    long c = newClient(), r = newRoom("101", "DISPONIBLE");
    String payload = json.writeValueAsString(stay(c, r, start, start.plusDays(2)));
    var gate = new CountDownLatch(1);
    var ready = new CountDownLatch(2);
    try (var pool = Executors.newVirtualThreadPerTaskExecutor()) {
      Callable<Integer> task =
          () -> {
            ready.countDown();
            gate.await();
            return mvc.perform(
                    post("/api/reservations")
                        .header("Authorization", "Bearer " + reception)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andReturn()
                .getResponse()
                .getStatus();
          };
      var a = pool.submit(task);
      var b = pool.submit(task);
      assertThat(ready.await(5, TimeUnit.SECONDS)).isTrue();
      gate.countDown();
      assertThat(List.of(a.get(20, TimeUnit.SECONDS), b.get(20, TimeUnit.SECONDS)))
          .containsExactlyInAnyOrder(201, 409);
    }
    assertThat(
            jdbc.queryForObject(
                "SELECT count(*) FROM reservations WHERE statut='CONFIRMEE'", Long.class))
        .isEqualTo(1);
  }

  @Test
  void databaseConstraintAlsoProtectsDirectWrites() throws Exception {
    long c = newClient(), r = newRoom("101", "DISPONIBLE");
    send("/api/reservations", stay(c, r, start, start.plusDays(2)), 201);
    assertThatThrownBy(
            () ->
                jdbc.update(
                    "INSERT INTO"
                        + " reservations(date_arrivee,date_depart,statut,client_id,chambre_id,prix_nuit,montant,created_at,updated_at)"
                        + " VALUES (?,?,'CONFIRMEE',?,?,100,200,now(),now())",
                    start,
                    start.plusDays(2),
                    c,
                    r))
        .isInstanceOf(org.springframework.dao.DataIntegrityViolationException.class);
  }

  @Test
  void statisticsAndReportsExcludeMaintenance() throws Exception {
    long c = newClient(), r = newRoom("101", "DISPONIBLE");
    newRoom("102", "DISPONIBLE");
    newRoom("103", "MAINTENANCE");
    send("/api/reservations", stay(c, r, start, start.plusDays(2)), 201);
    String period = "?dateDebut=" + start + "&dateFin=" + start.plusDays(2);
    getAs("/api/statistiques/occupation" + period, direction)
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.chambresNuitsOccupees").value(2))
        .andExpect(jsonPath("$.chambresNuitsReservables").value(4))
        .andExpect(jsonPath("$.tauxOccupation").value(50))
        .andExpect(jsonPath("$.evolution[0].chambresMaintenance").value(1));
    getAs("/api/rapports/occupation" + period, direction)
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.global.tauxOccupation").value(50))
        .andExpect(jsonPath("$.periodesMensuelles.length()").value(1));
    getAs("/api/statistiques/kpi?date=" + start, direction)
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.chambresOccupees").value(1))
        .andExpect(jsonPath("$.reservationsConfirmees").value(1));
  }

  @Test
  void swaggerAndCors() throws Exception {
    mvc.perform(get("/v3/api-docs"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.components.securitySchemes.bearerAuth.scheme").value("bearer"))
        .andDo(result -> java.nio.file.Files.write(
            java.nio.file.Path.of("target/openapi.json"),
            result.getResponse().getContentAsByteArray()));
    mvc.perform(get("/swagger-ui/index.html")).andExpect(status().isOk());
    mvc.perform(
            options("/api/clients")
                .header("Origin", "http://localhost:4200")
                .header("Access-Control-Request-Method", "GET"))
        .andExpect(status().isOk())
        .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:4200"));
    mvc.perform(
            options("/api/clients")
                .header("Origin", "https://untrusted.example")
                .header("Access-Control-Request-Method", "GET"))
        .andExpect(status().isForbidden());
  }

  @Test
  void expiredAndWrongAudienceTokensAreRejected() throws Exception {
    var now = Instant.now();
    for (boolean expired : List.of(true, false)) {
      var claims =
          org.springframework.security.oauth2.jwt.JwtClaimsSet.builder()
              .issuer("hotel-reservation")
              .subject("receptionniste@test.example")
              .audience(List.of(expired ? "hotel-api" : "other-api"))
              .issuedAt(now.minusSeconds(7200))
              .expiresAt(expired ? now.minusSeconds(3600) : now.plusSeconds(3600))
              .id(UUID.randomUUID().toString())
              .claim("role", "RECEPTIONNISTE")
              .build();
      var header =
          org.springframework.security.oauth2.jwt.JwsHeader.with(
                  org.springframework.security.oauth2.jose.jws.MacAlgorithm.HS256)
              .build();
      String token =
          jwtEncoder
              .encode(
                  org.springframework.security.oauth2.jwt.JwtEncoderParameters.from(header, claims))
              .getTokenValue();
      getAs("/api/auth/me", token).andExpect(status().isUnauthorized());
    }
  }

  @Test
  void refusedReservationsDoNotBlockAndCanBeConfirmed() throws Exception {
    long c = newClient(), r = newRoom("101", "DISPONIBLE");
    var data = new HashMap<>(stay(c, r, start, start.plusDays(2)));
    data.put("statut", "REFUSEE");
    long id = send("/api/reservations", data, 201).get("idReservation").asLong();
    getAs(
            "/api/chambres/disponibles?dateArrivee=" + start + "&dateDepart=" + start.plusDays(2),
            reception)
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.totalElements").value(1));
    data.put("statut", "CONFIRMEE");
    mvc.perform(
            put("/api/reservations/" + id)
                .header("Authorization", "Bearer " + reception)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(data)))
        .andExpect(status().isOk());
    // Self-update is allowed; an update into a different confirmed stay is rejected.
    mvc.perform(
            put("/api/reservations/" + id)
                .header("Authorization", "Bearer " + reception)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(data)))
        .andExpect(status().isOk());
    send("/api/reservations", stay(c, r, start.plusDays(2), start.plusDays(4)), 201);
    data.put("dateDepart", start.plusDays(3).toString());
    mvc.perform(
            put("/api/reservations/" + id)
                .header("Authorization", "Bearer " + reception)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(data)))
        .andExpect(status().isConflict());
    getAs("/api/reservations/" + id, reception)
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.dateDepart").value(start.plusDays(2).toString()));
  }

  @Test
  void maintenanceExitAndInvalidQueryErrors() throws Exception {
    long c = newClient(), r = newRoom("101", "MAINTENANCE");
    send("/api/reservations", stay(c, r, start, start.plusDays(1)), 409);
    mvc.perform(
            put("/api/chambres/" + r)
                .header("Authorization", "Bearer " + reception)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(room("101", "DISPONIBLE"))))
        .andExpect(status().isOk());
    send("/api/reservations", stay(c, r, start, start.plusDays(1)), 201);
    getAs("/api/chambres/disponibles?dateArrivee=bad&dateDepart=bad", reception)
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.path").value("/api/chambres/disponibles"));
    getAs("/api/clients?sort=nonexistent,asc", reception).andExpect(status().isBadRequest());
    getAs("/api/reservations?dateDebut=" + start, reception).andExpect(status().isBadRequest());
  }

  @Test
  void listenersRunAfterCommitAndNotAfterRollback() throws Exception {
    long c = newClient(), r = newRoom("101", "DISPONIBLE");
    var tx = new org.springframework.transaction.support.TransactionTemplate(transactionManager);
    var req =
        new com.hotelreservation.dto.request.ReservationRequest(
            c, r, start, start.plusDays(1), null);
    org.mockito.Mockito.clearInvocations(eventListener);
    tx.executeWithoutResult(
        s -> {
          reservationService.create(req);
          org.mockito.Mockito.verify(eventListener, org.mockito.Mockito.never())
              .created(org.mockito.ArgumentMatchers.any());
        });
    org.mockito.Mockito.verify(eventListener).created(org.mockito.ArgumentMatchers.any());
    org.mockito.Mockito.clearInvocations(eventListener);
    assertThatThrownBy(
            () ->
                tx.executeWithoutResult(
                    s -> {
                      reservationService.create(
                          new com.hotelreservation.dto.request.ReservationRequest(
                              c, r, start.plusDays(2), start.plusDays(3), null));
                      throw new IllegalStateException("Test rollback");
                    }))
        .isInstanceOf(IllegalStateException.class);
    org.mockito.Mockito.verify(eventListener, org.mockito.Mockito.never())
        .created(org.mockito.ArgumentMatchers.any());
    assertThat(jdbc.queryForObject("SELECT count(*) FROM reservations", Long.class)).isEqualTo(1);
  }

  @Test
  void embeddedServerServesRealHttpRequests() throws Exception {
    try (var http = java.net.http.HttpClient.newHttpClient()) {
      var response =
          http.send(
              java.net.http.HttpRequest.newBuilder(
                      java.net.URI.create("http://localhost:" + port + "/api/auth/me"))
                  .header("Authorization", "Bearer " + reception)
                  .GET()
                  .build(),
              java.net.http.HttpResponse.BodyHandlers.ofString());
      assertThat(response.statusCode()).isEqualTo(200);
      assertThat(json.readTree(response.body()).get("role").asText()).isEqualTo("RECEPTIONNISTE");
    }
  }
}
