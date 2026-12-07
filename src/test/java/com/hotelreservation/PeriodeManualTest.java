package com.hotelreservation;

import com.hotelreservation.validation.Periode;
import org.junit.jupiter.api.Test;
import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.assertEquals;

class PeriodeManualTest {

    @Test
    void testCalculNombreNuits() {

        // Arrange : préparer les données
        LocalDate arrivee = LocalDate.of(2026, 12, 1);
        LocalDate depart = LocalDate.of(2026, 12, 4);

        // Act : exécuter la fonctionnalité
        long resultat = Periode.nuits(arrivee, depart);

        // Assert : vérifier le résultat
        assertEquals(3, resultat);
    }
}