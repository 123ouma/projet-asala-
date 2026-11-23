package com.hotelreservation.controller;

import com.hotelreservation.dto.response.RapportResponse;
import com.hotelreservation.service.RapportService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.time.*;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/rapports")
@RequiredArgsConstructor
@PreAuthorize("hasRole('DIRECTION')")
@Tag(name = "Rapports")
public class RapportController {
  private final RapportService service;
  private final Clock clock;

  @GetMapping("/occupation")
  @Operation(
      summary = "Rapport global, journalier et ventilation mensuelle ; mois courant par défaut")
  public RapportResponse occupation(
      @RequestParam(required = false) LocalDate dateDebut,
      @RequestParam(required = false) LocalDate dateFin) {
    LocalDate start = dateDebut == null ? LocalDate.now(clock).withDayOfMonth(1) : dateDebut;
    return service.occupation(
        start, dateFin == null ? start.withDayOfMonth(1).plusMonths(1) : dateFin);
  }
}
