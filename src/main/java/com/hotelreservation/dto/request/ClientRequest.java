package com.hotelreservation.dto.request;

import jakarta.validation.constraints.*;

public record ClientRequest(
    @NotBlank @Size(max = 100) String nom,
    @NotBlank @Size(max = 100) String prenom,
    @NotBlank @Pattern(regexp = "[+0-9() .-]{6,30}", message = "Téléphone invalide")
        String telephone,
    @NotBlank @Email @Size(max = 254) String email) {}
