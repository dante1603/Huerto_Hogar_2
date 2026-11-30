package cl.huertohogar.detalleboleta.repository;
import cl.huertohogar.detalleboleta.model.DetalleBoleta;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DetalleRepository extends JpaRepository<DetalleBoleta, Long> {
    List<DetalleBoleta> findByBoletaIdOrderByNumeroLineaAsc(Long boletaId);
}
