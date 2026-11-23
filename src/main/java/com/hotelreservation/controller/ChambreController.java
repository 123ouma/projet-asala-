package com.hotelreservation.controller;

import com.hotelreservation.dto.request.ChambreRequest;
import com.hotelreservation.dto.response.*;
import com.hotelreservation.enums.*;
import com.hotelreservation.service.ChambreService;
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
@RequestMapping("/api/chambres")
@RequiredArgsConstructor
@PreAuthorize("hasRole('RECEPTIONNISTE')")
@Tag(name = "Chambres et disponibilités")
public class ChambreController {
  private final ChambreService service;

  @GetMapping
  @Operation(summary = "Lister / filtrer les chambres par numéro, type ou état calculé")
  public PageResponse<ChambreResponse> list(
      @RequestParam(required = false) String numero,
      @RequestParam(required = false) TypeChambre type,
      @RequestParam(required = false) EtatChambre etat,
      @ParameterObject Pageable pageable) {
    return service.list(numero, type, etat, pageable);
  }

  @GetMapping("/disponibles")
  @Operation(summary = "Chambres disponibles pour [dateArrivee, dateDepart)")
  public PageResponse<ChambreResponse> available(
      @RequestParam LocalDate dateArrivee,
      @RequestParam LocalDate dateDepart,
      @ParameterObject Pageable pageable) {
    return service.available(dateArrivee, dateDepart, pageable);
  }

  @GetMapping("/{id}")
  @Operation(summary = "Consulter une chambre")
  public ChambreResponse get(@PathVariable Long id) {
    return service.get(id);
  }

  @PostMapping
  @ResponseStatus(org.springframework.http.HttpStatus.CREATED)
  @Operation(summary = "Créer une chambre")
  public ChambreResponse create(@Valid @RequestBody ChambreRequest d) {
    return service.create(d);
  }

  @PutMapping("/{id}")
  @Operation(summary = "Modifier une chambre et son état de maintenance")
  public ChambreResponse update(@PathVariable Long id, @Valid @RequestBody ChambreRequest d) {
    return service.update(id, d);
  }

  @DeleteMapping("/{id}")
  @ResponseStatus(org.springframework.http.HttpStatus.NO_CONTENT)
  @Operation(summary = "Supprimer une chambre sans historique")
  public void delete(@PathVariable Long id) {
    service.delete(id);
  }
}
