package com.hotelreservation.controller;

import com.hotelreservation.dto.request.ReservationRequest;
import com.hotelreservation.dto.response.*;
import com.hotelreservation.enums.StatutReservation;
import com.hotelreservation.service.ReservationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.time.LocalDate;
import lombok.RequiredArgsConstructor;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/reservations")
@RequiredArgsConstructor
@PreAuthorize("hasRole('RECEPTIONNISTE')")
@Tag(name = "Réservations")
public class ReservationController {
  private final ReservationService service;

  @GetMapping
  @Operation(summary = "Lister et rechercher par client, chambre, statut, période ou mot-clé")
  public PageResponse<ReservationResponse> list(
      @RequestParam(required = false) Long clientId,
      @RequestParam(required = false) Long chambreId,
      @RequestParam(required = false) StatutReservation statut,
      @RequestParam(required = false) LocalDate dateDebut,
      @RequestParam(required = false) LocalDate dateFin,
      @RequestParam(required = false) String keyword,
      @ParameterObject Pageable pageable) {
    return service.list(clientId, chambreId, statut, dateDebut, dateFin, keyword, pageable);
  }

  @GetMapping("/{id}")
  @Operation(summary = "Consulter une réservation")
  public ReservationResponse get(@PathVariable Long id) {
    return service.get(id);
  }

  @PostMapping
  @ResponseStatus(org.springframework.http.HttpStatus.CREATED)
  @Operation(summary = "Créer une réservation avec contrôle transactionnel des disponibilités")
  public ReservationResponse create(@Valid @RequestBody ReservationRequest d) {
    return service.create(d);
  }

  @PutMapping("/{id}")
  @Operation(summary = "Modifier une réservation et recontrôler les disponibilités")
  public ReservationResponse update(
      @PathVariable Long id, @Valid @RequestBody ReservationRequest d) {
    return service.update(id, d);
  }

  @PatchMapping("/{id}/annulation")
  @Operation(summary = "Annuler une réservation, conserver son historique")
  public ReservationResponse cancel(@PathVariable Long id) {
    return service.cancel(id);
  }
}
