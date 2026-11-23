package com.hotelreservation;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.hotelreservation.dto.request.*;
import com.hotelreservation.entity.*;
import com.hotelreservation.enums.*;
import com.hotelreservation.repository.*;
import com.hotelreservation.service.*;
import java.math.BigDecimal;
import java.nio.file.*;
import java.time.*;
import java.util.*;
import org.springframework.boot.SpringApplication;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.data.domain.PageRequest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

/** Explicit local demonstration import. Not included in the production JAR. */
public final class DemoDataSeeder {
  private static final LocalDate ANCHOR = LocalDate.of(2026, 11, 16);
  private static final LocalDate OPENING = LocalDate.of(2026, 10, 1);

  private record Guest(String first, String last, String email) {}

  private record RoomSeed(String number, TypeChambre type, String price) {}

  private record Stay(int guest, int room, String arrival, String departure, boolean cancel) {}

  private static final List<Guest> GUESTS =
      List.of(
          new Guest("Amina", "Diallo", "demo.amina.diallo@palais-ambre.example"),
          new Guest("Karim", "Benali", "demo.karim.benali@palais-ambre.example"),
          new Guest("Claire", "Martin", "demo.claire.martin@palais-ambre.example"),
          new Guest("Koffi", "Mensah", "demo.koffi.mensah@palais-ambre.example"),
          new Guest("Sofia", "Laurent", "demo.sofia.laurent@palais-ambre.example"),
          new Guest("Issa", "Traore", "demo.issa.traore@palais-ambre.example"),
          new Guest("Lea", "Dubois", "demo.lea.dubois@palais-ambre.example"),
          new Guest("Mariam", "Kone", "demo.mariam.kone@palais-ambre.example"),
          new Guest("Paul", "Adjovi", "demo.paul.adjovi@palais-ambre.example"),
          new Guest("Nadia", "Amrani", "demo.nadia.amrani@palais-ambre.example"));
  private static final List<RoomSeed> ROOMS =
      List.of(
          new RoomSeed("PA-101", TypeChambre.SIMPLE, "65.00"),
          new RoomSeed("PA-102", TypeChambre.SIMPLE, "70.00"),
          new RoomSeed("PA-103", TypeChambre.SIMPLE, "75.00"),
          new RoomSeed("PA-104", TypeChambre.SIMPLE, "80.00"),
          new RoomSeed("PA-201", TypeChambre.DOUBLE, "110.00"),
          new RoomSeed("PA-202", TypeChambre.DOUBLE, "120.00"),
          new RoomSeed("PA-203", TypeChambre.DOUBLE, "130.00"),
          new RoomSeed("PA-204", TypeChambre.DOUBLE, "140.00"),
          new RoomSeed("PA-205", TypeChambre.DOUBLE, "150.00"),
          new RoomSeed("PA-301", TypeChambre.SUITE, "210.00"),
          new RoomSeed("PA-302", TypeChambre.SUITE, "240.00"),
          new RoomSeed("PA-303", TypeChambre.SUITE, "290.00"));
  private static final List<Stay> STAYS =
      List.of(
          new Stay(0, 0, "2026-10-03", "2026-10-06", false),
          new Stay(1, 4, "2026-10-05", "2026-10-09", false),
          new Stay(2, 9, "2026-10-08", "2026-10-12", false),
          new Stay(3, 1, "2026-10-13", "2026-10-16", false),
          new Stay(4, 5, "2026-10-17", "2026-10-21", true),
          new Stay(5, 10, "2026-10-21", "2026-10-25", false),
          new Stay(6, 2, "2026-10-25", "2026-10-28", false),
          new Stay(7, 6, "2026-10-28", "2026-11-02", false),
          new Stay(8, 3, "2026-11-02", "2026-11-05", false),
          new Stay(9, 7, "2026-11-06", "2026-11-09", false),
          new Stay(0, 4, "2026-11-10", "2026-11-12", true),
          new Stay(1, 0, "2026-11-14", "2026-11-18", false),
          new Stay(2, 5, "2026-11-15", "2026-11-20", false),
          new Stay(3, 9, "2026-11-16", "2026-11-19", false),
          new Stay(4, 1, "2026-11-19", "2026-11-22", false),
          new Stay(5, 6, "2026-11-21", "2026-11-25", false),
          new Stay(6, 10, "2026-11-24", "2026-11-28", false),
          new Stay(7, 8, "2026-11-26", "2026-11-29", true));

  public static void main(String[] args) throws Exception {
    System.setProperty("server.port", "0");
    System.setProperty("server.address", "127.0.0.1");
    System.setProperty("app.bootstrap.enabled", "false");
    try (ConfigurableApplicationContext context =
        SpringApplication.run(HotelReservationApplication.class, args)) {
      var jdbc = context.getBean(JdbcTemplate.class);
      var before = counts(jdbc);
      var transaction = new TransactionTemplate(context.getBean(PlatformTransactionManager.class));
      transaction.executeWithoutResult(status -> seed(context));
      var after = counts(jdbc);
      // A second complete import must not change any count.
      transaction.executeWithoutResult(status -> seed(context));
      if (!after.equals(counts(jdbc)))
        throw new IllegalStateException("Le second passage a créé des doublons.");
      var statistics = context.getBean(StatisticsService.class);
      var rooms = context.getBean(ChambreService.class);
      var bookings = context.getBean(ReservationService.class);
      LocalDate today = LocalDate.now(context.getBean(Clock.class));
      var result = new LinkedHashMap<String, Object>();
      result.put("datasetDate", ANCHOR);
      result.put("verifiedDate", today);
      result.put("before", before);
      result.put("after", after);
      result.put("secondRunUnchanged", true);
      result.put("today", statistics.kpis(today));
      result.put(
          "availableExample", rooms.list("PA-102", null, null, PageRequest.of(0, 1)).content());
      result.put(
          "currentStays",
          bookings
              .list(
                  null,
                  null,
                  StatutReservation.CONFIRMEE,
                  today,
                  today.plusDays(1),
                  null,
                  PageRequest.of(0, 100))
              .content());
      result.put(
          "octoberOccupation",
          statistics.occupation(OPENING, LocalDate.of(2026, 11, 1)).tauxOccupation());
      result.put(
          "novemberOccupation",
          statistics
              .occupation(LocalDate.of(2026, 11, 1), LocalDate.of(2026, 12, 1))
              .tauxOccupation());
      ObjectMapper mapper = context.getBean(ObjectMapper.class);
      Files.createDirectories(Path.of(".local"));
      mapper
          .writerWithDefaultPrettyPrinter()
          .writeValue(Path.of(".local/demo-seed-report.json").toFile(), result);
      System.out.println("DEMO_SEED_VERIFIED " + mapper.writeValueAsString(after));
    }
  }

