package com.hotelreservation;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.hotelreservation.config.AccountBootstrap;
import com.hotelreservation.entity.Utilisateur;
import com.hotelreservation.enums.Role;
import com.hotelreservation.repository.UtilisateurRepository;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.mock.env.MockEnvironment;
import org.springframework.security.crypto.password.PasswordEncoder;

class AccountBootstrapTest {
  MockEnvironment environment() {
    return new MockEnvironment()
        .withProperty("app.bootstrap.direction-email", "director@test.example")
        .withProperty("app.bootstrap.reception-email", "desk@test.example")
        .withProperty("app.bootstrap.direction-password", "DirectorTestOnly!2026")
        .withProperty("app.bootstrap.reception-password", "DeskTestOnly!2026");
  }

  @Test
  void initialAccountsContainHashesAndRoles() {
    var users = mock(UtilisateurRepository.class);
    var encoder = mock(PasswordEncoder.class);
    when(encoder.encode(anyString())).thenReturn("hashed-password");
    new AccountBootstrap(users, encoder, environment()).run(new DefaultApplicationArguments());
    var captor = ArgumentCaptor.forClass(Utilisateur.class);
    verify(users, times(2)).save(captor.capture());
    assertThat(captor.getAllValues())
        .extracting(Utilisateur::getRole)
        .containsExactly(Role.DIRECTION, Role.RECEPTIONNISTE);
    assertThat(captor.getAllValues())
        .allSatisfy(u -> assertThat(u.getPasswordHash()).isEqualTo("hashed-password"));
  }

  @Test
  void existingAccountPasswordIsNeverReplaced() {
    var users = mock(UtilisateurRepository.class);
    var encoder = mock(PasswordEncoder.class);
    Utilisateur director = new Utilisateur();
    director.setRole(Role.DIRECTION);
    Utilisateur desk = new Utilisateur();
    desk.setRole(Role.RECEPTIONNISTE);
    when(users.findByEmail("director@test.example")).thenReturn(Optional.of(director));
    when(users.findByEmail("desk@test.example")).thenReturn(Optional.of(desk));
    new AccountBootstrap(users, encoder, environment()).run(new DefaultApplicationArguments());
    verify(users, never()).save(any());
    verifyNoInteractions(encoder);
  }

  @Test
  void weakInitializationSecretsAreRejected() {
    var users = mock(UtilisateurRepository.class);
    var env = environment().withProperty("app.bootstrap.direction-password", "short");
    assertThatThrownBy(
            () ->
                new AccountBootstrap(users, mock(PasswordEncoder.class), env)
                    .run(new DefaultApplicationArguments()))
        .isInstanceOf(IllegalArgumentException.class);
    verify(users, never()).save(any());
  }
}
