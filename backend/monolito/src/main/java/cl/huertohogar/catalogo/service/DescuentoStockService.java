package cl.huertohogar.catalogo.service;

import cl.huertohogar.catalogo.repository.ProductoRepository;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/** Descuento local y snapshot. Debe compartir la transacción de compra. */
@Service
public class DescuentoStockService {
    private final ProductoRepository productos;
    public DescuentoStockService(ProductoRepository productos) { this.productos=productos; }
    public record Item(Long productoId,Integer cantidad) {}
    public record Linea(Long productoId,String nombreProducto,Integer cantidad,
                        BigDecimal precioUnitario,BigDecimal subtotal) {}
    public record Compra(List<Linea> lineas,BigDecimal total) {}
    @Transactional(propagation=Propagation.MANDATORY)
    public Compra descontar(List<Item> items) {
        var lineas=new ArrayList<Linea>();
        BigDecimal total=BigDecimal.ZERO;
        for(var item:items.stream().sorted(java.util.Comparator.comparing(Item::productoId)).toList()) {
            var producto=productos.findPorIdParaReserva(item.productoId()).orElseThrow(
                ()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Producto inexistente"));
            if(item.cantidad()<=0 || producto.getStock()<item.cantidad())
                throw new ResponseStatusException(HttpStatus.CONFLICT,"Stock insuficiente");
            var subtotal=producto.getPrecio().multiply(BigDecimal.valueOf(item.cantidad()));
            producto.reservar(item.cantidad());
            lineas.add(new Linea(producto.getId(),producto.getNombre(),item.cantidad(),producto.getPrecio(),subtotal));
            total=total.add(subtotal);
        }
        if(total.precision()>14)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Total excede el límite");
        return new Compra(List.copyOf(lineas),total);
    }
}
