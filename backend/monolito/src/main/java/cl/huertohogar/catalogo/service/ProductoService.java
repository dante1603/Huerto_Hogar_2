package cl.huertohogar.catalogo.service;

import cl.huertohogar.catalogo.dto.ProductoMutationRequest;
import cl.huertohogar.catalogo.model.Producto;
import cl.huertohogar.pedidos.repository.LineaPedidoRepository;
import cl.huertohogar.catalogo.repository.ProductoRepository;
import java.util.List;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class ProductoService {
    private final ProductoRepository repository;
    private final LineaPedidoRepository lineasPedido;

    public ProductoService(ProductoRepository repository,
                           LineaPedidoRepository lineasPedido) {
        this.repository = repository;
        this.lineasPedido = lineasPedido;
    }

    @Transactional(readOnly = true)
    public List<Producto> listar() {
        return repository.findAllByOrderByIdAsc();
    }

    @Transactional(readOnly = true)
    public Producto obtener(Long id) {
        return repository.findById(id).orElseThrow(ProductoService::noEncontrado);
    }

    @Transactional
    public Producto crear(ProductoMutationRequest request) {
        String sku = request.sku().strip();
        if (repository.existsBySku(sku)) throw skuDuplicado();
        Producto producto = new Producto(sku, request.nombre().strip(),
            (request.descripcion() == null ? "" : request.descripcion().strip()), request.precio(), request.stock(),
            request.origen().strip(), request.categoria().strip(), request.unidad().strip(), request.stockCritico());
        try {
            return repository.saveAndFlush(producto);
        } catch (DataIntegrityViolationException ex) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                "No se pudo crear el producto: datos duplicados", ex);
        }
    }

    @Transactional
    public Producto actualizar(Long id, ProductoMutationRequest request) {
        Producto producto = repository.findPorIdParaReserva(id)
            .orElseThrow(ProductoService::noEncontrado);
        String sku = request.sku().strip();
        if (repository.existsBySkuAndIdNot(sku, id)) throw skuDuplicado();
        producto.actualizar(sku, request.nombre().strip(), (request.descripcion() == null ? "" : request.descripcion().strip()),
            request.precio(), request.stock(), request.origen().strip(), request.categoria().strip(), request.unidad().strip(), request.stockCritico());
        try {
            return repository.saveAndFlush(producto);
        } catch (DataIntegrityViolationException ex) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                "No se pudo actualizar el producto: datos duplicados", ex);
        }
    }

    @Transactional
    public void eliminar(Long id) {
        // Mismo bloqueo que una reserva; conserva historial e idempotencia.
        Producto producto = repository.findPorIdParaReserva(id)
            .orElseThrow(ProductoService::noEncontrado);
        if (lineasPedido.existsByProductoId(id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                "El producto tiene pedidos históricos");
        }
        repository.delete(producto);
        repository.flush();
    }

    private static ResponseStatusException skuDuplicado() {
        return new ResponseStatusException(HttpStatus.CONFLICT, "Ya existe un producto con ese SKU");
    }

    private static ResponseStatusException noEncontrado() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Producto no encontrado");
    }
}
