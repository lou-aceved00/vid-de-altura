import { obtenerBodegas, obtenerOpcionesCheckout, obtenerVinos } from "./api.js";
import {
  agregarVino,
  calcularResumen,
  calcularTotal,
  contarUnidades,
  descontarStockVendido,
  detallarItems,
  eliminarVino,
  modificarCantidad,
  registrarPedido,
  restablecerTienda,
  sincronizarConCatalogo,
  vaciarCarrito,
} from "./carrito.js";

const RUTA_IMAGENES = "assets/img/";
const STOCK_BAJO = 5;
const NIVEL_MAXIMO_INTENSIDAD = 5;

const contenedorVinos = document.getElementById("contenedorVinos");
const buscador = document.getElementById("buscador");
const filtroCepa = document.getElementById("filtroCepa");
const filtroBodega = document.getElementById("filtroBodega");
const contadorResultados = document.getElementById("contadorResultados");
const modalDetalle = document.getElementById("modalDetalle");
const botonCarrito = document.getElementById("botonCarrito");
const contadorCarrito = document.getElementById("contadorCarrito");
const panelCarrito = document.getElementById("panelCarrito");
const fondoCarrito = document.getElementById("fondoCarrito");
const itemsCarrito = document.getElementById("itemsCarrito");
const pieCarrito = document.getElementById("pieCarrito");
const modalCheckout = document.getElementById("modalCheckout");
const piePagina = document.getElementById("piePagina");
const contenedorBodegas = document.getElementById("contenedorBodegas");

let catalogo = [];

/* ---------- Utilidades ---------- */

const formatearPrecio = (precio) => `$${precio.toLocaleString("es-AR")}`;

const crearPuntosIntensidad = (intensidad) =>
  Array.from({ length: NIVEL_MAXIMO_INTENSIDAD }, (_, indice) =>
    `<span class="puntos__punto ${indice < intensidad ? "puntos__punto--activo" : ""}"></span>`
  ).join("");

const obtenerValoresUnicos = (vinos, campo) =>
  [...new Set(vinos.map((vino) => vino[campo]))];

/* ---------- Render ---------- */

const crearAvisoStock = (stock) => {
  if (stock === 0) return '<span class="tarjeta__aviso">Agotado</span>';
  return stock <= STOCK_BAJO ? '<span class="tarjeta__aviso">Últimas unidades</span>' : "";
};

const crearTarjeta = ({ id, nombre, bodega, varietal, precio, imagen, stock, intensidad }) => `
  <article class="tarjeta">
    <button class="tarjeta__imagen" data-accion="detalle" data-id="${id}" aria-label="Ver detalle de ${nombre}">
      <img src="${RUTA_IMAGENES}${imagen}" alt="${nombre} de ${bodega}" loading="lazy">
      <span class="tarjeta__categoria">${varietal}</span>
      ${crearAvisoStock(stock)}
    </button>
    <div class="tarjeta__cuerpo">
      <p class="tarjeta__bodega">${bodega}</p>
      <h3 class="tarjeta__nombre">${nombre}</h3>
      <div class="puntos" title="Intensidad ${intensidad} de ${NIVEL_MAXIMO_INTENSIDAD}">
        ${crearPuntosIntensidad(intensidad)}
      </div>
      <div class="tarjeta__pie">
        <span class="tarjeta__precio">${formatearPrecio(precio)}</span>
        <button class="btn btn--solido btn--chico" data-accion="agregar" data-id="${id}" ${stock === 0 ? "disabled" : ""}>${stock === 0 ? "AGOTADO" : "AGREGAR"}</button>
      </div>
    </div>
  </article>
`;

const mostrarMensaje = (texto, conReintento = false) => {
  contenedorVinos.innerHTML = `
    <div class="mensaje">
      <p>${texto}</p>
      ${conReintento ? '<button class="btn btn--solido" data-accion="reintentar">REINTENTAR</button>' : ""}
    </div>
  `;
};

