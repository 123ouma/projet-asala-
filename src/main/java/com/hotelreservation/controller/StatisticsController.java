package com.hotelreservation.controller;

import com.hotelreservation.dto.response.*;
import com.hotelreservation.service.StatisticsService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.time.*;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/statistiques")
@RequiredArgsConstructor
@PreAuthorize("hasRole('DIRECTION')")
@Tag(name = "Statistiques")
public class StatisticsController {
  private final StatisticsService service;
  private final Clock clock;

  @GetMapping({"/occupation", "/graphiques"})
  @Operation(summary = "Occupation et séries graphiques ; fin exclusive, aujourd'hui par défaut")
  public OccupationResponse occupation(
      @RequestParam(required = false) LocalDate dateDebut,
      @RequestParam(required = false) LocalDate dateFin) {
    LocalDate start = dateDebut == null ? LocalDate.now(clock) : dateDebut;
    return service.occupation(start, dateFin == null ? start.plusDays(1) : dateFin);
  }

  @GetMapping("/kpi")
  @Operation(summary = "Indicateurs globaux et occupation à une date")
  public KpiResponse kpis(@RequestParam(required = false) LocalDate date) {
    return service.kpis(date);
  }
}
