package com.hotelreservation.config;

import com.hotelreservation.entity.Utilisateur;
import com.hotelreservation.enums.Role;
import com.hotelreservation.repository.UtilisateurRepository;
import com.hotelreservation.service.ClientService;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.env.Environment;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
@RequiredArgsConstructor
@ConditionalOnProperty(name = "app.bootstrap.enabled", havingValue = "true")
public class AccountBootstrap implements ApplicationRunner {
  private final UtilisateurRepository users;
  private final PasswordEncoder encoder;
  private final Environment env;

  @Override
  @Transactional
  public void run(ApplicationArguments args) {
    String direction = env.getRequiredProperty("app.bootstrap.direction-email"),
        reception = env.getRequiredProperty("app.bootstrap.reception-email");
    if (ClientService.normalize(direction).equals(ClientService.normalize(reception)))
      throw new IllegalArgumentException("Deux emails distincts sont nécessaires.");
    if (env.getRequiredProperty("app.bootstrap.direction-password")
        .equals(env.getRequiredProperty("app.bootstrap.reception-password")))
      throw new IllegalArgumentException("Les deux mots de passe initiaux doivent être distincts.");
    create(direction, env.getRequiredProperty("app.bootstrap.direction-password"), Role.DIRECTION);
    create(
        reception,
        env.getRequiredProperty("app.bootstrap.reception-password"),
        Role.RECEPTIONNISTE);
  }

  private void create(String email, String password, Role role) {
    email = ClientService.normalize(email);
    if (!email.matches("[^\\s@]+@[^\\s@]+\\.[^\\s@]+")
        || password.length() < 12
        || password.getBytes(java.nio.charset.StandardCharsets.UTF_8).length > 72
        || password.startsWith("REPLACE_"))
      throw new IllegalArgumentException(
          "Initialisation : email valide et mot de passe unique de 12 caractères minimum (72 octets"
              + " maximum) requis.");
    var existing = users.findByEmail(email);
    if (existing.isPresent()) {
      if (existing.get().getRole() != role)
        throw new IllegalArgumentException("Le compte initial existe avec un autre rôle.");
      return;
    }
    Utilisateur u = new Utilisateur();
    u.setEmail(email);
    u.setPasswordHash(encoder.encode(password));
    u.setRole(role);
    users.save(u);
  }
}
