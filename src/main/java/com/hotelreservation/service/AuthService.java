package com.hotelreservation.service;

import com.hotelreservation.config.SecurityConfig;
import com.hotelreservation.dto.request.LoginRequest;
import com.hotelreservation.dto.response.*;
import com.hotelreservation.entity.*;
import com.hotelreservation.mapper.HotelMapper;
import com.hotelreservation.repository.*;
import java.time.*;
import java.util.*;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AuthService {
  private final UtilisateurRepository users;
  private final TokenRepository tokens;
  private final PasswordEncoder passwords;
  private final JwtEncoder encoder;
  private final Clock clock;
  private final HotelMapper mapper;

  @Value("${app.jwt.ttl}")
  private Duration ttl;

  // A fixed BCrypt hash prevents the unknown-account branch from skipping password hashing.
  private static final String DUMMY =
      "$2a$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW";

  @Transactional(readOnly = true)
  public AuthResponse login(LoginRequest req) {
    var user = users.findByEmail(ClientService.normalize(req.email()));
    boolean match =
        passwords.matches(req.password(), user.map(Utilisateur::getPasswordHash).orElse(DUMMY));
    if (user.isEmpty() || !match) throw new BadCredentialsException("Identifiants incorrects");
    if (ttl.isNegative() || ttl.isZero() || ttl.compareTo(Duration.ofHours(24)) > 0)
      throw new IllegalStateException("JWT_TTL doit être entre 0 et 24 heures.");
    Instant now = clock.instant(), end = now.plus(ttl);
    JwtClaimsSet claims =
        JwtClaimsSet.builder()
            .issuer(SecurityConfig.ISSUER)
            .subject(user.get().getEmail())
            .audience(List.of("hotel-api"))
            .issuedAt(now)
            .expiresAt(end)
            .id(UUID.randomUUID().toString())
            .claim("role", user.get().getRole().name())
            .build();
    String token =
        encoder
            .encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), claims))
            .getTokenValue();
    return new AuthResponse(token, "Bearer", end, mapper.user(user.get()));
  }

  @Transactional(readOnly = true)
  public UserResponse me(String email) {
    return mapper.user(
        users
            .findByEmail(email)
            .orElseThrow(() -> new BadCredentialsException("Compte introuvable")));
  }

  @Transactional
  public void logout(Jwt jwt) {
    if (!tokens.existsById(jwt.getId()))
      tokens.saveAndFlush(new TokenRevoque(jwt.getId(), jwt.getExpiresAt()));
  }
}
