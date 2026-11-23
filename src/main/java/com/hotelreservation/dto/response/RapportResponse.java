package com.hotelreservation.dto.response;

import java.time.*;
import java.util.List;

public record RapportResponse(
    Instant genereLe, OccupationResponse global, List<OccupationResponse> periodesMensuelles) {}
