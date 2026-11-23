package com.hotelreservation.service;

import com.hotelreservation.dto.request.ReservationRequest;
import com.hotelreservation.dto.response.*;
import com.hotelreservation.entity.*;
import com.hotelreservation.enums.*;
import com.hotelreservation.event.*;
import com.hotelreservation.exception.BusinessException;
import com.hotelreservation.mapper.HotelMapper;
import com.hotelreservation.repository.*;
import com.hotelreservation.validation.Periode;
import java.math.BigDecimal;
import java.time.LocalDate;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ReservationService {
  private final ReservationRepository reservations;
  private final ChambreService chambres;
  private final ClientService clients;
  private final MaintenanceRepository maintenances;
  private final HotelMapper mapper;
  private final ApplicationEventPublisher events;

  public PageResponse<ReservationResponse> list(
      Long clientId,
      Long chambreId,
      StatutReservation statut,
      LocalDate debut,
      LocalDate fin,
      String keyword,
      Pageable p) {
    if (debut != null || fin != null) Periode.nuits(debut, fin);
    Specification<Reservation> spec =
        (r, q, b) -> {
          var ps = new java.util.ArrayList<jakarta.persistence.criteria.Predicate>();
          if (clientId != null) ps.add(b.equal(r.get("client").get("id"), clientId));
          if (chambreId != null) ps.add(b.equal(r.get("chambre").get("id"), chambreId));
          if (statut != null) ps.add(b.equal(r.get("statut"), statut));
          if (debut != null) {
            ps.add(b.lessThan(r.get("dateArrivee"), fin));
            ps.add(b.greaterThan(r.get("dateDepart"), debut));
          }
          if (keyword != null && !keyword.isBlank()) {
            String k =
                "%"
                    + keyword
                        .trim()
                        .toLowerCase(java.util.Locale.ROOT)
                        .replace("\\", "\\\\")
                        .replace("%", "\\%")
                        .replace("_", "\\_")
                    + "%";
            jakarta.persistence.criteria.Predicate byId = b.disjunction();
            try {
              byId = b.equal(r.get("id"), Long.parseLong(keyword.trim()));
            } catch (NumberFormatException ignored) {
              /* Text search has no numeric ID predicate. */
            }
            ps.add(
                b.or(
                    b.like(b.lower(r.get("client").get("nom")), k, '\\'),
                    b.like(b.lower(r.get("client").get("prenom")), k, '\\'),
                    b.like(b.lower(r.get("chambre").get("numero")), k, '\\'),
                    byId));
          }
          return b.and(ps.toArray(jakarta.persistence.criteria.Predicate[]::new));
        };
    return PageResponse.of(reservations.findAll(spec, p).map(this::response));
  }

  public ReservationResponse get(Long id) {
    return response(
        reservations.findById(id).orElseThrow(() -> BusinessException.missing("Réservation")));
  }

  private ReservationResponse response(Reservation r) {
    return mapper.reservation(r, chambres.response(r.getChambre()));
  }

  @Transactional
  public ReservationResponse create(ReservationRequest d) {
    Periode.nuits(d.dateArrivee(), d.dateDepart());
    if (d.statut() == StatutReservation.ANNULEE)
      throw BusinessException.invalid("Créez la réservation avant de l'annuler.");
    Chambre c = chambres.lock(d.chambreId());
    Client client = clients.require(d.clientId());
    Reservation r = new Reservation();
    r.setChambre(c);
    r.setClient(client);
    r.setPrixNuit(c.getPrix());
    apply(r, d, d.statut() == null ? StatutReservation.CONFIRMEE : d.statut());
    reservations.saveAndFlush(r);
    events.publishEvent(new ReservationCreatedEvent(r.getId()));
    return response(r);
  }

  @Transactional
  public ReservationResponse update(Long id, ReservationRequest d) {
    Periode.nuits(d.dateArrivee(), d.dateDepart());
    Reservation r =
        reservations.lockById(id).orElseThrow(() -> BusinessException.missing("Réservation"));
    if (r.getStatut() == StatutReservation.ANNULEE)
      throw BusinessException.conflict("Une réservation annulée ne peut plus être modifiée.");
    if (d.statut() == StatutReservation.ANNULEE)
      throw BusinessException.invalid("Utilisez la route d'annulation.");
    // All room locks are taken in ID order to prevent swaps from deadlocking.
    Long old = r.getChambre().getId(), next = d.chambreId();
    chambres.lock(Math.min(old, next));
    if (!old.equals(next)) chambres.lock(Math.max(old, next));
    Chambre c = chambres.require(next);
    if (!old.equals(next)) r.setPrixNuit(c.getPrix());
    r.setChambre(c);
    r.setClient(clients.require(d.clientId()));
    apply(r, d, d.statut() == null ? r.getStatut() : d.statut());
    reservations.flush();
    events.publishEvent(new ReservationUpdatedEvent(id));
    return response(r);
  }

  @Transactional
  public ReservationResponse cancel(Long id) {
    Reservation r =
        reservations.lockById(id).orElseThrow(() -> BusinessException.missing("Réservation"));
    chambres.lock(r.getChambre().getId());
    if (r.getStatut() != StatutReservation.ANNULEE) {
      r.setStatut(StatutReservation.ANNULEE);
      reservations.flush();
      events.publishEvent(new ReservationCancelledEvent(id));
    }
    return response(r);
  }

  private void apply(Reservation r, ReservationRequest d, StatutReservation statut) {
    if (d.dateArrivee().isBefore(r.getChambre().getDateMiseEnService()))
      throw BusinessException.invalid("La chambre n'était pas en service à cette date.");
    if (statut == StatutReservation.CONFIRMEE) {
      if (maintenances.overlaps(d.chambreId(), d.dateArrivee(), d.dateDepart()))
        throw BusinessException.conflict("Cette chambre est en maintenance pour cette période.");
      if (reservations.overlaps(d.chambreId(), d.dateArrivee(), d.dateDepart(), r.getId()))
        throw BusinessException.conflict("Cette chambre est déjà réservée pour cette période.");
    }
    r.setDateArrivee(d.dateArrivee());
    r.setDateDepart(d.dateDepart());
    r.setStatut(statut);
    r.setMontant(
        r.getPrixNuit()
            .multiply(BigDecimal.valueOf(Periode.nuits(d.dateArrivee(), d.dateDepart()))));
  }
}
