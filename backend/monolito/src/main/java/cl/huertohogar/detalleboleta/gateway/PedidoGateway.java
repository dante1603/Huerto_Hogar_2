package cl.huertohogar.detalleboleta.gateway;
public interface PedidoGateway {
    PedidoVerificado obtener(Long pedidoId, String jwt);
}