const renderizarCatalogo = (vinos) => {
  const cantidad = vinos.length;
  contadorResultados.textContent = `${cantidad} ${cantidad === 1 ? "vino" : "vinos"}`;

  cantidad === 0
    ? mostrarMensaje("No encontramos vinos con esos filtros.")
    : (contenedorVinos.innerHTML = vinos.map(crearTarjeta).join(""));
};

const cargarOpcionesFiltro = (selector, valores) => {
  valores.forEach((valor) => {
    selector.insertAdjacentHTML("beforeend", `<option value="${valor}">${valor}</option>`);
  });
};

/* ---------- Filtros ---------- */

const filtrarCatalogo = () => {
  const texto = buscador.value.trim().toLowerCase();
  const { value: cepaElegida } = filtroCepa;
  const { value: bodegaElegida } = filtroBodega;

  return catalogo.filter(({ nombre, bodega, cepa, varietal }) => {
    const coincideTexto = `${nombre} ${bodega} ${cepa}`.toLowerCase().includes(texto);
    const coincideCepa = cepaElegida === "todas" || varietal === cepaElegida;
    const coincideBodega = bodegaElegida === "todas" || bodega === bodegaElegida;

    return coincideTexto && coincideCepa && coincideBodega;
  });
};

const aplicarFiltros = () => renderizarCatalogo(filtrarCatalogo());

/* ---------- Modal de detalle ---------- */

const crearDetalle = ({ id, nombre, bodega, cepa, categoria, descripcion, maridaje, precio, imagen, stock, intensidad }) => `
  <div class="modal__contenido" role="dialog" aria-modal="true" aria-label="Detalle de ${nombre}">
    <button class="modal__cerrar" data-accion="cerrar" aria-label="Cerrar">&times;</button>
    <img class="modal__imagen" src="${RUTA_IMAGENES}${imagen}" alt="${nombre} de ${bodega}">
    <div class="modal__info">
      <p class="etiqueta">${bodega} · ${categoria}</p>
      <h2 class="modal__titulo">${nombre}</h2>
      <p class="modal__cepa">${cepa}</p>
      <div class="puntos puntos--rotulado">
        <span>INTENSIDAD</span>${crearPuntosIntensidad(intensidad)}
      </div>
      <p class="modal__texto">${descripcion}</p>
      <h4 class="modal__subtitulo">MARIDAJE</h4>
      <p class="modal__texto">${maridaje}</p>
      <p class="modal__precio">${formatearPrecio(precio)}</p>
      <button class="btn btn--solido" data-accion="agregar" data-id="${id}" ${stock === 0 ? "disabled" : ""}>${stock === 0 ? "AGOTADO" : "AGREGAR AL CARRITO"}</button>
    </div>
  </div>
`;

const abrirDetalle = (idVino) => {
  const vinoElegido = catalogo.find(({ id }) => id === idVino);
  if (!vinoElegido) return;

  modalDetalle.innerHTML = crearDetalle(vinoElegido);
  modalDetalle.hidden = false;
  document.body.classList.add("sin-scroll");
};

const cerrarDetalle = () => {
  modalDetalle.hidden = true;
  document.body.classList.remove("sin-scroll");
};

/* ---------- Carrito ---------- */

const COLOR_BORDO = "#4a1520";

const avisoRapido = Swal.mixin({
  toast: true,
  position: "top-end",
  timer: 1800,
  timerProgressBar: true,
  showConfirmButton: false,
});

const avisar = (texto, icono = "success") => avisoRapido.fire({ icon: icono, title: texto });

const buscarVino = (idVino) => catalogo.find(({ id }) => id === idVino);

