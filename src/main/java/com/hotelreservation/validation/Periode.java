package com.hotelreservation.validation;

import com.hotelreservation.exception.BusinessException;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;

public final class Periode {
  private Periode() {}

  public static long nuits(LocalDate debut, LocalDate fin) {
    if (debut == null || fin == null || !fin.isAfter(debut))
      throw BusinessException.invalid(
          "La date de départ doit être strictement postérieure à la date d'arrivée.");
    long nuits = ChronoUnit.DAYS.between(debut, fin);
    if (nuits > 3660) throw BusinessException.invalid("La période ne peut dépasser 3660 nuits.");
    return nuits;
  }
}
