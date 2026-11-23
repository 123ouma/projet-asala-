package com.hotelreservation.entity;

import com.hotelreservation.enums.*;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;
import lombok.*;

@Entity
@Table(name = "chambres")
@Getter
@Setter
@NoArgsConstructor
public class Chambre extends BaseEntity {
  @Column(nullable = false, unique = true, length = 30)
  private String numero;

  @Enumerated(EnumType.STRING)
  @Column(nullable = false, length = 20)
  private TypeChambre type;

  @Column(nullable = false, precision = 12, scale = 2)
  private BigDecimal prix;

  @Enumerated(EnumType.STRING)
  @Column(nullable = false, length = 20)
  private EtatChambre etat;

  @Column(nullable = false)
  private LocalDate dateMiseEnService;

  @OneToMany(mappedBy = "chambre")
  @Setter(AccessLevel.NONE)
  private List<Reservation> reservations = new ArrayList<>();
}
