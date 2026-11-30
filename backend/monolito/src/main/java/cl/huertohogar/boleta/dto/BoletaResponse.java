package cl.huertohogar.boleta.dto;

import cl.huertohogar.boleta.model.Boleta;
import java.math.BigDecimal;
import java.time.Instant;

public record BoletaResponse(Long id, Long pedidoId, Long clienteId, Instant emitidaEn,
                             BigDecimal total, String moneda, String tipoDocumento) {
    public static BoletaResponse desde(Boleta b) {
        return new BoletaResponse(b.getId(), b.getPedidoId(), b.getClienteId(), b.getEmitidaEn(),
                b.getTotal(), "CLP", "COMPROBANTE_ACADEMICO_NO_TRIBUTARIO");
    }
}
