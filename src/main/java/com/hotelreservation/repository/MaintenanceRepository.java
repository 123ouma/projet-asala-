package com.hotelreservation.repository;

import com.hotelreservation.entity.Maintenance;
import java.time.LocalDate;
import java.util.*;
import org.springframework.data.jpa.repository.*;

public interface MaintenanceRepository extends JpaRepository<Maintenance, Long> {
  boolean existsByChambreId(Long id);

  Optional<Maintenance> findByChambreIdAndFinIsNull(Long id);

  @Query(
      "select count(m)>0 from Maintenance m where m.chambre.id=:id and m.debut<:fin and (m.fin is"
          + " null or m.fin>:debut)")
  boolean overlaps(Long id, LocalDate debut, LocalDate fin);

  @Query(
      "select m from Maintenance m join fetch m.chambre where m.debut<:fin and (m.fin is null or"
          + " m.fin>:debut)")
  List<Maintenance> inPeriod(LocalDate debut, LocalDate fin);
}
