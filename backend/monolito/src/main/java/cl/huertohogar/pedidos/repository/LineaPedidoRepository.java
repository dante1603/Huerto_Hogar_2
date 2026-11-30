package cl.huertohogar.pedidos.repository;
import cl.huertohogar.pedidos.model.LineaPedido;
import org.springframework.data.jpa.repository.JpaRepository;
public interface LineaPedidoRepository extends JpaRepository<LineaPedido,Long> {
    boolean existsByProductoId(Long productoId);
}
