package cl.huertohogar.catalogo.config;

import cl.huertohogar.catalogo.repository.ProductoRepository;
import cl.huertohogar.usuarios.dto.CrearUsuarioRequest;
import cl.huertohogar.usuarios.model.RolUsuario;
import cl.huertohogar.usuarios.repository.UsuarioRepository;
import cl.huertohogar.usuarios.service.UsuarioService;
import jakarta.validation.Validator;
import java.nio.charset.StandardCharsets;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnNotWebApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

/** Provisión inicial offline y explícita. Nunca expone un endpoint ni una clave fija. */
@Configuration
@Profile("bootstrap-admin & !demo & !lab-seed")
@ConditionalOnNotWebApplication
public class BootstrapAdmin {
    @Bean
    CommandLineRunner provisionarAdministrador(ProductoRepository productos, UsuarioRepository usuarios,
            UsuarioService registro, Validator validator, PlatformTransactionManager manager,
            @Value("${spring.datasource.url}") String db,
            @Value("${MONOLITO_BOOTSTRAP_CONFIRM:}") String confirm,
            @Value("${MONOLITO_ADMIN_NAME:}") String nombre,
            @Value("${MONOLITO_ADMIN_RUT:}") String rut,
            @Value("${MONOLITO_ADMIN_EMAIL:}") String email,
            @Value("${MONOLITO_ADMIN_ADDRESS:}") String direccion,
            @Value("${MONOLITO_ADMIN_PASSWORD:}") String password) {
        return args -> {
            if (!"INITIALIZE_EMPTY_MONOLITH".equals(confirm)
                    || !db.matches("jdbc:mysql://[A-Za-z0-9.-]+:[0-9]+/huertohogar_monolito(?:\\?.*)?"))
                throw new IllegalStateException("Inicialización explícita de esquema monolítico MySQL requerida");
            var req=new CrearUsuarioRequest(nombre,rut,direccion,email,password);
            if (!validator.validate(req).isEmpty() || password.getBytes(StandardCharsets.UTF_8).length<12
                    || password.getBytes(StandardCharsets.UTF_8).length>72)
                throw new IllegalStateException("Datos del administrador inicial inválidos");
            new TransactionTemplate(manager).executeWithoutResult(status -> {
                if (usuarios.count()!=0 || productos.count()!=0)
                    throw new IllegalStateException("Inicialización solo permitida en base vacía");
                var creado=registro.registrar(req);
                var admin=usuarios.findIdBloqueado(creado.idUsuario()).orElseThrow();
                admin.setRolUsuario(RolUsuario.ADMINISTRADOR);
                usuarios.saveAndFlush(admin);
                DemoCatalogo.seed(productos);
            });
            System.out.println("Bootstrap inicial completado (sin credenciales en salida)");
        };
    }
}
