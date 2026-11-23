package com.hotelreservation.controller;

import com.hotelreservation.dto.request.ClientRequest;
import com.hotelreservation.dto.response.*;
import com.hotelreservation.service.ClientService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/clients")
@RequiredArgsConstructor
@PreAuthorize("hasRole('RECEPTIONNISTE')")
@Tag(name = "Clients")
public class ClientController {
  private final ClientService service;

  @GetMapping
  @Operation(summary = "Lister les clients avec pagination et recherche facultative")
  public PageResponse<ClientResponse> list(
      @RequestParam(required = false) String keyword, @ParameterObject Pageable pageable) {
    return service.list(keyword, pageable);
  }

  @GetMapping("/recherche")
  @Operation(summary = "Rechercher par nom, prénom, téléphone ou email")
  public PageResponse<ClientResponse> search(
      @RequestParam String keyword, @ParameterObject Pageable pageable) {
    return service.list(keyword, pageable);
  }

  @GetMapping("/{id}")
  @Operation(summary = "Consulter un client")
  public ClientResponse get(@PathVariable Long id) {
    return service.get(id);
  }

  @PostMapping
  @ResponseStatus(org.springframework.http.HttpStatus.CREATED)
  @Operation(summary = "Créer un client, email unique")
  public ClientResponse create(@Valid @RequestBody ClientRequest d) {
    return service.create(d);
  }

  @PutMapping("/{id}")
  @Operation(summary = "Modifier un client")
  public ClientResponse update(@PathVariable Long id, @Valid @RequestBody ClientRequest d) {
    return service.update(id, d);
  }

  @DeleteMapping("/{id}")
  @ResponseStatus(org.springframework.http.HttpStatus.NO_CONTENT)
  @Operation(summary = "Supprimer un client sans historique")
  public void delete(@PathVariable Long id) {
    service.delete(id);
  }
}
