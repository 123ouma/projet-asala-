package com.hotelreservation.service;

import com.hotelreservation.dto.request.ChambreRequest;
import com.hotelreservation.dto.response.*;
import com.hotelreservation.entity.*;
import com.hotelreservation.enums.*;
import com.hotelreservation.exception.BusinessException;
import com.hotelreservation.mapper.HotelMapper;
import com.hotelreservation.repository.*;
import com.hotelreservation.validation.Periode;
import java.time.*;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ChambreService {
  private final ChambreRepository chambres;
  private final ReservationRepository reservations;
  private final MaintenanceRepository maintenances;
  private final HotelMapper mapper;
  private final Clock clock;

  public Chambre lock(Long id) {
    return chambres.lockById(id).orElseThrow(() -> BusinessException.missing("Chambre"));
  }

  public Chambre require(Long id) {
    return chambres.findById(id).orElseThrow(() -> BusinessException.missing("Chambre"));
  }

  public ChambreResponse response(Chambre c) {
    LocalDate today = LocalDate.now(clock);
    EtatChambre etat =
        maintenances.overlaps(c.getId(), today, today.plusDays(1))
            ? EtatChambre.MAINTENANCE
            : reservations.overlaps(c.getId(), today, today.plusDays(1), null)
                ? EtatChambre.OCCUPEE
                : EtatChambre.DISPONIBLE;
    return mapper.chambre(c, etat);
  }

  public ChambreResponse get(Long id) {
    return response(require(id));
  }

  public PageResponse<ChambreResponse> list(
      String numero, TypeChambre type, EtatChambre etat, Pageable p) {
    LocalDate today = LocalDate.now(clock);
    Specification<Chambre> spec =
        (r, q, b) -> {
          var predicates = new java.util.ArrayList<jakarta.persistence.criteria.Predicate>();
          if (numero != null) predicates.add(b.equal(r.get("numero"), numero.trim()));
          if (type != null) predicates.add(b.equal(r.get("type"), type));
          if (etat != null) {
            var sub = q.subquery(Long.class);
            var rr = sub.from(Reservation.class);
            sub.select(rr.get("id"))
                .where(
                    b.equal(rr.get("chambre"), r),
                    b.equal(rr.get("statut"), StatutReservation.CONFIRMEE),
                    b.lessThanOrEqualTo(rr.get("dateArrivee"), today),
                    b.greaterThan(rr.get("dateDepart"), today));
            if (etat == EtatChambre.MAINTENANCE)
              predicates.add(b.equal(r.get("etat"), EtatChambre.MAINTENANCE));
            else {
              predicates.add(b.notEqual(r.get("etat"), EtatChambre.MAINTENANCE));
              predicates.add(etat == EtatChambre.OCCUPEE ? b.exists(sub) : b.not(b.exists(sub)));
            }
          }
          return b.and(predicates.toArray(jakarta.persistence.criteria.Predicate[]::new));
        };
    return PageResponse.of(chambres.findAll(spec, p).map(this::response));
  }

  public PageResponse<ChambreResponse> available(LocalDate debut, LocalDate fin, Pageable p) {
    Periode.nuits(debut, fin);
    Specification<Chambre> spec =
        (r, q, b) -> {
          var rs = q.subquery(Long.class);
          var rr = rs.from(Reservation.class);
          rs.select(rr.get("id"))
              .where(
                  b.equal(rr.get("chambre"), r),
                  b.equal(rr.get("statut"), StatutReservation.CONFIRMEE),
                  b.lessThan(rr.get("dateArrivee"), fin),
                  b.greaterThan(rr.get("dateDepart"), debut));
          var ms = q.subquery(Long.class);
          var m = ms.from(Maintenance.class);
          ms.select(m.get("id"))
              .where(
                  b.equal(m.get("chambre"), r),
                  b.lessThan(m.get("debut"), fin),
                  b.or(b.isNull(m.get("fin")), b.greaterThan(m.get("fin"), debut)));
          return b.and(
              b.lessThanOrEqualTo(r.get("dateMiseEnService"), debut),
              b.not(b.exists(rs)),
              b.not(b.exists(ms)));
        };
    return PageResponse.of(
        chambres.findAll(spec, p).map(c -> mapper.chambre(c, EtatChambre.DISPONIBLE)));
  }

  @Transactional
  public ChambreResponse create(ChambreRequest d) {
    validateEtat(d);
    if (chambres.existsByNumero(d.numero().trim()))
      throw BusinessException.conflict("Ce numéro de chambre existe déjà.");
    Chambre c = new Chambre();
    c.setDateMiseEnService(LocalDate.now(clock));
    apply(c, d);
    chambres.saveAndFlush(c);
    if (d.etat() == EtatChambre.MAINTENANCE) openMaintenance(c);
    return response(c);
  }

  @Transactional
  public ChambreResponse update(Long id, ChambreRequest d) {
    validateEtat(d);
    Chambre c = lock(id);
    if (chambres.existsByNumeroAndIdNot(d.numero().trim(), id))
      throw BusinessException.conflict("Ce numéro de chambre existe déjà.");
    boolean wasMaintenance = c.getEtat() == EtatChambre.MAINTENANCE;
    if (!wasMaintenance && d.etat() == EtatChambre.MAINTENANCE) {
      if (reservations.hasCurrentOrFuture(id, LocalDate.now(clock)))
        throw BusinessException.conflict(
            "Une réservation confirmée actuelle ou future empêche la maintenance.");
      openMaintenance(c);
    }
    if (wasMaintenance && d.etat() != EtatChambre.MAINTENANCE)
      maintenances.findByChambreIdAndFinIsNull(id).ifPresent(m -> m.setFin(LocalDate.now(clock)));
    apply(c, d);
    chambres.flush();
    return response(c);
  }

  @Transactional
  public void delete(Long id) {
    Chambre c = lock(id);
    if (reservations.existsByChambreId(id) || maintenances.existsByChambreId(id))
      throw BusinessException.conflict(
          "Cette chambre possède un historique de réservations ou maintenance.");
    chambres.delete(c);
    chambres.flush();
  }

  private void openMaintenance(Chambre c) {
    Maintenance m = new Maintenance();
    m.setChambre(c);
    m.setDebut(LocalDate.now(clock));
    maintenances.saveAndFlush(m);
  }

  private void validateEtat(ChambreRequest d) {
    if (d.etat() == EtatChambre.OCCUPEE)
      throw BusinessException.invalid("L'état OCCUPEE est calculé à partir des réservations.");
  }

  private void apply(Chambre c, ChambreRequest d) {
    c.setNumero(d.numero().trim());
    c.setType(d.type());
    c.setPrix(d.prix());
    c.setEtat(d.etat());
  }
}
