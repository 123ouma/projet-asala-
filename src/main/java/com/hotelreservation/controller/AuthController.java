package com.hotelreservation.controller;

import com.hotelreservation.dto.request.LoginRequest;
import com.hotelreservation.dto.response.*;
import com.hotelreservation.service.AuthService;
import io.swagger.v3.oas.annotations.*;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
@Tag(name = "Authentification")
public class AuthController {
  private final AuthService auth;

  @PostMapping("/login")
  @Operation(summary = "Connexion email / mot de passe, retourne un JWT")
  public AuthResponse login(@Valid @RequestBody LoginRequest request) {
    return auth.login(request);
  }

  @GetMapping("/me")
  @Operation(summary = "Profil du compte authentifié")
  public UserResponse me(@AuthenticationPrincipal Jwt jwt) {
    return auth.me(jwt.getSubject());
  }

  @PostMapping("/logout")
  @ResponseStatus(org.springframework.http.HttpStatus.NO_CONTENT)
  @Operation(summary = "Révoquer le JWT courant jusqu'à son expiration")
  public void logout(@AuthenticationPrincipal Jwt jwt) {
    auth.logout(jwt);
  }
}
