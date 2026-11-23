package com.hotelreservation.event;

import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
@Slf4j
public class ReservationEventListener {
  @TransactionalEventListener
  public void created(ReservationCreatedEvent e) {
    log.info("Réservation {} créée après commit", e.reservationId());
  }

  @TransactionalEventListener
  public void updated(ReservationUpdatedEvent e) {
    log.info("Réservation {} modifiée après commit", e.reservationId());
  }

  @TransactionalEventListener
  public void cancelled(ReservationCancelledEvent e) {
    log.info("Réservation {} annulée après commit", e.reservationId());
  }
}
