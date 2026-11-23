package com.hotelreservation;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.hotelreservation.dto.request.ClientRequest;
import com.hotelreservation.entity.*;
import com.hotelreservation.enums.*;
import com.hotelreservation.exception.BusinessException;
import com.hotelreservation.mapper.HotelMapper;
import com.hotelreservation.repository.*;
import com.hotelreservation.service.*;
import com.hotelreservation.validation.Periode;
import java.time.*;
import java.util.*;
import org.junit.jupiter.api.Test;

class BusinessRulesTest {
  @Test
  void periodRequiresStrictlyIncreasingDates() {
    LocalDate d = LocalDate.of(2026, 1, 1);
    assertThat(Periode.nuits(d, d.plusDays(3))).isEqualTo(3);
    assertThatThrownBy(() -> Periode.nuits(d, d)).isInstanceOf(BusinessException.class);
    assertThatThrownBy(() -> Periode.nuits(d.plusDays(1), d)).isInstanceOf(BusinessException.class);
  }

  @Test
  void duplicateClientIsRejectedBeforeWrite() {
    ClientRepository repo = mock(ClientRepository.class);
    when(repo.existsByEmail("a@example.com")).thenReturn(true);
    var service = new ClientService(repo, mock(ReservationRepository.class), new HotelMapper());
    assertThatThrownBy(
            () -> service.create(new ClientRequest("A", "B", "12345678", "A@example.com")))
        .isInstanceOf(BusinessException.class);
    verify(repo, never()).saveAndFlush(any());
  }

  @Test
  void zeroCapacityHasZeroRate() {
    assertThat(StatisticsService.rate(0, 0)).isEqualByComparingTo("0.00");
    assertThat(StatisticsService.rate(1, 3)).isEqualByComparingTo("33.33");
  }

  @Test
  void maintenanceHistoryAndPartialStaysCountActualRoomNights() {
    LocalDate d = LocalDate.of(2026, 1, 1);
    Chambre room = mock(Chambre.class);
    when(room.getId()).thenReturn(1L);
    when(room.getType()).thenReturn(TypeChambre.DOUBLE);
    when(room.getDateMiseEnService()).thenReturn(d);
    Reservation stay = new Reservation();
    stay.setChambre(room);
    stay.setStatut(StatutReservation.CONFIRMEE);
    stay.setDateArrivee(d);
    stay.setDateDepart(d.plusDays(1));
    Maintenance m = new Maintenance();
    m.setChambre(room);
    m.setDebut(d.plusDays(1));
    m.setFin(d.plusDays(2));
    var service = new StatisticsService(null, null, null, null, Clock.systemUTC());
    var result = service.calculate(d, d.plusDays(3), List.of(room), List.of(stay), List.of(m));
    assertThat(result.chambresNuitsOccupees()).isEqualTo(1);
    assertThat(result.chambresNuitsReservables()).isEqualTo(2);
    assertThat(result.tauxOccupation()).isEqualByComparingTo("50.00");
  }
}
