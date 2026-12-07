
package com.hotelreservation;

import com.hotelreservation.validation.Periode;
import com.hotelreservation.exception.BusinessException;
import org.junit.jupiter.api.Test;
import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.*;

class PeriodeManualTestV2 {
  // TEST 1 : Vérifier un séjour normal de 3 nuits
    @Test
    void testCalculTroisNuits() {
        LocalDate arrivee = LocalDate.of(2026, 12, 1);
        LocalDate depart = LocalDate.of(2026, 12, 4);

        assertEquals(3, Periode.nuits(arrivee, depart));
    }
  // TEST 2 : Vérifier la durée minimale valide
    @Test
    void testCalculUneNuit() {
        LocalDate arrivee = LocalDate.of(2026, 12, 1);
        LocalDate depart = LocalDate.of(2026, 12, 2);

        assertEquals(1, Periode.nuits(arrivee, depart));
    }
 // TEST 3 : Vérifier le cas des dates identiques
    @Test
    void testDatesIdentiques() {
        LocalDate date = LocalDate.of(2026, 12, 1);

        assertThrows(BusinessException.class,
                () -> Periode.nuits(date, date));
    }
 // TEST 4 : Vérifier le cas des dates inversées
    @Test
    void testDateDepartAvantArrivee() {
        LocalDate arrivee = LocalDate.of(2026, 12, 4);
        LocalDate depart = LocalDate.of(2026, 12, 1);

        assertThrows(BusinessException.class,
                () -> Periode.nuits(arrivee, depart));
    }
   // TEST 5 : Vérifier l'absence de la date d'arrivée
    @Test
    void testDateArriveeNull() {
        LocalDate depart = LocalDate.of(2026, 12, 4);

        assertThrows(BusinessException.class,
                () -> Periode.nuits(null, depart));
    }

    @Test
    void testPeriodeSuperieureA3660Nuits() {
        LocalDate arrivee = LocalDate.of(2020, 1, 1);
        LocalDate depart = arrivee.plusDays(3661);

        assertThrows(BusinessException.class,
                () -> Periode.nuits(arrivee, depart));
    }
}
