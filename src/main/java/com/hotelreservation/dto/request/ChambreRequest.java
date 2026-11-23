package com.hotelreservation.dto.request;

import com.hotelreservation.enums.*;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;

public record ChambreRequest(
    @NotBlank @Size(max = 30) String numero,
    @NotNull TypeChambre type,
    @NotNull @DecimalMin(value = "0", inclusive = false) @Digits(integer = 10, fraction = 2)
        BigDecimal prix,
    @NotNull EtatChambre etat) {}
