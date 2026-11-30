package cl.huertohogar.boleta.gateway;

public interface PedidoGateway {
    PedidoVerificado obtener(Long pedidoId, String jwtCliente);
}
