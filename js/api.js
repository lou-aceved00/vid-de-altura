const RUTA_VINOS = "data/vinos.json";
const RUTA_CHECKOUT = "data/checkout.json";
const RUTA_BODEGAS = "data/bodegas.json";

async function pedirJSON(ruta, descripcion) {
  const respuesta = await fetch(ruta);

  if (!respuesta.ok) {
    throw new Error(`No se pudo cargar ${descripcion} (error ${respuesta.status})`);
  }

  return respuesta.json();
}

export const obtenerVinos = () => pedirJSON(RUTA_VINOS, "el catálogo");

export const obtenerOpcionesCheckout = () =>
  pedirJSON(RUTA_CHECKOUT, "las opciones de envío y pago");

export const obtenerBodegas = () => pedirJSON(RUTA_BODEGAS, "las bodegas");