const crearLineaCarrito = ({ id, nombre, bodega, precio, imagen, cantidad, stock }) => `
  <article class="linea">
    <img class="linea__imagen" src="${RUTA_IMAGENES}${imagen}" alt="${nombre} de ${bodega}">
    <div class="linea__info">
      <p class="tarjeta__bodega">${bodega}</p>
      <h3 class="linea__nombre">${nombre}</h3>
      <p class="linea__precio">${formatearPrecio(precio)}</p>
      <div class="cantidad">
        <button data-accion="restar" data-id="${id}" ${cantidad <= 1 ? "disabled" : ""} aria-label="Quitar una unidad">−</button>
        <span>${cantidad}</span>
        <button data-accion="sumar" data-id="${id}" ${cantidad >= stock ? "disabled" : ""} aria-label="Sumar una unidad">+</button>
      </div>
    </div>
    <div class="linea__lado">
      <button class="linea__quitar" data-accion="quitar" data-id="${id}" aria-label="Quitar ${nombre} del carrito">&times;</button>
      <span class="linea__subtotal">${formatearPrecio(precio * cantidad)}</span>
    </div>
  </article>
`;

const crearPieCarrito = (total) => `
  <div class="total">
    <span>TOTAL</span>
    <strong>${formatearPrecio(total)}</strong>
  </div>
  <button class="btn btn--solido btn--bloque" data-accion="finalizar">FINALIZAR COMPRA</button>
  <button class="enlace-subrayado" data-accion="vaciar">VACIAR CARRITO</button>
`;

const renderizarCarrito = () => {
  const lineas = detallarItems(catalogo);
  const unidades = contarUnidades();

  contadorCarrito.textContent = unidades;
  contadorCarrito.hidden = unidades === 0;

  if (lineas.length === 0) {
    itemsCarrito.innerHTML = '<p class="carrito-vacio">Tu carrito está vacío.</p>';
    pieCarrito.innerHTML = "";
    return;
  }

  itemsCarrito.innerHTML = lineas.map(crearLineaCarrito).join("");
  pieCarrito.innerHTML = crearPieCarrito(calcularTotal(lineas));
};

const alternarCarrito = (abrir) => {
  panelCarrito.classList.toggle("panel-carrito--abierto", abrir);
  panelCarrito.inert = !abrir;
  fondoCarrito.hidden = !abrir;
  document.body.classList.toggle("sin-scroll", abrir);
};

const abrirCarrito = () => alternarCarrito(true);
const cerrarCarrito = () => alternarCarrito(false);

const agregarAlCarrito = (idVino) => {
  const vino = buscarVino(idVino);
  if (!vino) return;

  const seAgrego = agregarVino(vino);
  const mensaje = seAgrego
    ? `${vino.nombre} se agregó al carrito`
    : `Ya tenés todo el stock disponible de ${vino.nombre}`;

  avisar(mensaje, seAgrego ? "success" : "warning");
  renderizarCarrito();
};

const confirmarVaciado = async () => {
  const { isConfirmed } = await Swal.fire({
    title: "¿Vaciar el carrito?",
    text: "Se van a quitar todos los vinos.",
    icon: "question",
    showCancelButton: true,
    confirmButtonText: "Sí, vaciar",
    cancelButtonText: "Cancelar",
    confirmButtonColor: COLOR_BORDO,
  });

  if (isConfirmed) {
    vaciarCarrito();
    renderizarCarrito();
  }
};

const accionesLinea = {
  sumar: ({ id, stock }) => modificarCantidad(id, 1, stock),
  restar: ({ id, stock }) => modificarCantidad(id, -1, stock),
  quitar: ({ id }) => eliminarVino(id),
};

/* ---------- Checkout ---------- */

const DEMORA_PROCESAMIENTO = 900;

let opcionesCheckout = null;

const esperar = (milisegundos) => new Promise((resolver) => setTimeout(resolver, milisegundos));

