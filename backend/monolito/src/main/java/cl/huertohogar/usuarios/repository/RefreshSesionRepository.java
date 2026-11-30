package cl.huertohogar.usuarios.repository;

import cl.huertohogar.usuarios.model.RefreshSesion;
import jakarta.persistence.LockModeType;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface RefreshSesionRepository extends JpaRepository<RefreshSesion, Long> {
    @Query("select s.usuarioId from RefreshSesion s where s.tokenHash = :hash")
    Optional<Long> findUsuarioIdPorHash(@Param("hash") String hash);

    @Modifying
    @Query("delete from RefreshSesion s where s.usuarioId = :id")
    int revocarPorUsuario(@Param("id") Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select s from RefreshSesion s where s.tokenHash = :hash")
    Optional<RefreshSesion> findPorHashBloqueada(@Param("hash") String hash);
}
