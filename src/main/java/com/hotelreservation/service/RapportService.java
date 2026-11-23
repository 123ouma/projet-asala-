package com.hotelreservation.service;

import com.hotelreservation.dto.response.*;
import java.time.*;
import java.util.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.*;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
public class RapportService {
  private final StatisticsService statistics;
  private final Clock clock;

  public RapportResponse occupation(LocalDate debut, LocalDate fin) {
    var global = statistics.occupation(debut, fin);
    List<OccupationResponse> months = new ArrayList<>();
    for (LocalDate start = debut; start.isBefore(fin); ) {
      LocalDate end = start.withDayOfMonth(1).plusMonths(1);
      if (end.isAfter(fin)) end = fin;
      months.add(statistics.occupation(start, end));
      start = end;
    }
    return new RapportResponse(clock.instant(), global, months);
  }
}
