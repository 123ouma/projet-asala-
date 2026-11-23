package com.hotelreservation.mapper;

import com.hotelreservation.dto.response.*;
import com.hotelreservation.entity.*;
import com.hotelreservation.enums.EtatChambre;
import java.time.temporal.ChronoUnit;
import org.springframework.stereotype.Component;

@Component
public class HotelMapper {
  public ClientResponse client(Client c) {
    return new ClientResponse(c.getId(), c.getNom(), c.getPrenom(), c.getTelephone(), c.getEmail());
  }

  public ChambreResponse chambre(Chambre c, EtatChambre etat) {
    return new ChambreResponse(c.getId(), c.getNumero(), c.getType(), c.getPrix(), etat);
  }

  public ReservationResponse reservation(Reservation r, ChambreResponse chambre) {
    return new ReservationResponse(
        r.getId(),
        r.getDateArrivee(),
        r.getDateDepart(),
        r.getStatut(),
        client(r.getClient()),
        chambre,
        ChronoUnit.DAYS.between(r.getDateArrivee(), r.getDateDepart()),
        r.getPrixNuit(),
        r.getMontant());
  }

  public UserResponse user(Utilisateur u) {
    return new UserResponse(u.getId(), u.getEmail(), u.getRole());
  }
}
