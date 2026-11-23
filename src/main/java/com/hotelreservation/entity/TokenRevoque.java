package com.hotelreservation.entity;

import jakarta.persistence.*;
import java.time.Instant;
import lombok.*;

@Entity
@Table(name = "tokens_revoques")
@Getter
@Setter
@NoArgsConstructor
public class TokenRevoque {
  @Id
  @Column(length = 36)
  private String jti;

  @Column(nullable = false)
  private Instant expiresAt;

  public TokenRevoque(String jti, Instant expiresAt) {
    this.jti = jti;
    this.expiresAt = expiresAt;
  }
}
