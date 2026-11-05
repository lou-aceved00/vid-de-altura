const PREFIJO_STORAGE = "vidDeAltura.";
const CLAVE_CARRITO = `${PREFIJO_STORAGE}carrito`;
const CLAVE_PEDIDOS = `${PREFIJO_STORAGE}pedidos`;
const CLAVE_STOCK_VENDIDO = `${PREFIJO_STORAGE}stockVendido`;

const leerGuardado = (clave, valorInicial) => {
  try {
    const valorGuardado = JSON.parse(localStorage.getItem(clave));
    const tieneFormatoEsperado = Array.isArray(valorGuardado) === Array.isArray(valorInicial);
    return valorGuardado && tieneFormatoEsperado ? valorGuardado : valorInicial;
  } catch {
    return valorInicial;
  }
};

const guardar = (clave, valor) => localStorage.setItem(clave, JSON.stringify(valor));

let items = leerGuardado(CLAVE_CARRITO, []);
let pedidos = leerGuardado(CLAVE_PEDIDOS, []);
let stockVendido = leerGuardado(CLAVE_STOCK_VENDIDO, {});

const guardarCarrito = () => guardar(CLAVE_CARRITO, items);

/* ---------- Consultas ---------- */

export const contarUnidades = () => items.reduce((total, { cantidad }) => total + cantidad, 0);

export const calcularTotal = (lineas) =>
  lineas.reduce((total, { precio, cantidad }) => total + precio * cantidad, 0);

export const detallarItems = (catalogo) =>
  items.flatMap(({ id, cantidad }) => {
    const vino = catalogo.find((vinoCatalogo) => vinoCatalogo.id === id);
    return vino ? [{ ...vino, cantidad }] : [];
  });

export function calcularResumen({ lineas, envio, medioPago, envioGratisDesde }) {
  const subtotal = calcularTotal(lineas);
  const descuento = Math.round(subtotal * ((medioPago?.descuento || 0) / 100));
  const faltaParaEnvioGratis = Math.max(envioGratisDesde - subtotal, 0);
  const costoEnvio = faltaParaEnvioGratis === 0 ? 0 : envio?.costo || 0;

  return {
    subtotal,
    descuento,
    costoEnvio,
    faltaParaEnvioGratis,
    total: subtotal - descuento + costoEnvio,
  };
}

// Devuelve el catálogo con el stock real: el del JSON menos lo vendido en este navegador
export const descontarStockVendido = (catalogo) =>
  catalogo.map((vino) => ({
    ...vino,
    stock: Math.max(vino.stock - (stockVendido[vino.id] || 0), 0),
  }));

/* ---------- Operaciones del carrito ---------- */

export function agregarVino({ id, stock }) {
  const itemExistente = items.find((item) => item.id === id);
  const cantidadActual = itemExistente?.cantidad || 0;

  if (cantidadActual >= stock) return false;

  if (itemExistente) {
    itemExistente.cantidad += 1;
  } else {
    items.push({ id, cantidad: 1 });
  }

  guardarCarrito();
  return true;
}

export function modificarCantidad(idVino, variacion, stock) {
  const item = items.find(({ id }) => id === idVino);
  if (!item) return false;

  const nuevaCantidad = item.cantidad + variacion;
  if (nuevaCantidad < 1 || nuevaCantidad > stock) return false;

  item.cantidad = nuevaCantidad;
  guardarCarrito();
  return true;
}

export function eliminarVino(idVino) {
  items = items.filter(({ id }) => id !== idVino);
  guardarCarrito();
}

export function vaciarCarrito() {
  items = [];
  localStorage.removeItem(CLAVE_CARRITO);
}

// Descarta vinos que ya no existen y ajusta cantidades que superan el stock actual
export function sincronizarConCatalogo(catalogo) {
  items = items.flatMap(({ id, cantidad }) => {
    const vino = catalogo.find((vinoCatalogo) => vinoCatalogo.id === id);
    const cantidadValida = Math.min(cantidad, vino?.stock || 0);
    return cantidadValida > 0 ? [{ id, cantidad: cantidadValida }] : [];
  });
  guardarCarrito();
}

/* ---------- Pedidos ---------- */

export function registrarPedido({ cliente, lineas, envio, medioPago, resumen }) {
  const pedido = {
    numero: `VDA-${String(pedidos.length + 1).padStart(4, "0")}`,
    fecha: new Date().toISOString(),
    cliente,
    envio: { nombre: envio.nombre, plazo: envio.plazo },
    medioPago: medioPago.nombre,
    items: lineas.map(({ id, nombre, bodega, precio, cantidad }) => ({
      id,
      nombre,
      bodega,
      precio,
      cantidad,
    })),
    ...resumen,
  };

  pedidos.push(pedido);
  lineas.forEach(({ id, cantidad }) => {
    stockVendido[id] = (stockVendido[id] || 0) + cantidad;
  });

  guardar(CLAVE_PEDIDOS, pedidos);
  guardar(CLAVE_STOCK_VENDIDO, stockVendido);
  vaciarCarrito();

  return pedido;
}

// Borra solo las claves de esta tienda, sin tocar otros proyectos del mismo localhost
export function restablecerTienda() {
  Object.keys(localStorage)
    .filter((clave) => clave.startsWith(PREFIJO_STORAGE))
    .forEach((clave) => localStorage.removeItem(clave));
}