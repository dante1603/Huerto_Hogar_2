package cl.huertohogar.usuarios.dto;

import cl.huertohogar.usuarios.model.RolUsuario;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record AdminActualizarUsuarioRequest(
    @NotBlank @Size(max=120) String nombreUsuario,
    @NotBlank @Email @Size(max=180) String emailUsuario,
    @NotBlank @Size(max=240) String direccionUsuario,
    @NotNull RolUsuario rolUsuario,
    @NotNull Boolean activo) {}
