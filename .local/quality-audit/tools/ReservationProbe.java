import com.hotelreservation.HotelReservationApplication;
import com.hotelreservation.dto.request.*;
import com.hotelreservation.enums.*;
import com.hotelreservation.service.*;
import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import java.math.BigDecimal;
import java.time.*;
import java.util.Base64;
import org.springframework.boot.SpringApplication;

class ReservationProbe {
  public static void main(String[] args) throws Exception {
    try (var postgres=EmbeddedPostgres.builder().setPort(0).start()) {
      System.setProperty("spring.datasource.url",postgres.getJdbcUrl("postgres","postgres"));
      System.setProperty("spring.datasource.username","postgres");
      System.setProperty("spring.datasource.password","postgres");
      System.setProperty("app.jwt.secret",Base64.getEncoder().encodeToString(new byte[32]));
      System.setProperty("app.jwt.ttl","PT1H");
      System.setProperty("app.bootstrap.enabled","false");
      System.setProperty("server.port","0");
      System.setProperty("server.address","127.0.0.1");
      try(var context=SpringApplication.run(HotelReservationApplication.class,args)) {
        var clients=context.getBean(ClientService.class);
        var rooms=context.getBean(ChambreService.class);
        var stays=context.getBean(ReservationService.class);
        long client=clients.create(new ClientRequest("Audit","Probe","12345678","audit@probe.example")).idClient();
        long a=rooms.create(new ChambreRequest("Audit-A",TypeChambre.SIMPLE,new BigDecimal("100.00"),EtatChambre.DISPONIBLE)).idChambre();
        long b=rooms.create(new ChambreRequest("Audit-B",TypeChambre.SIMPLE,new BigDecimal("120.00"),EtatChambre.DISPONIBLE)).idChambre();
        LocalDate d=LocalDate.now(context.getBean(Clock.class)).plusDays(10);
        var first=stays.create(new ReservationRequest(client,a,d,d.plusDays(2),null));
        stays.create(new ReservationRequest(client,b,d,d.plusDays(2),null));
        System.out.println("AUDIT_PROBE targetAvailable="+rooms.available(d.plusDays(5),d.plusDays(7),org.springframework.data.domain.PageRequest.of(0,100)).content().stream().anyMatch(r->r.idChambre().equals(b)));
        try {
          var changed=stays.update(first.idReservation(),new ReservationRequest(client,b,d.plusDays(5),d.plusDays(7),null));
          System.out.println("AUDIT_PROBE updateSucceeded=true room="+changed.chambre().numero());
        } catch(Exception e) {
          System.out.println("AUDIT_PROBE updateSucceeded=false exception="+e.getClass().getSimpleName());
          System.out.println("AUDIT_PROBE rollbackRoom="+stays.get(first.idReservation()).chambre().numero());
        }
      }
    }
  }
}
