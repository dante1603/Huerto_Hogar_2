package cl.huertohogar.usuarios.dto;

import cl.huertohogar.usuarios.model.RolUsuario;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;

public record AdminCrearUsuarioRequest(@Valid @NotNull CrearUsuarioRequest usuario,
                                      @NotNull RolUsuario rolUsuario) {}
