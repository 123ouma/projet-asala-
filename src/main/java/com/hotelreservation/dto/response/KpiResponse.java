package com.hotelreservation.dto.response;

import java.math.BigDecimal;
import java.time.LocalDate;

public record KpiResponse(
    LocalDate date,
    long totalChambres,
    long chambresDisponibles,
    long chambresOccupees,
    long chambresMaintenance,
    long totalClients,
    long totalReservations,
    long reservationsConfirmees,
    long reservationsAnnulees,
    long reservationsRefusees,
    BigDecimal tauxOccupation) {}