const escaparHTML = (texto) =>
  texto.replace(/[&<>"']/g, (caracter) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[caracter]
  );

const crearCampo = (nombre, etiqueta, tipo, autocompletar) => `
  <div class="campo">
    <label class="campo__etiqueta" for="campo-${nombre}">${etiqueta}</label>
    <input id="campo-${nombre}" name="${nombre}" type="${tipo}" autocomplete="${autocompletar}">
    <p class="campo__error" data-error-de="${nombre}" aria-live="polite"></p>
  </div>
`;

const crearOpcionPago = ({ id, nombre, descuento }) => `
  <label class="opcion">
    <input type="radio" name="medioPago" value="${id}">
    <span>${nombre}</span>
    ${descuento > 0 ? `<small>${descuento}% OFF</small>` : ""}
  </label>
`;

const crearCheckout = ({ envios, mediosPago }) => `
  <div class="modal__contenido checkout" role="dialog" aria-modal="true" aria-label="Finalizar compra">
    <button class="modal__cerrar" data-accion="cerrar-checkout" aria-label="Cerrar">&times;</button>

    <form id="formularioPedido" class="checkout__formulario" novalidate>
      <button type="button" class="checkout__volver" data-accion="volver-carrito">← VOLVER AL CARRITO</button>
      <h2 class="modal__titulo">Tus datos de envío</h2>

      ${crearCampo("nombre", "Nombre y apellido", "text", "name")}
      <div class="checkout__fila">
        ${crearCampo("email", "Email", "email", "email")}
        ${crearCampo("telefono", "Teléfono", "tel", "tel")}
      </div>
      ${crearCampo("direccion", "Calle y altura", "text", "street-address")}

      <div class="campo">
        <label class="campo__etiqueta" for="campo-zona">Zona de entrega</label>
        <select id="campo-zona" name="zona">
          <option value="">Elegí una zona</option>
          ${envios.map(({ id, nombre, plazo }) => `<option value="${id}">${nombre} · ${plazo}</option>`).join("")}
        </select>
        <p class="campo__error" data-error-de="zona" aria-live="polite"></p>
      </div>

      <fieldset class="campo">
        <legend class="campo__etiqueta">Medio de pago</legend>
        ${mediosPago.map(crearOpcionPago).join("")}
        <p class="campo__error" data-error-de="medioPago" aria-live="polite"></p>
      </fieldset>

      <div class="campo">
        <label class="opcion">
          <input type="checkbox" name="mayorEdad">
          <span>Declaro ser mayor de 18 años</span>
        </label>
        <p class="campo__error" data-error-de="mayorEdad" aria-live="polite"></p>
      </div>
    </form>

    <aside class="checkout__resumen">
      <h3 class="checkout__subtitulo">TU PEDIDO</h3>
      <div id="resumenPedido"></div>
      <button type="submit" form="formularioPedido" class="btn btn--solido btn--bloque">CONFIRMAR PEDIDO</button>
    </aside>
  </div>
`;

const describirEnvio = (hayEnvio, costoEnvio) => {
  if (!hayEnvio) return "A elegir";
  return costoEnvio === 0 ? "Gratis" : formatearPrecio(costoEnvio);
};

const crearResumenPedido = (lineas, resumen, hayEnvio) => {
  const { subtotal, descuento, costoEnvio, faltaParaEnvioGratis, total } = resumen;

  return `
    <ul class="resumen__lista">
      ${lineas.map(({ nombre, bodega, cantidad, precio }) => `
        <li>
          <span>${cantidad} × ${nombre}<small>${bodega}</small></span>
          <span>${formatearPrecio(precio * cantidad)}</span>
        </li>
      `).join("")}
    </ul>
    <dl class="resumen__totales">
      <div><dt>Subtotal</dt><dd>${formatearPrecio(subtotal)}</dd></div>
      ${descuento > 0 ? `<div><dt>Descuento por pago</dt><dd>−${formatearPrecio(descuento)}</dd></div>` : ""}
      <div><dt>Envío</dt><dd>${describirEnvio(hayEnvio, costoEnvio)}</dd></div>
      <div class="resumen__total"><dt>Total</dt><dd>${formatearPrecio(total)}</dd></div>
    </dl>
    ${faltaParaEnvioGratis > 0 ? `<p class="resumen__aviso">Sumá ${formatearPrecio(faltaParaEnvioGratis)} y el envío es gratis.</p>` : ""}
  `;
};

/* Validación: cada validador devuelve true si el valor es correcto o el mensaje de error */

const validadores = {
  nombre: (valor) => valor.length >= 3 || "Ingresá tu nombre y apellido.",
  email: (valor) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor) || "Ingresá un email válido.",
  telefono: (valor) =>
    /^\+?\d{8,15}$/.test(valor.replace(/[\s-]/g, "")) || "Ingresá un teléfono válido (solo números).",
  direccion: (valor) => valor.length >= 5 || "Ingresá calle y altura.",
  zona: (valor) => Boolean(valor) || "Elegí la zona de entrega.",
  medioPago: (valor) => Boolean(valor) || "Elegí un medio de pago.",
  mayorEdad: (valor) => valor === "on" || "Tenés que ser mayor de 18 años para comprar.",
};

