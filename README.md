# Vid de Altura · Vinos de Catamarca

Simulador de e-commerce de una vinoteca boutique con vinos de Catamarca.
Proyecto final del curso de JavaScript.

**Demo online:** https://lou-aceved00.github.io/vid-de-altura/

## Qué se puede hacer

- Explorar el catálogo y filtrar por cepa, por bodega o con el buscador.
- Ver el detalle de cada vino: descripción, intensidad y maridaje.
- Agregar vinos al carrito, modificar cantidades (sin superar el stock) y quitarlos.
- Finalizar la compra con datos de envío, zona de entrega y medio de pago.
- Recibir la confirmación del pedido con su número.

El carrito, los pedidos y el stock vendido se guardan en `localStorage`,
así que se mantienen al recargar la página.

## Tecnologías

- HTML, CSS y JavaScript (módulos ES)
- [SweetAlert2](https://sweetalert2.github.io/) para avisos y confirmaciones
- `fetch` con `async/await` sobre archivos JSON locales

## Estructura

    vid-de-altura/
    ├── index.html
    ├── assets/
    │   ├── css/styles.css
    │   └── img/            # fotos y favicon
    ├── data/               # vinos.json, bodegas.json, checkout.json
    └── js/
        ├── api.js          # fetch de los JSON
        ├── carrito.js      # lógica del carrito y localStorage
        └── main.js         # DOM, eventos y render

## Cómo correrlo en local

Como usa módulos de JavaScript y `fetch`, **no funciona abriendo el
`index.html` con doble clic**. Hay que servirlo:

1. Abrir la carpeta en VS Code.
2. Instalar la extensión **Live Server**.
3. Clic derecho sobre `index.html` → *Open with Live Server*.

## Notas de la demo

- Es un simulador: no hay pagos reales ni backend.
- El stock vendido se guarda en el navegador. Para volver al estado
  inicial, usar **Restablecer demo** en el pie de página.
