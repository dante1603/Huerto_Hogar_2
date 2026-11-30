package cl.huertohogar.usuarios.controller;

import cl.huertohogar.usuarios.dto.*;
import cl.huertohogar.usuarios.service.AdminUsuarioService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/admin/usuarios")
@Tag(name="Administración de usuarios", description="Mantenedor restringido a administrador activo")
@SecurityRequirement(name="bearerAuth")
public class AdminUsuarioController {
    private final AdminUsuarioService service;
    public AdminUsuarioController(AdminUsuarioService service) { this.service = service; }

    @GetMapping
    @Operation(summary="Listar usuarios activos e inactivos")
    public List<AdminUsuarioRespuesta> listar(@AuthenticationPrincipal Jwt jwt) { return service.listar(jwt); }

    @GetMapping("/{id}")
    @Operation(summary="Consultar usuario por ID")
    public AdminUsuarioRespuesta obtener(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) { return service.obtener(jwt, id); }

    @PostMapping
    @Operation(summary="Crear usuario con rol explícito (solo administrador)")
    public ResponseEntity<AdminUsuarioRespuesta> crear(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody AdminCrearUsuarioRequest request) {
        var u = service.crear(jwt, request);
        return ResponseEntity.created(URI.create("/api/v1/admin/usuarios/" + u.idUsuario())).body(u);
    }

    @PutMapping("/{id}")
    @Operation(summary="Editar datos, rol y estado; revocar refresh si cambia seguridad")
    public AdminUsuarioRespuesta actualizar(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id, @Valid @RequestBody AdminActualizarUsuarioRequest request) {
        return service.actualizar(jwt, id, request);
    }

    @DeleteMapping("/{id}")
    @Operation(summary="Desactivar usuario sin borrar historial")
    public ResponseEntity<Void> desactivar(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        service.desactivar(jwt, id);
        return ResponseEntity.noContent().build();
    }
}
