package cl.huertohogar.detalleboleta.gateway;
public interface BoletaGateway {
    BoletaVerificada obtener(Long boletaId, String jwt);
}
