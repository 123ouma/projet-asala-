package com.hotelreservation.repository;

import com.hotelreservation.entity.Reservation;
import jakarta.persistence.LockModeType;
import java.time.LocalDate;
import java.util.*;
import org.springframework.data.jpa.repository.*;

public interface ReservationRepository
    extends JpaRepository<Reservation, Long>, JpaSpecificationExecutor<Reservation> {
  boolean existsByClientId(Long id);

  boolean existsByChambreId(Long id);

  @Lock(LockModeType.PESSIMISTIC_WRITE)
  @Query("select r from Reservation r where r.id=:id")
  Optional<Reservation> lockById(Long id);

  @Query(
      "select count(r)>0 from Reservation r where r.chambre.id=:chambreId and"
          + " r.statut=com.hotelreservation.enums.StatutReservation.CONFIRMEE and"
          + " r.dateArrivee<:fin and r.dateDepart>:debut and (:excluded is null or"
          + " r.id<>:excluded)")
  boolean overlaps(Long chambreId, LocalDate debut, LocalDate fin, Long excluded);

  @Query(
      "select count(r)>0 from Reservation r where r.chambre.id=:id and"
          + " r.statut=com.hotelreservation.enums.StatutReservation.CONFIRMEE and"
          + " r.dateDepart>:jour")
  boolean hasCurrentOrFuture(Long id, LocalDate jour);

  @Query(
      "select r from Reservation r join fetch r.chambre join fetch r.client where"
          + " r.dateArrivee<:fin and r.dateDepart>:debut")
  List<Reservation> inPeriod(LocalDate debut, LocalDate fin);
}