const leerFormulario = (formulario) =>
  Object.fromEntries(
    Array.from(new FormData(formulario), ([campo, valor]) => [campo, String(valor).trim()])
  );

const validarFormulario = (formulario) => {
  const valores = leerFormulario(formulario);

  const errores = Object.entries(validadores).reduce((erroresAcumulados, [campo, validar]) => {
    const resultado = validar(valores[campo] || "");
    return resultado === true ? erroresAcumulados : { ...erroresAcumulados, [campo]: resultado };
  }, {});

  return { valores, errores };
};

const mostrarErrores = (formulario, errores) => {
  formulario.querySelectorAll("[data-error-de]").forEach((elementoError) => {
    const mensaje = errores[elementoError.dataset.errorDe] || "";
    elementoError.textContent = mensaje;
    elementoError.closest(".campo").classList.toggle("campo--error", Boolean(mensaje));
  });
};

/* Selección actual del formulario y resumen */

const obtenerSeleccionCheckout = () => {
  const { zona, medioPago } = leerFormulario(modalCheckout.querySelector("#formularioPedido"));
  const lineas = detallarItems(catalogo);
  const envio = opcionesCheckout.envios.find(({ id }) => id === zona);
  const pago = opcionesCheckout.mediosPago.find(({ id }) => id === medioPago);
  const resumen = calcularResumen({
    lineas,
    envio,
    medioPago: pago,
    envioGratisDesde: opcionesCheckout.envioGratisDesde,
  });

  return { lineas, envio, pago, resumen };
};

const actualizarResumen = () => {
  const { lineas, envio, resumen } = obtenerSeleccionCheckout();
  modalCheckout.querySelector("#resumenPedido").innerHTML = crearResumenPedido(lineas, resumen, Boolean(envio));
};

/* Apertura, cierre y confirmación */

const cerrarCheckout = () => {
  modalCheckout.hidden = true;
  document.body.classList.remove("sin-scroll");
};

const abrirCheckout = async (botonFinalizar) => {
  botonFinalizar.disabled = true;

  try {
    opcionesCheckout = opcionesCheckout || (await obtenerOpcionesCheckout());

    cerrarCarrito();
    modalCheckout.innerHTML = crearCheckout(opcionesCheckout);
    modalCheckout.hidden = false;
    document.body.classList.add("sin-scroll");
    actualizarResumen();
  } catch (error) {
    avisar(error.message || "No pudimos cargar las opciones de envío y pago.", "error");
  } finally {
    botonFinalizar.disabled = false;
  }
};

const mostrarPedidoConfirmado = ({ numero, total, envio, cliente }) =>
  Swal.fire({
    icon: "success",
    title: "¡Pedido confirmado!",
    html: `
      <p>Tu número de pedido es <strong>${numero}</strong>.</p>
      <p>Total: <strong>${formatearPrecio(total)}</strong></p>
      <p>Entrega estimada: ${envio.plazo}.</p>
      <p>Enviaremos el detalle a ${escaparHTML(cliente.email)}.</p>
    `,
    confirmButtonText: "Seguir explorando",
    confirmButtonColor: COLOR_BORDO,
  });

