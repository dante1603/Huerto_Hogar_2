package cl.huertohogar.catalogo.config;
import cl.huertohogar.catalogo.repository.ProductoRepository;
import cl.huertohogar.usuarios.model.RolUsuario;
import cl.huertohogar.usuarios.model.Usuario;
import cl.huertohogar.usuarios.repository.UsuarioRepository;
import cl.huertohogar.usuarios.service.RutChileno;
import java.nio.charset.StandardCharsets;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

@Configuration
@Profile("lab-seed")
public class LabSeed {
    @Bean
    CommandLineRunner seedLaboratorio(ProductoRepository productos,UsuarioRepository usuarios,
        PasswordEncoder encoder,PlatformTransactionManager manager,
        @Value("${spring.datasource.url}") String url,
        @Value("${server.address:}") String address,
        @Value("${monolito.lab.password:}") String password,
        @Value("${monolito.lab.run:}") String run) {
        return args -> {
            if(!"127.0.0.1".equals(address) ||
                !(url.matches("jdbc:mysql://127\\.0\\.0\\.1:[0-9]+/huertohogar_monolito") ||
                  url.startsWith("jdbc:h2:mem:huertohogar_monolito;")))
                throw new IllegalStateException("lab-seed requiere base monolítica local y loopback");
            if(!run.matches("[0-9a-f]{8}") || password.getBytes(StandardCharsets.UTF_8).length<12 ||
                password.getBytes(StandardCharsets.UTF_8).length>72)
                throw new IllegalStateException("Definir MONOLITO_LAB_RUN y password sintético de 12-72 bytes");
            new TransactionTemplate(manager).executeWithoutResult(status -> {
                if(usuarios.count()!=0 || productos.count()!=0)
                    throw new IllegalStateException("lab-seed requiere base vacía; reiniciar sin este perfil");
                DemoCatalogo.seed(productos);
                crear(usuarios,encoder,run,password,"cliente",RolUsuario.CLIENTE,11000001);
                crear(usuarios,encoder,run,password,"vendedor",RolUsuario.VENDEDOR,11000002);
                crear(usuarios,encoder,run,password,"admin",RolUsuario.ADMINISTRADOR,11000003);
            });
        };
    }
    private static void crear(UsuarioRepository repo,PasswordEncoder encoder,String run,String password,
        String name,RolUsuario role,int numero) {
        String digits=Integer.toString(numero);
        int sum=0,factor=2;
        for(int i=digits.length()-1;i>=0;i--){sum+=(digits.charAt(i)-'0')*factor;factor=factor==7?2:factor+1;}
        int dv=11-sum%11;
        String rut=digits+"-"+(dv==11?"0":dv==10?"K":Integer.toString(dv));
        var u=new Usuario();
        u.setNombreUsuario("Laboratorio "+name);
        u.setRutUsuario(RutChileno.normalizarYValidar(rut));
        u.setEmailUsuario(name+"."+run+"@huertohogar.test");
        u.setDireccionUsuario("Dirección sintética");
        u.setRolUsuario(role);
        u.setContrasenaHash(encoder.encode(password));
        repo.saveAndFlush(u);
    }
}
