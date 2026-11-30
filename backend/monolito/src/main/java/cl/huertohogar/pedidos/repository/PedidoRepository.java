package cl.huertohogar.pedidos.repository;
import cl.huertohogar.pedidos.model.EstadoPedido;
import cl.huertohogar.pedidos.model.Pedido;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PedidoRepository extends JpaRepository<Pedido,Long> {
    Optional<Pedido> findByClienteIdAndClaveIdempotencia(Long clienteId,String claveIdempotencia);
    List<Pedido> findByClienteIdAndEstadoOrderByIdDesc(Long clienteId,EstadoPedido estado);
    List<Pedido> findByEstadoOrderByIdDesc(EstadoPedido estado);
}