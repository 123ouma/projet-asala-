package com.hotelreservation.dto.response;

import com.hotelreservation.enums.StatutReservation;
import java.math.BigDecimal;
import java.time.LocalDate;

public record ReservationResponse(
    Long idReservation,
    LocalDate dateArrivee,
    LocalDate dateDepart,
    StatutReservation statut,
    ClientResponse client,
    ChambreResponse chambre,
    long nombreNuits,
    BigDecimal prixNuit,
    BigDecimal montant) {}
