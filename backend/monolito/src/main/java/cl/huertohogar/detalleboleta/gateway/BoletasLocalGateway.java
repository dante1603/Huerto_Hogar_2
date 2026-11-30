package cl.huertohogar.detalleboleta.gateway;
import cl.huertohogar.boleta.service.BoletaService;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.stereotype.Component;

@Component
public class BoletasLocalGateway implements BoletaGateway {
    private final BoletaService boletas;
    private final JwtDecoder decoder;
    public BoletasLocalGateway(BoletaService boletas, JwtDecoder decoder) {
        this.boletas=boletas; this.decoder=decoder;
    }
    @Override public BoletaVerificada obtener(Long id, String token) {
        var b=boletas.obtener(id,decoder.decode(token));
        return new BoletaVerificada(b.id(),b.pedidoId(),b.clienteId(),b.total(),b.moneda(),b.tipoDocumento());
    }
}
