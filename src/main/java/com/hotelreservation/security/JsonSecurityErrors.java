package com.hotelreservation.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.hotelreservation.dto.response.ApiError;
import jakarta.servlet.http.*;
import java.io.IOException;
import java.time.Instant;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class JsonSecurityErrors {
  private final ObjectMapper mapper;

  public void write(HttpServletRequest req, HttpServletResponse res, int code) throws IOException {
    res.setStatus(code);
    res.setContentType("application/json");
    res.setCharacterEncoding("UTF-8");
    mapper.writeValue(
        res.getOutputStream(),
        new ApiError(
            Instant.now(),
            code,
            code == 401 ? "Unauthorized" : "Forbidden",
            code == 401
                ? "Authentification requise ou jeton invalide."
                : "Accès interdit pour ce rôle.",
            req.getRequestURI()));
  }
}
