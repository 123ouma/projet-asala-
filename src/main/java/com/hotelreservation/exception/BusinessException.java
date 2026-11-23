package com.hotelreservation.exception;

import lombok.Getter;
import org.springframework.http.HttpStatus;

@Getter
public class BusinessException extends RuntimeException {
  private final HttpStatus status;

  public BusinessException(HttpStatus status, String message) {
    super(message);
    this.status = status;
  }

  public static BusinessException missing(String name) {
    return new BusinessException(HttpStatus.NOT_FOUND, name + " introuvable.");
  }

  public static BusinessException conflict(String message) {
    return new BusinessException(HttpStatus.CONFLICT, message);
  }

  public static BusinessException invalid(String message) {
    return new BusinessException(HttpStatus.BAD_REQUEST, message);
  }
}
