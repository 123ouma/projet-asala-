package com.hotelreservation.repository;

import com.hotelreservation.entity.TokenRevoque;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TokenRepository extends JpaRepository<TokenRevoque, String> {}
