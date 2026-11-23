package com.hotelreservation.dto.response;

import com.hotelreservation.enums.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;

public record OccupationResponse(
    LocalDate dateDebut,
    LocalDate dateFin,
    long chambresNuitsOccupees,
    long chambresNuitsReservables,
    BigDecimal tauxOccupation,
    List<Jour> evolution,
    Map<TypeChambre, ParType> occupationParType,
    Map<StatutReservation, Long> reservationsParStatut,
    List<Volume> reservationsParPeriode) {
  public record Jour(
      LocalDate date,
      long chambresOccupees,
      long chambresDisponibles,
      long chambresMaintenance,
      long chambresReservables,
      BigDecimal tauxOccupation) {}

  public record ParType(
      long chambresNuitsOccupees, long chambresNuitsReservables, BigDecimal tauxOccupation) {}

  public record Volume(LocalDate date, long reservations) {}
}
