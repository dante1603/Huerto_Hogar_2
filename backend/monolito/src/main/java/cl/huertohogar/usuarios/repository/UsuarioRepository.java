package cl.huertohogar.usuarios.repository;

import cl.huertohogar.usuarios.model.Usuario;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.List;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface UsuarioRepository extends JpaRepository<Usuario, Long> {
    Optional<Usuario> findByEmailUsuarioIgnoreCase(String emailUsuario);
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select u from Usuario u where lower(u.emailUsuario) = lower(:email)")
    Optional<Usuario> findEmailBloqueado(@Param("email") String email);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select u from Usuario u where u.idUsuario = :id")
    Optional<Usuario> findIdBloqueado(@Param("id") Long id);

    List<Usuario> findAllByOrderByIdUsuarioAsc();
    boolean existsByRutUsuario(String rutUsuario);
    boolean existsByEmailUsuarioIgnoreCase(String emailUsuario);
}
