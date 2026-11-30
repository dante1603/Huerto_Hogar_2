package cl.huertohogar;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
@SpringBootApplication
public class HuertoHogarApplication {
    public static void main(String[] args) {
        var context=SpringApplication.run(HuertoHogarApplication.class, args);
        if (java.util.Arrays.asList(context.getEnvironment().getActiveProfiles()).contains("bootstrap-admin")) {
            System.exit(SpringApplication.exit(context));
        }
    }
}
