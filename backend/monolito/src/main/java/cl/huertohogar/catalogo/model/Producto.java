package cl.huertohogar.catalogo.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.math.BigDecimal;

@Entity
@Table(name = "producto", uniqueConstraints = {
    @UniqueConstraint(name = "uk_producto_sku", columnNames = "sku")
})
public class Producto {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "sku", nullable = false, length = 40)
    private String sku;

    @Column(name = "nombre", nullable = false, length = 120)
    private String nombre;

    @Column(name = "descripcion", nullable = false, length = 500)
    private String descripcion;

    @Column(name = "precio", nullable = false, precision = 12, scale = 0)
    private BigDecimal precio;

    @Column(name = "stock", nullable = false)
    private Integer stock;

    @Column(name = "origen", nullable = false, length = 60)
    private String origen;

    @Column(name = "categoria", nullable = false, length = 40)
    private String categoria;
    @Column(name = "unidad", nullable = false, length = 40)
    private String unidad;
    @Column(name = "stock_critico", nullable = false)
    private Integer stockCritico;

    protected Producto() { }

    public Producto(String sku, String nombre, String descripcion,
                    BigDecimal precio, Integer stock, String origen, String categoria, String unidad, Integer stockCritico) {
        this.sku = sku;
        this.nombre = nombre;
        this.descripcion = descripcion;
        this.precio = precio;
        this.stock = stock;
        this.origen = origen;
        this.categoria = categoria;
        this.unidad = unidad;
        this.stockCritico = stockCritico;
    }

    public void actualizar(String sku, String nombre, String descripcion,
                           BigDecimal precio, int stock, String origen, String categoria, String unidad, Integer stockCritico) {
        this.sku = sku;
        this.nombre = nombre;
        this.descripcion = descripcion;
        this.precio = precio;
        this.stock = stock;
        this.origen = origen;
        this.categoria = categoria;
        this.unidad = unidad;
        this.stockCritico = stockCritico;
    }

    public void reservar(int cantidad) {
        if (cantidad <= 0 || stock < cantidad) {
            throw new IllegalArgumentException("Reserva invalida");
        }
        this.stock -= cantidad;
    }

    public Long getId() { return id; }
    public String getSku() { return sku; }
    public String getNombre() { return nombre; }
    public String getDescripcion() { return descripcion; }
    public BigDecimal getPrecio() { return precio; }
    public Integer getStock() { return stock; }
    public String getOrigen() { return origen; }
    public String getCategoria() { return categoria; }
    public String getUnidad() { return unidad; }
    public Integer getStockCritico() { return stockCritico; }
}
