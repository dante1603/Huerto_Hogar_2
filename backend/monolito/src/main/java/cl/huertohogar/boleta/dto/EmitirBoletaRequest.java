package cl.huertohogar.boleta.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record EmitirBoletaRequest(@NotNull @Positive Long pedidoId) {}