  private static Map<String, Long> counts(JdbcTemplate jdbc) {
    var result = new LinkedHashMap<String, Long>();
    for (String table :
        List.of("clients", "chambres", "reservations", "maintenances", "utilisateurs"))
      result.put(table, jdbc.queryForObject("select count(*) from " + table, Long.class));
    return result;
  }

  private static void seed(ConfigurableApplicationContext context) {
    var jdbc = context.getBean(JdbcTemplate.class);
    jdbc.execute("select pg_advisory_xact_lock(7421801601)");
    Long roles =
        jdbc.queryForObject(
            "select count(distinct role) from utilisateurs where role in"
                + " ('DIRECTION','RECEPTIONNISTE')",
            Long.class);
    if (roles == null || roles != 2)
      throw new IllegalStateException(
          "Initialisez les comptes avec scripts/Initialize-Accounts.ps1.");
    var clients = context.getBean(ClientService.class);
    var clientRepo = context.getBean(ClientRepository.class);
    var rooms = context.getBean(ChambreService.class);
    var roomRepo = context.getBean(ChambreRepository.class);
    var bookings = context.getBean(ReservationService.class);
    var bookingRepo = context.getBean(ReservationRepository.class);
    List<Long> clientIds = new ArrayList<>();
    for (int i = 0; i < GUESTS.size(); i++) {
      Guest guest = GUESTS.get(i);
      var existing = clientRepo.findAll((r, q, b) -> b.equal(r.get("email"), guest.email()));
      if (existing.size() > 1) throw new IllegalStateException("Email de démonstration dupliqué.");
      clientIds.add(
          existing.isEmpty()
              ? clients
                  .create(
                      new ClientRequest(
                          guest.last(),
                          guest.first(),
                          "+229 01 96 10 00 " + String.format("%02d", i + 1),
                          guest.email()))
                  .idClient()
              : existing.getFirst().getId());
    }
    List<Long> roomIds = new ArrayList<>();
    for (RoomSeed room : ROOMS) {
      var existing = roomRepo.findAll((r, q, b) -> b.equal(r.get("numero"), room.number()));
      if (existing.isEmpty()) {
        var created =
            rooms.create(
                new ChambreRequest(
                    room.number(),
                    room.type(),
                    new BigDecimal(room.price()),
                    EtatChambre.DISPONIBLE));
        Chambre entity = roomRepo.findById(created.idChambre()).orElseThrow();
        // Historical import metadata, only for rooms just created by this batch.
        // Reservation availability, prices and cancellations still pass through services.
        entity.setDateMiseEnService(OPENING);
        roomRepo.flush();
        roomIds.add(entity.getId());
      } else {
        Chambre entity = existing.getFirst();
        if (entity.getType() != room.type() || entity.getDateMiseEnService().isAfter(OPENING))
          throw new IllegalStateException(
              "Collision avec une chambre existante : " + room.number());
        roomIds.add(entity.getId());
      }
    }
    for (Stay stay : STAYS) {
      Long clientId = clientIds.get(stay.guest()), roomId = roomIds.get(stay.room());
      LocalDate arrival = LocalDate.parse(stay.arrival()),
          departure = LocalDate.parse(stay.departure());
      var existing =
          bookingRepo.findAll(
              (r, q, b) ->
                  b.and(
                      b.equal(r.get("client").get("id"), clientId),
                          b.equal(r.get("chambre").get("id"), roomId),
                      b.equal(r.get("dateArrivee"), arrival),
                          b.equal(r.get("dateDepart"), departure)));
      if (existing.size() > 1) throw new IllegalStateException("Séjour de démonstration dupliqué.");
      if (existing.isEmpty()) {
        var created =
            bookings.create(
                new ReservationRequest(
                    clientId, roomId, arrival, departure, StatutReservation.CONFIRMEE));
        if (stay.cancel()) bookings.cancel(created.idReservation());
      }
    }
    Long maintenanceId = roomIds.getLast();
    Chambre maintenanceRoom = roomRepo.findById(maintenanceId).orElseThrow();
    if (maintenanceRoom.getEtat() != EtatChambre.MAINTENANCE) {
      // Do not put a previously existing room in maintenance on a later rerun if users changed it.
      Long priorPeriods =
          jdbc.queryForObject(
              "select count(*) from maintenances where chambre_id=?", Long.class, maintenanceId);
      if (priorPeriods != null && priorPeriods == 0)
        rooms.update(
            maintenanceId,
            new ChambreRequest(
                maintenanceRoom.getNumero(),
                maintenanceRoom.getType(),
                maintenanceRoom.getPrix(),
                EtatChambre.MAINTENANCE));
    }
  }
}
