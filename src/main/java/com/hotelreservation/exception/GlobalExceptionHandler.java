package com.hotelreservation.exception;

import com.hotelreservation.dto.response.ApiError;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.ConstraintViolationException;
import java.time.Instant;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.*;
import org.springframework.http.*;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

@RestControllerAdvice
@Slf4j
public class GlobalExceptionHandler {
  @ExceptionHandler(BusinessException.class)
  ResponseEntity<ApiError> business(BusinessException e, HttpServletRequest r) {
    return error(e.getStatus(), e.getMessage(), r);
  }

  @ExceptionHandler(MethodArgumentNotValidException.class)
  ResponseEntity<ApiError> validation(MethodArgumentNotValidException e, HttpServletRequest r) {
    String message =
        e.getBindingResult().getFieldErrors().stream()
            .map(f -> f.getField() + ": " + f.getDefaultMessage())
            .sorted()
            .collect(java.util.stream.Collectors.joining("; "));
    return error(HttpStatus.BAD_REQUEST, message, r);
  }

  @ExceptionHandler({
    HttpMessageNotReadableException.class,
    MethodArgumentTypeMismatchException.class,
    MissingServletRequestParameterException.class,
    ConstraintViolationException.class,
    IllegalArgumentException.class,
    org.springframework.data.mapping.PropertyReferenceException.class,
    InvalidDataAccessApiUsageException.class
  })
  ResponseEntity<ApiError> invalid(Exception e, HttpServletRequest r) {
    return error(
        HttpStatus.BAD_REQUEST,
        "Paramètres ou données invalides. Vérifiez les champs et les dates ISO.",
        r);
  }

  @ExceptionHandler(AuthenticationException.class)
  ResponseEntity<ApiError> authentication(Exception e, HttpServletRequest r) {
    return error(HttpStatus.UNAUTHORIZED, "Identifiants ou jeton invalides.", r);
  }

  @ExceptionHandler(AccessDeniedException.class)
  ResponseEntity<ApiError> forbidden(Exception e, HttpServletRequest r) {
    return error(HttpStatus.FORBIDDEN, "Accès interdit pour ce rôle.", r);
  }

  @ExceptionHandler({
    DataIntegrityViolationException.class,
    PessimisticLockingFailureException.class
  })
  ResponseEntity<ApiError> conflict(Exception e, HttpServletRequest r) {
    return error(
        HttpStatus.CONFLICT,
        "Conflit de données : réservation concurrente, doublon ou historique protégé.",
        r);
  }

  @ExceptionHandler(NoResourceFoundException.class)
  ResponseEntity<ApiError> missing(Exception e, HttpServletRequest r) {
    return error(HttpStatus.NOT_FOUND, "Route introuvable.", r);
  }

  @ExceptionHandler(org.springframework.web.HttpRequestMethodNotSupportedException.class)
  ResponseEntity<ApiError> method(Exception e, HttpServletRequest r) {
    return error(HttpStatus.METHOD_NOT_ALLOWED, "Méthode HTTP non autorisée.", r);
  }

  @ExceptionHandler(Exception.class)
  ResponseEntity<ApiError> server(Exception e, HttpServletRequest r) {
    log.error("Erreur serveur sur {}", r.getRequestURI(), e);
    return error(HttpStatus.INTERNAL_SERVER_ERROR, "Une erreur interne est survenue.", r);
  }

  private ResponseEntity<ApiError> error(HttpStatus s, String m, HttpServletRequest r) {
    return ResponseEntity.status(s)
        .body(new ApiError(Instant.now(), s.value(), s.getReasonPhrase(), m, r.getRequestURI()));
  }
}
