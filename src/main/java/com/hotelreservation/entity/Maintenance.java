package com.hotelreservation.entity;

import jakarta.persistence.*;
import java.time.LocalDate;
import lombok.*;

@Entity
@Table(name = "maintenances")
@Getter
@Setter
@NoArgsConstructor
public class Maintenance extends BaseEntity {
  @ManyToOne(fetch = FetchType.LAZY, optional = false)
  @JoinColumn(name = "chambre_id", nullable = false)
  private Chambre chambre;

  @Column(nullable = false)
  private LocalDate debut;

  private LocalDate fin;
}
