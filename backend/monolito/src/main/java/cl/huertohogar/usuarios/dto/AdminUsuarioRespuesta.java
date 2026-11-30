package cl.huertohogar.usuarios.dto;

import cl.huertohogar.usuarios.model.RolUsuario;
import cl.huertohogar.usuarios.model.Usuario;

// Solo API administrativa. No devuelve RUT ni hash ni tokens.
public record AdminUsuarioRespuesta(Long idUsuario, String nombreUsuario,
    String emailUsuario, String direccionUsuario, RolUsuario rolUsuario, boolean activo) {
    public static AdminUsuarioRespuesta desde(Usuario u) {
        return new AdminUsuarioRespuesta(u.getIdUsuario(), u.getNombreUsuario(),
            u.getEmailUsuario(), u.getDireccionUsuario(), u.getRolUsuario(), u.isActivo());
    }
}
