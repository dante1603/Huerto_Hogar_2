package cl.huertohogar.usuarios.service;

import cl.huertohogar.usuarios.dto.LoginRequest;
import cl.huertohogar.usuarios.dto.LoginResponse;
import cl.huertohogar.usuarios.dto.RefreshRequest;
import cl.huertohogar.usuarios.model.RefreshSesion;
import cl.huertohogar.usuarios.model.Usuario;
import cl.huertohogar.usuarios.repository.RefreshSesionRepository;
import cl.huertohogar.usuarios.repository.UsuarioRepository;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Locale;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class LoginService {
    private static final long EXPIRACION_SEGUNDOS = 1800L;
    private static final long REFRESH_EXPIRACION_SEGUNDOS = 86400L;
    private static final SecureRandom RANDOM = new SecureRandom();

    private final UsuarioRepository usuarios;
    private final RefreshSesionRepository sesiones;
    private final PasswordEncoder passwordEncoder;
    private final JwtEncoder jwtEncoder;
    private final String issuer;

    public LoginService(UsuarioRepository usuarios,
                        RefreshSesionRepository sesiones,
                        PasswordEncoder passwordEncoder,
                        JwtEncoder jwtEncoder,
                        @Value("${jwt.issuer:huertohogar-usuarios}") String issuer) {
        this.usuarios = usuarios;
        this.sesiones = sesiones;
        this.passwordEncoder = passwordEncoder;
        this.jwtEncoder = jwtEncoder;
        this.issuer = issuer;
    }

    @Transactional
    public LoginResponse ingresar(LoginRequest request) {
        String email = request.email().strip().toLowerCase(Locale.ROOT);
        Usuario usuario = usuarios.findEmailBloqueado(email)
            .orElseThrow(LoginService::credencialesIncorrectas);
        if (!usuario.isActivo() || !passwordEncoder.matches(request.contrasena(), usuario.getContrasenaHash())) {
            throw credencialesIncorrectas();
        }
        return emitir(usuario, Instant.now());
    }

    @Transactional
    public LoginResponse renovar(RefreshRequest request) {
        Instant now = Instant.now();
        // Orden de locks: usuario antes que refresh; coincide con la revocacion administrativa.
        String tokenHash = hash(request.refreshToken());
        Long usuarioId = sesiones.findUsuarioIdPorHash(tokenHash)
            .orElseThrow(LoginService::credencialesIncorrectas);
        Usuario usuario = usuarios.findIdBloqueado(usuarioId)
            .orElseThrow(LoginService::credencialesIncorrectas);
        if (!usuario.isActivo()) throw credencialesIncorrectas();
        RefreshSesion anterior = sesiones.findPorHashBloqueada(tokenHash)
            .orElseThrow(LoginService::credencialesIncorrectas);
        if (!usuarioId.equals(anterior.getUsuarioId()) || !anterior.getExpiraEn().isAfter(now)) {
            throw credencialesIncorrectas();
        }

        // Solo un intento puede consumir el token anterior.
        sesiones.delete(anterior);
        sesiones.flush();
        return emitir(usuario, now);
    }

    @Transactional
    public void revocar(RefreshRequest request) {
        // Respuesta idempotente: no revelar si existía ese token.
        sesiones.findPorHashBloqueada(hash(request.refreshToken()))
            .ifPresent(sesiones::delete);
    }

    private LoginResponse emitir(Usuario usuario, Instant now) {
        JwtClaimsSet claims = JwtClaimsSet.builder()
            .issuer(issuer)
            .subject(usuario.getIdUsuario().toString())
            .issuedAt(now)
            .expiresAt(now.plusSeconds(EXPIRACION_SEGUNDOS))
            .claim("rol", usuario.getRolUsuario().name())
            .claim("ver", usuario.getVersionSeguridad())
            .build();
        String jwt = jwtEncoder.encode(JwtEncoderParameters.from(
            JwsHeader.with(MacAlgorithm.HS256).build(), claims)).getTokenValue();

        byte[] secret = new byte[32];
        RANDOM.nextBytes(secret);
        String refresh = Base64.getUrlEncoder().withoutPadding().encodeToString(secret);
        sesiones.saveAndFlush(new RefreshSesion(hash(refresh), usuario.getIdUsuario(),
            now.plusSeconds(REFRESH_EXPIRACION_SEGUNDOS)));
        return new LoginResponse(jwt, "Bearer", EXPIRACION_SEGUNDOS,
            usuario.getIdUsuario(), usuario.getRolUsuario().name(),
            refresh, REFRESH_EXPIRACION_SEGUNDOS);
    }

    private static String hash(String value) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256")
                .digest(value.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 no disponible", e);
        }
    }

    private static ResponseStatusException credencialesIncorrectas() {
        return new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Credenciales o sesion incorrecta");
    }
}
