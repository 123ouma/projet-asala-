package com.hotelreservation.repository;

import com.hotelreservation.entity.Client;
import org.springframework.data.jpa.repository.*;

public interface ClientRepository
    extends JpaRepository<Client, Long>, JpaSpecificationExecutor<Client> {
  boolean existsByEmail(String email);

  boolean existsByEmailAndIdNot(String email, Long id);
}
