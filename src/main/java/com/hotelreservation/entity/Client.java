package com.hotelreservation.entity;

import jakarta.persistence.*;
import java.util.*;
import lombok.*;

@Entity
@Table(name = "clients")
@Getter
@Setter
@NoArgsConstructor
public class Client extends BaseEntity {
  @Column(nullable = false, length = 100)
  private String nom;

  @Column(nullable = false, length = 100)
  private String prenom;

  @Column(nullable = false, length = 30)
  private String telephone;

  @Column(nullable = false, unique = true, length = 254)
  private String email;

  @OneToMany(mappedBy = "client")
  @Setter(AccessLevel.NONE)
  private List<Reservation> reservations = new ArrayList<>();
}
