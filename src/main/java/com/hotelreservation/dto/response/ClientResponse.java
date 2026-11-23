package com.hotelreservation.dto.response;

public record ClientResponse(
    Long idClient, String nom, String prenom, String telephone, String email) {}
