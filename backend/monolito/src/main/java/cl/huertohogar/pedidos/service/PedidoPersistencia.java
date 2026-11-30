package cl.huertohogar.pedidos.service;
import cl.huertohogar.pedidos.dto.PedidoResponse;
import cl.huertohogar.pedidos.model.EstadoPedido;
import cl.huertohogar.pedidos.model.Pedido;
import cl.huertohogar.pedidos.repository.PedidoRepository;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
@Service
public class PedidoPersistencia {
    private final PedidoRepository pedidos;
    public PedidoPersistencia(PedidoRepository pedidos){this.pedidos=pedidos;}
    @Transactional(readOnly=true)
    public PedidoResponse detalle(Long id,Long actor,String rol){
        Pedido p=pedidos.findById(id)
            .orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Pedido inexistente"));
        if(p.getEstado()!=EstadoPedido.PENDIENTE)
            throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Pedido no confirmado");
        if("CLIENTE".equals(rol)&&!actor.equals(p.getClienteId()))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Pedido de otro cliente");
        if(!List.of("CLIENTE","VENDEDOR","ADMINISTRADOR").contains(rol))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Rol invalido");
        return PedidoResponse.desde(p);
    }
    @Transactional(readOnly=true)
    public List<PedidoResponse> mios(Long cliente){
        return pedidos.findByClienteIdAndEstadoOrderByIdDesc(cliente,EstadoPedido.PENDIENTE)
            .stream().map(PedidoResponse::desde).toList();
    }
    @Transactional(readOnly=true)
    public List<PedidoResponse> pendientes(){
        return pedidos.findByEstadoOrderByIdDesc(EstadoPedido.PENDIENTE)
            .stream().map(PedidoResponse::desde).toList();
    }
}