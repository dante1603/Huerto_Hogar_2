package cl.huertohogar.pedidos.service;
import cl.huertohogar.catalogo.service.DescuentoStockService;
import cl.huertohogar.pedidos.dto.CrearPedidoRequest;
import cl.huertohogar.pedidos.dto.PedidoResponse;
import cl.huertohogar.pedidos.model.Pedido;
import cl.huertohogar.pedidos.repository.PedidoRepository;
import cl.huertohogar.usuarios.service.UsuarioService;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class PedidoOrquestador {
    private final PedidoRepository pedidos;
    private final DescuentoStockService catalogo;
    private final UsuarioService usuarios;
    public PedidoOrquestador(PedidoRepository pedidos,DescuentoStockService catalogo,UsuarioService usuarios) {
        this.pedidos=pedidos;this.catalogo=catalogo;this.usuarios=usuarios;
    }
    public record Resultado(PedidoResponse pedido,boolean nuevo) {}
    @Transactional
    public Resultado crear(Jwt jwt,String clave,CrearPedidoRequest req) {
        var items=SolicitudCanonica.items(req);
        String huella=SolicitudCanonica.huella(req.direccionEntrega(),items);
        // Serializa intentos del mismo cliente y permite leer el ganador antes de descontar.
        Long cliente=usuarios.exigirClienteVigenteBloqueado(jwt);
        var anterior=pedidos.findByClienteIdAndClaveIdempotencia(cliente,clave);
        if(anterior.isPresent()) {
            var existente=anterior.get();
            if(!huella.equals(existente.getHuellaSolicitud()))
                throw new ResponseStatusException(HttpStatus.CONFLICT,"Clave reutilizada con distinto pedido");
            return new Resultado(PedidoResponse.desde(existente),false);
        }
        var compra=catalogo.descontar(items.stream().map(i->
            new DescuentoStockService.Item(i.productoId(),i.cantidad())).toList());
        var pedido=pedidos.saveAndFlush(new Pedido(cliente,clave,huella,req.direccionEntrega(),compra));
        return new Resultado(PedidoResponse.desde(pedido),true);
    }
}
