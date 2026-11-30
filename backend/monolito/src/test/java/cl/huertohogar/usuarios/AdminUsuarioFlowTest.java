package cl.huertohogar.usuarios;

import cl.huertohogar.usuarios.model.RolUsuario;
import cl.huertohogar.usuarios.model.Usuario;
import cl.huertohogar.usuarios.repository.UsuarioRepository;
import cl.huertohogar.usuarios.repository.RefreshSesionRepository;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties={"jwt.secret-base64=AQIDBAUGBwgJCgsMDQ4PEBESExQVFhcYGRobHB0eHyA=", "spring.datasource.url=jdbc:h2:mem:mono_admin;MODE=MySQL;DB_CLOSE_DELAY=-1"})
@AutoConfigureMockMvc
@ActiveProfiles("demo")
class AdminUsuarioFlowTest {
    static final String BASE="/api/v1/admin/usuarios";
    @Autowired MockMvc mvc;
    @Autowired UsuarioRepository usuarios;
    @Autowired RefreshSesionRepository sesiones;
    @Autowired PasswordEncoder encoder;
    Long admin, cliente, vendedor;

    @BeforeEach
    void preparar() {
        sesiones.deleteAll(); usuarios.deleteAll();
        admin=fixture("admin@example.invalid","12345678-5",RolUsuario.ADMINISTRADOR);
        cliente=fixture("cliente@example.invalid","11111111-1",RolUsuario.CLIENTE);
        vendedor=fixture("vendedor@example.invalid","22222222-2",RolUsuario.VENDEDOR);
    }
    Long fixture(String email,String rut,RolUsuario rol) {
        Usuario u=new Usuario();
        u.setNombreUsuario("Fixture"); u.setRutUsuario(rut); u.setDireccionUsuario("Prueba");
        u.setEmailUsuario(email); u.setContrasenaHash(encoder.encode("ClaveSegura123!"));
        u.setRolUsuario(rol);
        return usuarios.saveAndFlush(u).getIdUsuario();
    }
    String login(String email) throws Exception {
        return mvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
            .content("{\"email\":\""+email+"\",\"contrasena\":\"ClaveSegura123!\"}"))
            .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
    }
    String token(String email) throws Exception { return "Bearer "+JsonPath.<String>read(login(email),"$.accessToken"); }
    String cambio(String email,String rol,boolean activo) {
        return "{\"nombreUsuario\":\"Editado\",\"emailUsuario\":\""+email+"\",\"direccionUsuario\":\"Prueba\",\"rolUsuario\":\""+rol+"\",\"activo\":"+activo+"}";
    }

    @Test void soloAdminYNoExponeCredenciales() throws Exception {
        mvc.perform(get(BASE)).andExpect(status().isUnauthorized());
        for(String email:new String[]{"cliente@example.invalid","vendedor@example.invalid"}) {
            String bearer=token(email);
            mvc.perform(get(BASE).header("Authorization",bearer)).andExpect(status().isForbidden());
            mvc.perform(post(BASE).header("Authorization",bearer).contentType(MediaType.APPLICATION_JSON).content("{}")).andExpect(status().isForbidden());
            mvc.perform(put(BASE+"/"+cliente).header("Authorization",bearer).contentType(MediaType.APPLICATION_JSON).content("{}")).andExpect(status().isForbidden());
            mvc.perform(delete(BASE+"/"+cliente).header("Authorization",bearer)).andExpect(status().isForbidden());
        }
        mvc.perform(get(BASE).header("Authorization",token("admin@example.invalid")))
            .andExpect(status().isOk()).andExpect(jsonPath("$[0].activo").value(true))
            .andExpect(jsonPath("$[0].contrasenaHash").doesNotExist()).andExpect(jsonPath("$[0].rutUsuario").doesNotExist());
    }

    @Test void creaEditaDesactivaYReactiva() throws Exception {
        String bearer=token("admin@example.invalid");
        String body="{\"usuario\":{\"nombreUsuario\":\"Nuevo\",\"rutUsuario\":\"33333333-3\",\"direccionUsuario\":\"Prueba\",\"emailUsuario\":\"nuevo@example.invalid\",\"contrasena\":\"ClaveSegura123!\"},\"rolUsuario\":\"VENDEDOR\"}";
        String response=mvc.perform(post(BASE).header("Authorization",bearer).contentType(MediaType.APPLICATION_JSON).content(body))
            .andExpect(status().isCreated()).andExpect(jsonPath("$.rolUsuario").value("VENDEDOR")).andReturn().getResponse().getContentAsString();
        Number id=JsonPath.read(response,"$.idUsuario");
        mvc.perform(get(BASE+"/"+id).header("Authorization",bearer)).andExpect(status().isOk());
        mvc.perform(put(BASE+"/"+id).header("Authorization",bearer).contentType(MediaType.APPLICATION_JSON).content(cambio("nuevo@example.invalid","CLIENTE",true)))
            .andExpect(status().isOk()).andExpect(jsonPath("$.rolUsuario").value("CLIENTE"));
        mvc.perform(delete(BASE+"/"+id).header("Authorization",bearer)).andExpect(status().isNoContent());
        mvc.perform(get(BASE+"/"+id).header("Authorization",bearer)).andExpect(status().isOk()).andExpect(jsonPath("$.activo").value(false));
        mvc.perform(put(BASE+"/"+id).header("Authorization",bearer).contentType(MediaType.APPLICATION_JSON).content(cambio("nuevo@example.invalid","CLIENTE",true)))
            .andExpect(status().isOk()).andExpect(jsonPath("$.activo").value(true));
    }

    @Test void desactivacionRevocaRefreshYNiegaLogin() throws Exception {
        String old=login("cliente@example.invalid");
        String refresh=JsonPath.read(old,"$.refreshToken");
        String bearer=token("admin@example.invalid");
        mvc.perform(delete(BASE+"/"+cliente).header("Authorization",bearer)).andExpect(status().isNoContent());
        mvc.perform(post("/api/v1/auth/refresh").contentType(MediaType.APPLICATION_JSON).content("{\"refreshToken\":\""+refresh+"\"}")).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON).content("{\"email\":\"cliente@example.invalid\",\"contrasena\":\"ClaveSegura123!\"}")).andExpect(status().isUnauthorized());
    }

    @Test void perfilNiegaJwtPrevioInclusoTrasReactivar() throws Exception {
        String old=token("cliente@example.invalid");
        String adminToken=token("admin@example.invalid");
        String check="/api/v1/usuarios/"+cliente;
        mvc.perform(get(check)).andExpect(status().isUnauthorized());
        mvc.perform(get(check).header("Authorization",old)).andExpect(status().isOk());
        mvc.perform(get(check).header("Authorization","Bearer invalido")).andExpect(status().isUnauthorized());
        mvc.perform(delete(BASE+"/"+cliente).header("Authorization",adminToken)).andExpect(status().isNoContent());
        mvc.perform(get(check).header("Authorization",old)).andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/usuarios/"+cliente).header("Authorization",old)).andExpect(status().isForbidden());
        mvc.perform(put(BASE+"/"+cliente).header("Authorization",adminToken).contentType(MediaType.APPLICATION_JSON)
            .content(cambio("cliente@example.invalid","CLIENTE",true))).andExpect(status().isOk());
        mvc.perform(get(check).header("Authorization",old)).andExpect(status().isForbidden());
        mvc.perform(get(check).header("Authorization",token("cliente@example.invalid"))).andExpect(status().isOk());
    }

    @Test void cambioRolRevocaRefreshYJwtAnterior() throws Exception {
        String prior=login("vendedor@example.invalid");
        String old="Bearer "+JsonPath.<String>read(prior,"$.accessToken");
        String refresh=JsonPath.read(prior,"$.refreshToken");
        mvc.perform(put(BASE+"/"+vendedor).header("Authorization",token("admin@example.invalid")).contentType(MediaType.APPLICATION_JSON)
            .content(cambio("vendedor@example.invalid","CLIENTE",true))).andExpect(status().isOk());
        mvc.perform(get("/api/v1/usuarios/"+vendedor).header("Authorization",old)).andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/auth/refresh").contentType(MediaType.APPLICATION_JSON)
            .content("{\"refreshToken\":\""+refresh+"\"}")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/v1/usuarios/"+vendedor).header("Authorization",token("vendedor@example.invalid"))).andExpect(status().isOk());
    }

    @Test void evitaAutoBloqueoYAdminRevocadoNoAdministra() throws Exception {
        String bearer=token("admin@example.invalid");
        mvc.perform(delete(BASE+"/"+admin).header("Authorization",bearer)).andExpect(status().isConflict());
        mvc.perform(put(BASE+"/"+admin).header("Authorization",bearer).contentType(MediaType.APPLICATION_JSON).content(cambio("admin@example.invalid","CLIENTE",true))).andExpect(status().isConflict());
        Usuario u=usuarios.findById(admin).orElseThrow(); u.setRolUsuario(RolUsuario.CLIENTE); usuarios.saveAndFlush(u);
        mvc.perform(get(BASE).header("Authorization",bearer)).andExpect(status().isForbidden());
    }
}
