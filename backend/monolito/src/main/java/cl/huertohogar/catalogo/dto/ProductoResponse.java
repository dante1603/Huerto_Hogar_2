package cl.huertohogar.catalogo.dto;

import java.math.BigDecimal;

public record ProductoResponse(
    Long id,
    String sku,
    String nombre,
    String descripcion,
    BigDecimal precio,
    Integer stock,
    String origen,
    String categoria,
    String unidad,
    Integer stockCritico
) { }
