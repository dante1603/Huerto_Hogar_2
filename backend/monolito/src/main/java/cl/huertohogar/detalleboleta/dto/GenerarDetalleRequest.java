package cl.huertohogar.detalleboleta.dto;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record GenerarDetalleRequest(@NotNull @Positive Long boletaId) {}
