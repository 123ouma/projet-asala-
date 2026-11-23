package com.hotelreservation.service;

import com.hotelreservation.dto.request.ClientRequest;
import com.hotelreservation.dto.response.*;
import com.hotelreservation.entity.Client;
import com.hotelreservation.exception.BusinessException;
import com.hotelreservation.mapper.HotelMapper;
import com.hotelreservation.repository.*;
import java.util.Locale;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ClientService {
  private final ClientRepository clients;
  private final ReservationRepository reservations;
  private final HotelMapper mapper;

  public PageResponse<ClientResponse> list(String keyword, Pageable page) {
    String k =
        "%"
            + (keyword == null
                ? ""
                : keyword
                    .trim()
                    .toLowerCase(Locale.ROOT)
                    .replace("\\", "\\\\")
                    .replace("%", "\\%")
                    .replace("_", "\\_"))
            + "%";
    return PageResponse.of(
        clients
            .findAll(
                (root, q, b) ->
                    b.or(
                        b.like(b.lower(root.get("nom")), k, '\\'),
                            b.like(b.lower(root.get("prenom")), k, '\\'),
                        b.like(b.lower(root.get("email")), k, '\\'),
                            b.like(root.get("telephone"), k, '\\')),
                page)
            .map(mapper::client));
  }

  public Client require(Long id) {
    return clients.findById(id).orElseThrow(() -> BusinessException.missing("Client"));
  }

  public ClientResponse get(Long id) {
    return mapper.client(require(id));
  }

  @Transactional
  public ClientResponse create(ClientRequest d) {
    String email = normalize(d.email());
    if (clients.existsByEmail(email))
      throw BusinessException.conflict("Cet email est déjà utilisé.");
    Client c = new Client();
    apply(c, d);
    return mapper.client(clients.saveAndFlush(c));
  }

  @Transactional
  public ClientResponse update(Long id, ClientRequest d) {
    Client c = require(id);
    if (clients.existsByEmailAndIdNot(normalize(d.email()), id))
      throw BusinessException.conflict("Cet email est déjà utilisé.");
    apply(c, d);
    return mapper.client(clients.saveAndFlush(c));
  }

  @Transactional
  public void delete(Long id) {
    Client c = require(id);
    if (reservations.existsByClientId(id))
      throw BusinessException.conflict("Ce client possède un historique de réservations.");
    clients.delete(c);
    clients.flush();
  }

  private void apply(Client c, ClientRequest d) {
    c.setNom(d.nom().trim());
    c.setPrenom(d.prenom().trim());
    c.setTelephone(d.telephone().trim());
    c.setEmail(normalize(d.email()));
  }

  public static String normalize(String email) {
    return email.trim().toLowerCase(Locale.ROOT);
  }
}
