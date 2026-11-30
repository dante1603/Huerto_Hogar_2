package cl.huertohogar;
import com.jayway.jsonpath.JsonPath;
import java.util.UUID;
import cl.huertohogar.pedidos.repository.PedidoRepository;
import static org.junit.jupiter.api.Assertions.assertEquals;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties={"jwt.secret-base64=AQIDBAUGBwgJCgsMDQ4PEBESExQVFhcYGRobHB0eHyA=", "spring.datasource.url=jdbc:h2:mem:mono_checkout;MODE=MySQL;DB_CLOSE_DELAY=-1"})
@AutoConfigureMockMvc
@ActiveProfiles("demo")
class MonolitoFlowTest {
    @Autowired MockMvc mvc;
    @Autowired PedidoRepository pedidos;
    @Test void compraCompletaYReintento() throws Exception {
        mvc.perform(post("/api/v1/usuarios").contentType(MediaType.APPLICATION_JSON)
            .content("""
                {"nombreUsuario":"Cliente Prueba","rutUsuario":"12345678-5","direccionUsuario":"Santiago","emailUsuario":"cliente@example.com","contrasena":"ClaveSegura123!"}
                """)).andExpect(status().isCreated());
        String login=mvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
            .content("""
                {"email":"cliente@example.com","contrasena":"ClaveSegura123!"}
                """)).andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        String bearer="Bearer "+JsonPath.<String>read(login,"$.accessToken");
        String catalogo=mvc.perform(get("/api/v1/productos")).andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        Number producto=JsonPath.read(catalogo,"$[0].id");
        Number stock=JsonPath.read(catalogo,"$[0].stock");
        String payload="{\"direccionEntrega\":\"Santiago\",\"productos\":[{\"productoId\":"+producto+",\"cantidad\":2}]}";
        String key=UUID.randomUUID().toString();
        long pedidosAntes=pedidos.count();
        Number segundo=JsonPath.read(catalogo,"$[1].id");
        Number stockSegundo=JsonPath.read(catalogo,"$[1].stock");
        String excesivo="{\"direccionEntrega\":\"Santiago\",\"productos\":[{\"productoId\":"+producto+",\"cantidad\":2},{\"productoId\":"+segundo+",\"cantidad\":"+(stockSegundo.intValue()+1)+"}]}";
        mvc.perform(post("/api/v1/pedidos").header("Authorization",bearer).header("Idempotency-Key",key)
            .contentType(MediaType.APPLICATION_JSON).content(excesivo)).andExpect(status().isConflict());
        assertEquals(pedidosAntes,pedidos.count());
        mvc.perform(get("/api/v1/productos/"+producto)).andExpect(status().isOk()).andExpect(jsonPath("$.stock").value(stock.intValue()));
        // La transacción fallida no consume la clave; la misma clave ahora puede comprar.
        String pedido=mvc.perform(post("/api/v1/pedidos").header("Authorization",bearer)
            .header("Idempotency-Key",key).contentType(MediaType.APPLICATION_JSON).content(payload))
            .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        Number id=JsonPath.read(pedido,"$.id");
        mvc.perform(post("/api/v1/pedidos").header("Authorization",bearer).header("Idempotency-Key",key)
            .contentType(MediaType.APPLICATION_JSON).content(payload)).andExpect(status().isOk()).andExpect(jsonPath("$.id").value(id.intValue()));
        mvc.perform(get("/api/v1/productos/"+producto)).andExpect(status().isOk()).andExpect(jsonPath("$.stock").value(stock.intValue()-2));
        String boleta=mvc.perform(post("/api/v1/boletas").header("Authorization",bearer)
            .contentType(MediaType.APPLICATION_JSON).content("{\"pedidoId\":"+id+"}"))
            .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        Number idBoleta=JsonPath.read(boleta,"$.id");
        mvc.perform(post("/api/v1/detalles-boleta").header("Authorization",bearer).contentType(MediaType.APPLICATION_JSON)
            .content("{\"boletaId\":"+idBoleta+"}")).andExpect(status().isCreated());
        mvc.perform(get("/api/v1/detalles-boleta/boleta/"+idBoleta).header("Authorization",bearer)).andExpect(status().isOk());
        mvc.perform(get("/api/v1/admin/usuarios").header("Authorization",bearer)).andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/pedidos/mios")).andExpect(status().isUnauthorized());
        mvc.perform(get("/v3/api-docs")).andExpect(status().isOk());
    }
}
