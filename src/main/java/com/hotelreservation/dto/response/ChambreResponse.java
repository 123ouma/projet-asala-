package com.hotelreservation.dto.response;

import com.hotelreservation.enums.*;
import java.math.BigDecimal;

public record ChambreResponse(
    Long idChambre, String numero, TypeChambre type, BigDecimal prix, EtatChambre etat) {}