const confirmarPedido = async ({ nombre, email, telefono, direccion }) => {
  const { lineas, envio, pago, resumen } = obtenerSeleccionCheckout();
  const datosPedido = {
    cliente: { nombre, email, telefono, direccion },
    lineas,
    envio,
    medioPago: pago,
    resumen,
  };

  const { isConfirmed, value: pedido } = await Swal.fire({
    title: "¿Confirmar el pedido?",
    html: `Total a pagar: <strong>${formatearPrecio(resumen.total)}</strong>`,
    icon: "question",
    showCancelButton: true,
    confirmButtonText: "Confirmar",
    cancelButtonText: "Revisar",
    confirmButtonColor: COLOR_BORDO,
    showLoaderOnConfirm: true,
    preConfirm: async () => {
      try {
        await esperar(DEMORA_PROCESAMIENTO);
        return registrarPedido(datosPedido);
      } catch {
        Swal.showValidationMessage("No pudimos registrar el pedido. Probá de nuevo.");
        return false;
      }
    },
  });

  if (!isConfirmed) return;

  pedido.items.forEach(({ id, cantidad }) => {
    const vino = buscarVino(id);
    if (vino) vino.stock -= cantidad;
  });

  cerrarCheckout();
  renderizarCarrito();
  aplicarFiltros();
  mostrarPedidoConfirmado(pedido);
};

/* Restablecer la demo */

const confirmarRestablecimiento = async () => {
  const { isConfirmed } = await Swal.fire({
    title: "¿Restablecer la demo?",
    text: "Se borran el carrito, los pedidos y el stock vendido guardados en este navegador.",
    icon: "warning",
    showCancelButton: true,
    confirmButtonText: "Sí, restablecer",
    cancelButtonText: "Cancelar",
    confirmButtonColor: COLOR_BORDO,
  });

  if (!isConfirmed) return;

  restablecerTienda();
  window.location.reload();
};

/* ---------- Bodegas ---------- */

const contarVinosPorBodega = (vinos) =>
  vinos.reduce(
    (conteo, { bodega }) => ({ ...conteo, [bodega]: (conteo[bodega] || 0) + 1 }),
    {}
  );

const crearTarjetaBodega = ({ nombre, descripcion, imagen }, cantidadVinos) => `
  <article class="bodega">
    <img class="bodega__imagen" src="${RUTA_IMAGENES}${imagen}" alt="Paisaje de la bodega ${nombre}" loading="lazy">
    <div class="bodega__cuerpo">
      <p class="etiqueta">${cantidadVinos} ${cantidadVinos === 1 ? "vino" : "vinos"}</p>
      <h3 class="bodega__nombre">${nombre}</h3>
      <p class="bodega__texto">${descripcion}</p>
      <button class="enlace-subrayado" data-accion="filtrar-bodega" data-bodega="${nombre}">VER SUS VINOS</button>
    </div>
  </article>
`;

async function cargarBodegas() {
  contenedorBodegas.setAttribute("aria-busy", "true");

  try {
    const bodegas = await obtenerBodegas();
    const vinosPorBodega = contarVinosPorBodega(catalogo);

    contenedorBodegas.innerHTML = bodegas
      .map((bodega) => crearTarjetaBodega(bodega, vinosPorBodega[bodega.nombre] || 0))
      .join("");
  } catch (error) {
    contenedorBodegas.innerHTML = `<p class="mensaje">${error.message || "No pudimos cargar las bodegas."}</p>`;
  } finally {
    contenedorBodegas.setAttribute("aria-busy", "false");
  }
}

const filtrarPorBodega = (nombreBodega) => {
  buscador.value = "";
  filtroCepa.value = "todas";
  filtroBodega.value = nombreBodega;
  aplicarFiltros();
  document.getElementById("catalogo").scrollIntoView({ behavior: "smooth" });
};

/* ---------- Eventos ---------- */

contenedorVinos.addEventListener("click", (evento) => {
  const boton = evento.target.closest("[data-accion]");
  if (!boton) return;

  const { accion, id } = boton.dataset;

  if (accion === "detalle") abrirDetalle(Number(id));
  if (accion === "agregar") agregarAlCarrito(Number(id));
  if (accion === "reintentar") iniciarCatalogo();
});

