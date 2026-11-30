package cl.huertohogar.usuarios.service;

import cl.huertohogar.usuarios.dto.CrearUsuarioRequest;
import cl.huertohogar.usuarios.dto.UsuarioRespuesta;
import cl.huertohogar.usuarios.model.RolUsuario;
import cl.huertohogar.usuarios.model.Usuario;
import cl.huertohogar.usuarios.repository.UsuarioRepository;
import java.util.Locale;
import java.nio.charset.StandardCharsets;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

@Service
public class UsuarioService {
    private final UsuarioRepository repository;
    private final PasswordEncoder passwordEncoder;

    public UsuarioService(UsuarioRepository repository, PasswordEncoder passwordEncoder) {
        this.repository = repository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public UsuarioRespuesta registrar(CrearUsuarioRequest request) {
        if (request.contrasena().getBytes(StandardCharsets.UTF_8).length > 72)
            throw new IllegalArgumentException("La contrasena admite hasta 72 bytes");
        String rut = RutChileno.normalizarYValidar(request.rutUsuario());
        String email = request.emailUsuario().strip().toLowerCase(Locale.ROOT);
        if (repository.existsByRutUsuario(rut)) {
            throw new UsuarioDuplicadoException("Ya existe un usuario con ese RUT");
        }
        if (repository.existsByEmailUsuarioIgnoreCase(email)) {
            throw new UsuarioDuplicadoException("Ya existe un usuario con ese correo");
        }

        Usuario usuario = new Usuario();
        usuario.setNombreUsuario(request.nombreUsuario().strip());
        usuario.setRutUsuario(rut);
        usuario.setDireccionUsuario(request.direccionUsuario().strip());
        usuario.setEmailUsuario(email);
        usuario.setContrasenaHash(passwordEncoder.encode(request.contrasena()));
        usuario.setRolUsuario(RolUsuario.CLIENTE);

        try {
            Usuario guardado = repository.saveAndFlush(usuario);
            return UsuarioRespuesta.desdeEntidad(guardado);
        } catch (DataIntegrityViolationException ex) {
            // Protege tambien frente a dos solicitudes concurrentes con el mismo RUT/email.
            throw new UsuarioDuplicadoException("Ya existe un usuario con esos datos", ex);
        }
    }

    @Transactional(readOnly = true)
    public boolean identidadVigente(Jwt jwt) {
        if (jwt == null) return false;
        try {
            return repository.findById(Long.valueOf(jwt.getSubject())).filter(u -> coincideIdentidad(u, jwt)).isPresent();
        } catch (NumberFormatException ex) {
            return false;
        }
    }

    /** Validar la misma identidad con bloqueo de fila dentro de la transacción de compra. */
    @Transactional(propagation = Propagation.MANDATORY)
    public Long exigirClienteVigenteBloqueado(Jwt jwt) {
        if (jwt == null || !"CLIENTE".equals(jwt.getClaimAsString("rol")))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Cliente activo requerido");
        Long id;
        try { id = Long.valueOf(jwt.getSubject()); }
        catch (NumberFormatException e) { throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Identidad no válida"); }
        Usuario usuario = repository.findIdBloqueado(id).orElseThrow(
            () -> new ResponseStatusException(HttpStatus.FORBIDDEN, "Cliente inexistente"));
        if (!coincideIdentidad(usuario, jwt))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Identidad no vigente");
        return id;
    }

    static boolean coincideIdentidad(Usuario u, Jwt jwt) {
        Object version = jwt.getClaims().get("ver");
        return u.isActivo() && u.getIdUsuario().toString().equals(jwt.getSubject())
            && u.getRolUsuario().name().equals(jwt.getClaimAsString("rol"))
            && version instanceof Number n && n.longValue() == u.getVersionSeguridad();
    }

    @Transactional(readOnly = true)
    public UsuarioRespuesta buscarPorId(Long id) {
        return repository.findById(id)
            .map(UsuarioRespuesta::desdeEntidad)
            .orElseThrow(() -> new UsuarioNoEncontradoException("Usuario no encontrado"));
    }
}
