package com.hotelreservation.repository;

import com.hotelreservation.entity.Chambre;
import jakarta.persistence.LockModeType;
import java.util.*;
import org.springframework.data.jpa.repository.*;

public interface ChambreRepository
    extends JpaRepository<Chambre, Long>, JpaSpecificationExecutor<Chambre> {
  boolean existsByNumero(String numero);

  boolean existsByNumeroAndIdNot(String numero, Long id);

  @Lock(LockModeType.PESSIMISTIC_WRITE)
  @Query("select c from Chambre c where c.id=:id")
  Optional<Chambre> lockById(Long id);
}
