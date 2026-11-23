package com.hotelreservation.dto.request;

import com.hotelreservation.enums.StatutReservation;
import jakarta.validation.constraints.*;
import java.time.LocalDate;

public record ReservationRequest(
    @NotNull @Positive Long clientId,
    @NotNull @Positive Long chambreId,
    @NotNull LocalDate dateArrivee,
    @NotNull LocalDate dateDepart,
    StatutReservation statut) {}
