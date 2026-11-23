package com.hotelreservation.service;

import com.hotelreservation.dto.response.*;
import com.hotelreservation.entity.*;
import com.hotelreservation.enums.*;
import com.hotelreservation.repository.*;
import com.hotelreservation.validation.Periode;
import java.math.*;
import java.time.*;
import java.util.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.*;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
public class StatisticsService {
  private final ChambreRepository chambres;
  private final ClientRepository clients;
  private final ReservationRepository reservations;
  private final MaintenanceRepository maintenances;
  private final Clock clock;

  public OccupationResponse occupation(LocalDate debut, LocalDate fin) {
    Periode.nuits(debut, fin);
    return calculate(
        debut,
        fin,
        chambres.findAll(),
        reservations.inPeriod(debut, fin),
        maintenances.inPeriod(debut, fin));
  }

  public KpiResponse kpis(LocalDate date) {
    if (date == null) date = LocalDate.now(clock);
    var day = occupation(date, date.plusDays(1)).evolution().getFirst();
    Map<StatutReservation, Long> counts = new EnumMap<>(StatutReservation.class);
    for (var s : StatutReservation.values())
      counts.put(s, reservations.count((r, q, b) -> b.equal(r.get("statut"), s)));
    return new KpiResponse(
        date,
        chambres.count(),
        day.chambresDisponibles(),
        day.chambresOccupees(),
        day.chambresMaintenance(),
        clients.count(),
        reservations.count(),
        counts.get(StatutReservation.CONFIRMEE),
        counts.get(StatutReservation.ANNULEE),
        counts.get(StatutReservation.REFUSEE),
        day.tauxOccupation());
  }

  public static BigDecimal rate(long occupied, long capacity) {
    return capacity == 0
        ? BigDecimal.ZERO.setScale(2)
        : BigDecimal.valueOf(occupied)
            .multiply(BigDecimal.valueOf(100))
            .divide(BigDecimal.valueOf(capacity), 2, RoundingMode.HALF_UP);
  }

  public OccupationResponse calculate(
      LocalDate debut,
      LocalDate fin,
      List<Chambre> rooms,
      List<Reservation> stays,
      List<Maintenance> maintenance) {
    Periode.nuits(debut, fin);
    long occupied = 0, capacity = 0;
    Map<TypeChambre, long[]> totals = new EnumMap<>(TypeChambre.class);
    for (var t : TypeChambre.values()) totals.put(t, new long[2]);
    Map<StatutReservation, Long> statuses = new EnumMap<>(StatutReservation.class);
    for (var s : StatutReservation.values()) statuses.put(s, 0L);
    stays.stream()
        .filter(r -> r.getDateArrivee().isBefore(fin) && r.getDateDepart().isAfter(debut))
        .forEach(r -> statuses.merge(r.getStatut(), 1L, Long::sum));
    List<OccupationResponse.Jour> days = new ArrayList<>();
    List<OccupationResponse.Volume> volumes = new ArrayList<>();
    for (LocalDate day = debut; day.isBefore(fin); day = day.plusDays(1)) {
      LocalDate d = day;
      long occ = 0, cap = 0, maint = 0;
      Set<Long> occupiedRooms = new HashSet<>();
      for (var r : stays)
        if (r.getStatut() == StatutReservation.CONFIRMEE
            && !d.isBefore(r.getDateArrivee())
            && d.isBefore(r.getDateDepart())) occupiedRooms.add(r.getChambre().getId());
      Set<Long> maintained = new HashSet<>();
      for (var m : maintenance)
        if (!d.isBefore(m.getDebut()) && (m.getFin() == null || d.isBefore(m.getFin())))
          maintained.add(m.getChambre().getId());
      for (var room : rooms) {
        if (d.isBefore(room.getDateMiseEnService())) continue;
        if (maintained.contains(room.getId())) {
          maint++;
          continue;
        }
        cap++;
        totals.get(room.getType())[1]++;
        if (occupiedRooms.contains(room.getId())) {
          occ++;
          totals.get(room.getType())[0]++;
        }
      }
      occupied += occ;
      capacity += cap;
      days.add(new OccupationResponse.Jour(day, occ, cap - occ, maint, cap, rate(occ, cap)));
      volumes.add(
          new OccupationResponse.Volume(
              day, stays.stream().filter(r -> r.getDateArrivee().equals(d)).count()));
    }
    Map<TypeChambre, OccupationResponse.ParType> types = new EnumMap<>(TypeChambre.class);
    totals.forEach(
        (t, v) -> types.put(t, new OccupationResponse.ParType(v[0], v[1], rate(v[0], v[1]))));
    return new OccupationResponse(
        debut, fin, occupied, capacity, rate(occupied, capacity), days, types, statuses, volumes);
  }
}
