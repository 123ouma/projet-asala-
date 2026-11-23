package com.hotelreservation.entity;

import com.hotelreservation.enums.StatutReservation;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import lombok.*;

@Entity
@Table(name = "reservations")
@Getter
@Setter
@NoArgsConstructor
public class Reservation extends BaseEntity {
  @Column(nullable = false)
  private LocalDate dateArrivee;

  @Column(nullable = false)
  private LocalDate dateDepart;

  @Enumerated(EnumType.STRING)
  @Column(nullable = false, length = 20)
  private StatutReservation statut;

  @ManyToOne(fetch = FetchType.LAZY, optional = false)
  @JoinColumn(name = "client_id", nullable = false)
  private Client client;

  @ManyToOne(fetch = FetchType.LAZY, optional = false)
  @JoinColumn(name = "chambre_id", nullable = false)
  private Chambre chambre;

  @Column(nullable = false, precision = 12, scale = 2)
  private BigDecimal prixNuit;

  @Column(nullable = false, precision = 16, scale = 2)
  private BigDecimal montant;
}
