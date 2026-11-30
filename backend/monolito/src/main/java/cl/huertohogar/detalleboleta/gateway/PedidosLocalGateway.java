package cl.huertohogar.detalleboleta.gateway;
import cl.huertohogar.pedidos.service.PedidoPersistencia;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.stereotype.Component;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

@Component("detallePedidosLocalGateway")
public class PedidosLocalGateway implements PedidoGateway {
    private final PedidoPersistencia pedidos;
    private final JwtDecoder decoder;
    public PedidosLocalGateway(PedidoPersistencia pedidos, JwtDecoder decoder) {
        this.pedidos=pedidos; this.decoder=decoder;
    }
    @Override public PedidoVerificado obtener(Long id, String token) {
        var jwt=decoder.decode(token);
        cl.huertohogar.pedidos.dto.PedidoResponse p;
        try {
            p=pedidos.detalle(id,Long.valueOf(jwt.getSubject()),jwt.getClaimAsString("rol"));
        } catch (ResponseStatusException e) {
            if (e.getStatusCode().value()==403 || e.getStatusCode().value()==404)
                throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Pedido no accesible");
            throw e;
        }
        return new PedidoVerificado(p.id(),p.clienteId(),p.estado(),p.total(),p.productos().stream()
            .map(l -> new PedidoVerificado.Linea(l.productoId(),l.nombreProducto(),l.cantidad(),
                l.precioUnitario(),l.subtotal())).toList());
    }
}
