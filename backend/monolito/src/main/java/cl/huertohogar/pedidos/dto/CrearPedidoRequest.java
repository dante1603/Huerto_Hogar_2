package cl.huertohogar.pedidos.dto;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;

public record CrearPedidoRequest(
    @NotBlank @Size(max = 240) String direccionEntrega,
    @NotEmpty @Size(max=30) List<@NotNull @Valid Item> productos
) {
    public record Item(@NotNull @Min(1) Long productoId,
                       @NotNull @Min(1) @Max(999) Integer cantidad) {}
}