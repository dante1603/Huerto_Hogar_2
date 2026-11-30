package cl.huertohogar.pedidos.model;
import cl.huertohogar.catalogo.service.DescuentoStockService.Compra;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name="pedido",uniqueConstraints=@UniqueConstraint(
  name="uk_pedido_cliente_intento",columnNames={"cliente_id","clave_idempotencia"}))
public class Pedido {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
    @Column(name="cliente_id",nullable=false,updatable=false) private Long clienteId;
    @Column(name="clave_idempotencia",nullable=false,length=36,updatable=false) private String claveIdempotencia;
    @Column(name="huella_solicitud",nullable=false,length=64,updatable=false) private String huellaSolicitud;
    @Column(name="direccion_entrega",nullable=false,length=240,updatable=false) private String direccionEntrega;
    @Enumerated(EnumType.STRING) @Column(nullable=false,length=20) private EstadoPedido estado=EstadoPedido.PENDIENTE;
    @Column(nullable=false,precision=14,scale=0) private BigDecimal total=BigDecimal.ZERO;
    @Column(name="creado_en",nullable=false,updatable=false) private Instant creadoEn;
    @OneToMany(mappedBy="pedido",cascade=CascadeType.ALL,orphanRemoval=true,fetch=FetchType.LAZY)
    @OrderBy("productoId ASC")
    private List<LineaPedido> lineas=new ArrayList<>();
    protected Pedido() {}
    public Pedido(Long clienteId,String clave,String huella,String destino,Compra compra) {
        this.clienteId=clienteId;claveIdempotencia=clave;
        huellaSolicitud=huella;direccionEntrega=destino;creadoEn=Instant.now();
        for(var linea:compra.lineas()) lineas.add(new LineaPedido(this,linea));
        total=compra.total();
    }
    public Long getId() {return id;}
    public Long getClienteId() {return clienteId;}
    public String getClaveIdempotencia() {return claveIdempotencia;}
    public String getHuellaSolicitud() {return huellaSolicitud;}
    public String getDireccionEntrega() {return direccionEntrega;}
    public EstadoPedido getEstado() {return estado;}
    public BigDecimal getTotal() {return total;}
    public Instant getCreadoEn() {return creadoEn;}
    public List<LineaPedido> getLineas() {return lineas;}
}