package cl.huertohogar.boleta.repository;

import cl.huertohogar.boleta.model.Boleta;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BoletaRepository extends JpaRepository<Boleta, Long> {
    Optional<Boleta> findByPedidoId(Long pedidoId);
}
