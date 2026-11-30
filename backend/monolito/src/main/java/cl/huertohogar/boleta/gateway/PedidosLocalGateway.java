package cl.huertohogar.boleta.gateway;
import cl.huertohogar.pedidos.service.PedidoPersistencia;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.stereotype.Component;

@Component
public class PedidosLocalGateway implements PedidoGateway {
    private final PedidoPersistencia pedidos;
    private final JwtDecoder decoder;
    public PedidosLocalGateway(PedidoPersistencia pedidos, JwtDecoder decoder) {
        this.pedidos=pedidos; this.decoder=decoder;
    }
    @Override public PedidoVerificado obtener(Long id, String token) {
        var jwt=decoder.decode(token);
        var p=pedidos.detalle(id,Long.valueOf(jwt.getSubject()),jwt.getClaimAsString("rol"));
        return new PedidoVerificado(p.id(),p.clienteId(),p.estado(),p.total(),p.productos().stream()
            .map(l -> new PedidoVerificado.Linea(l.productoId(),l.nombreProducto(),l.cantidad(),
                l.precioUnitario(),l.subtotal())).toList());
    }
}
