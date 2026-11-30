package cl.huertohogar.usuarios.service;

import cl.huertohogar.usuarios.dto.*;
import cl.huertohogar.usuarios.model.RolUsuario;
import cl.huertohogar.usuarios.model.Usuario;
import cl.huertohogar.usuarios.repository.RefreshSesionRepository;
import cl.huertohogar.usuarios.repository.UsuarioRepository;
import java.util.List;
import java.util.Locale;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AdminUsuarioService {
    private final UsuarioRepository usuarios;
    private final RefreshSesionRepository sesiones;
    private final UsuarioService registro;

    public AdminUsuarioService(UsuarioRepository usuarios, RefreshSesionRepository sesiones, UsuarioService registro) {
        this.usuarios = usuarios;
        this.sesiones = sesiones;
        this.registro = registro;
    }

    private Long actorId(Jwt jwt) {
        if (jwt == null || !"ADMINISTRADOR".equals(jwt.getClaimAsString("rol"))) throw prohibido();
        try {
            return Long.valueOf(jwt.getSubject());
        } catch (NumberFormatException ex) {
            throw prohibido();
        }
    }

    private void exigirAdmin(Usuario u, Jwt jwt) {
        if (!UsuarioService.coincideIdentidad(u, jwt) || u.getRolUsuario() != RolUsuario.ADMINISTRADOR) throw prohibido();
    }

    private Usuario bloqueado(Long id) {
        return usuarios.findIdBloqueado(id)
            .orElseThrow(() -> new UsuarioNoEncontradoException("Usuario no encontrado"));
    }

    private Usuario actorBloqueado(Jwt jwt) {
        Usuario actor = usuarios.findIdBloqueado(actorId(jwt)).orElseThrow(AdminUsuarioService::prohibido);
        exigirAdmin(actor, jwt);
        return actor;
    }

    // Lock ordenado evita inversion de orden al editar otro administrador.
    private Usuario objetivo(Jwt jwt, Long id) {
        Long actor = actorId(jwt);
        if (actor.equals(id)) {
            Usuario propio = actorBloqueado(jwt);
            return propio;
        }
        if (actor < id) {
            actorBloqueado(jwt);
            return bloqueado(id);
        }
        Usuario target = bloqueado(id);
        actorBloqueado(jwt);
        return target;
    }

    @Transactional
    public List<AdminUsuarioRespuesta> listar(Jwt jwt) {
        actorBloqueado(jwt);
        return usuarios.findAllByOrderByIdUsuarioAsc().stream().map(AdminUsuarioRespuesta::desde).toList();
    }

    @Transactional
    public AdminUsuarioRespuesta obtener(Jwt jwt, Long id) {
        return AdminUsuarioRespuesta.desde(objetivo(jwt, id));
    }

    @Transactional
    public AdminUsuarioRespuesta crear(Jwt jwt, AdminCrearUsuarioRequest request) {
        actorBloqueado(jwt);
        // Reutilizar validacion RUT, duplicados y BCrypt del registro normal.
        var creado = registro.registrar(request.usuario());
        Usuario u = bloqueado(creado.idUsuario());
        u.setRolUsuario(request.rolUsuario());
        return AdminUsuarioRespuesta.desde(usuarios.saveAndFlush(u));
    }

    @Transactional
    public AdminUsuarioRespuesta actualizar(Jwt jwt, Long id, AdminActualizarUsuarioRequest request) {
        Usuario u = objetivo(jwt, id);
        boolean cambiaSeguridad = u.getRolUsuario() != request.rolUsuario()
            || u.isActivo() != request.activo();
        String email = request.emailUsuario().strip().toLowerCase(Locale.ROOT);
        boolean cambiaEmail = !u.getEmailUsuario().equals(email);
        if (actorId(jwt).equals(id) && (cambiaSeguridad || cambiaEmail)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "No puedes cambiar tu propio rol, estado o correo");
        }
        // No se cambia RUT ni identificador, ni se recibe un hash desde la API.
        u.setNombreUsuario(request.nombreUsuario().strip());
        u.setDireccionUsuario(request.direccionUsuario().strip());
        u.setEmailUsuario(email);
        u.setRolUsuario(request.rolUsuario());
        u.setActivo(request.activo());
        if (cambiaSeguridad || cambiaEmail) u.avanzarVersionSeguridad();
        try {
            usuarios.saveAndFlush(u);
        } catch (DataIntegrityViolationException ex) {
            throw new UsuarioDuplicadoException("Correo ya registrado");
        }
        if (cambiaSeguridad || cambiaEmail) sesiones.revocarPorUsuario(id);
        return AdminUsuarioRespuesta.desde(u);
    }

    @Transactional
    public void desactivar(Jwt jwt, Long id) {
        Usuario u = objetivo(jwt, id);
        if (actorId(jwt).equals(id)) throw new ResponseStatusException(HttpStatus.CONFLICT, "No puedes desactivar tu propia cuenta");
        if (u.isActivo()) { u.setActivo(false); u.avanzarVersionSeguridad(); }
        usuarios.saveAndFlush(u);
        sesiones.revocarPorUsuario(id);
    }

    private static ResponseStatusException prohibido() {
        return new ResponseStatusException(HttpStatus.FORBIDDEN, "Administrador activo requerido");
    }
}