modalDetalle.addEventListener("click", (evento) => {
  const clicEnFondo = evento.target === modalDetalle;
  const clicEnCerrar = evento.target.closest("[data-accion='cerrar']");
  const botonAgregar = evento.target.closest("[data-accion='agregar']");

  if (botonAgregar) agregarAlCarrito(Number(botonAgregar.dataset.id));
  if (clicEnFondo || clicEnCerrar) cerrarDetalle();
});

const hayDialogoAbierto = () => Swal.isVisible() && !Swal.getPopup().classList.contains("swal2-toast");

document.addEventListener("keydown", (evento) => {
  if (evento.key !== "Escape" || hayDialogoAbierto()) return;

  if (!modalDetalle.hidden) cerrarDetalle();
  if (!modalCheckout.hidden) cerrarCheckout();
  cerrarCarrito();
});

botonCarrito.addEventListener("click", abrirCarrito);
fondoCarrito.addEventListener("click", cerrarCarrito);

panelCarrito.addEventListener("click", (evento) => {
  const boton = evento.target.closest("[data-accion]");
  if (!boton) return;

  const { accion, id } = boton.dataset;

  if (accion === "cerrar-carrito") return cerrarCarrito();
  if (accion === "vaciar") return confirmarVaciado();
  if (accion === "finalizar") return abrirCheckout(boton);

  const vino = buscarVino(Number(id));
  if (vino && accionesLinea[accion]) {
    accionesLinea[accion](vino);
    renderizarCarrito();
  }
});

[buscador, filtroCepa, filtroBodega].forEach((control) => {
  control.addEventListener("input", aplicarFiltros);
});

modalCheckout.addEventListener("click", (evento) => {
  const boton = evento.target.closest("[data-accion]");
  if (!boton) return;

  const { accion } = boton.dataset;

  if (accion === "cerrar-checkout") cerrarCheckout();
  if (accion === "volver-carrito") {
    cerrarCheckout();
    abrirCarrito();
  }
});

const manejarCambioFormulario = ({ target }) => {
  const formulario = target.closest("#formularioPedido");
  if (!formulario) return;

  actualizarResumen();

  const yaHayErrores = formulario.querySelector(".campo--error");
  if (yaHayErrores) mostrarErrores(formulario, validarFormulario(formulario).errores);
};

["input", "change"].forEach((tipoEvento) => {
  modalCheckout.addEventListener(tipoEvento, manejarCambioFormulario);
});

modalCheckout.addEventListener("submit", (evento) => {
  evento.preventDefault();

  const formulario = evento.target;
  const { valores, errores } = validarFormulario(formulario);
  mostrarErrores(formulario, errores);

  if (Object.keys(errores).length > 0) {
    formulario.querySelector(".campo--error input, .campo--error select")?.focus();
    return;
  }

  confirmarPedido(valores);
});

piePagina.addEventListener("click", (evento) => {
  if (evento.target.closest("[data-accion='restablecer']")) confirmarRestablecimiento();
});

contenedorBodegas.addEventListener("click", (evento) => {
  const boton = evento.target.closest("[data-accion='filtrar-bodega']");
  if (boton) filtrarPorBodega(boton.dataset.bodega);
});

/* ---------- Inicio ---------- */

async function iniciarCatalogo() {
  contenedorVinos.setAttribute("aria-busy", "true");
  mostrarMensaje("Cargando vinos…");

  try {
    catalogo = descontarStockVendido(await obtenerVinos());
    cargarOpcionesFiltro(filtroCepa, obtenerValoresUnicos(catalogo, "varietal"));
    cargarOpcionesFiltro(filtroBodega, obtenerValoresUnicos(catalogo, "bodega"));
    renderizarCatalogo(catalogo);
    sincronizarConCatalogo(catalogo);
    renderizarCarrito();
    cargarBodegas();
  } catch (error) {
    mostrarMensaje(error.message || "Ocurrió un error al cargar los vinos.", true);
  } finally {
    contenedorVinos.setAttribute("aria-busy", "false");
  }
}

iniciarCatalogo();