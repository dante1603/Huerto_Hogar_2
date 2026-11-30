package cl.huertohogar.catalogo.config;

import cl.huertohogar.catalogo.model.Producto;
import cl.huertohogar.catalogo.repository.ProductoRepository;
import java.math.BigDecimal;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;

@Configuration
@Profile("demo & !lab-seed")
public class DemoCatalogo {
    @Bean
    CommandLineRunner productosDeEjemplo(ProductoRepository repository) {
        return args -> seed(repository);
    }
    static void seed(ProductoRepository repository) {
            if (repository.count() != 0) return;
            repository.save(new Producto("FR001", "Manzanas Fuji", "Manzanas rojas de campo", new BigDecimal("1200"), 150, "Valle del Maule", "Frutas Frescas", "kg", 5));
            repository.save(new Producto("FR002", "Naranjas Valencia", "Naranjas frescas", new BigDecimal("1000"), 200, "No informado", "Frutas Frescas", "kg", 5));
            repository.save(new Producto("FR003", "Plátanos Cavendish", "Plátanos frescos", new BigDecimal("800"), 250, "No informado", "Frutas Frescas", "kg", 5));
            repository.save(new Producto("VR001", "Zanahorias Orgánicas", "Zanahorias frescas", new BigDecimal("900"), 100, "Región de O'Higgins", "Verduras Orgánicas", "kg", 5));
            repository.save(new Producto("VR002", "Espinacas Frescas", "Bolsa de 500 g", new BigDecimal("700"), 80, "No informado", "Verduras Orgánicas", "bolsa 500 g", 5));
            repository.save(new Producto("VR003", "Pimientos Tricolores", "Pimientos frescos", new BigDecimal("1500"), 120, "No informado", "Verduras Orgánicas", "kg", 5));
            repository.save(new Producto("PO001", "Miel Orgánica", "Frasco de 500 g", new BigDecimal("5000"), 50, "No informado", "Productos Orgánicos", "frasco 500 g", 5));
    }
}
