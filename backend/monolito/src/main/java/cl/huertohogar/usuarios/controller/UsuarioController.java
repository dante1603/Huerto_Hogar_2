package cl.huertohogar.usuarios.controller;

import io.swagger.v3.oas.annotations.security.SecurityRequirement;

import cl.huertohogar.usuarios.dto.CrearUsuarioRequest;
import cl.huertohogar.usuarios.dto.UsuarioRespuesta;
import cl.huertohogar.usuarios.service.UsuarioService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.net.URI;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/usuarios")
@Tag(name = "Usuarios", description = "Registro y consulta basica de usuarios")
public class UsuarioController {
    private final UsuarioService service;

    public UsuarioController(UsuarioService service) {
        this.service = service;
    }

    @PostMapping
    @Operation(summary = "Registrar un usuario con rol CLIENTE")
    public ResponseEntity<UsuarioRespuesta> crear(@Valid @RequestBody CrearUsuarioRequest request) {
        UsuarioRespuesta usuario = service.registrar(request);
        return ResponseEntity
            .created(URI.create("/api/v1/usuarios/" + usuario.idUsuario()))
            .body(usuario);
    }

    @GetMapping("/{id}")
    @SecurityRequirement(name="bearerAuth")
    @Operation(summary = "Consultar perfil propio o por administrador")
    public UsuarioRespuesta obtener(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) {
        if (jwt == null) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Acceso denegado");
        if (!service.identidadVigente(jwt))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Identidad no vigente");
        boolean esPropietario = jwt != null && id.toString().equals(jwt.getSubject());
        boolean esAdministrador = jwt != null && "ADMINISTRADOR".equals(jwt.getClaimAsString("rol"));
        if (!esPropietario && !esAdministrador) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Acceso denegado");
        }
        return service.buscarPorId(id);
    }
}
