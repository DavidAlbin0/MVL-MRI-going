import { getProductosUrl, resolveImageUrl } from '../config/apiConfig';

/**
 * Productos de contingencia / catálogo base si el microservicio Adicción no responde.
 */
export const DEFAULT_PRODUCTOS = [
  {
    id: '1',
    titulo: 'CheckUp Preventivo Integral',
    categoria: 'Paquetes',
    precio: 1499.00,
    precioTexto: '$1,499.00 MXN',
    imagen: 'https://i.imgur.com/jrViBRq.jpeg',
    descripcion: 'Incluye Análisis Clínicos, Radiografía de Tórax y Ultrasonido General.',
  },
  {
    id: '2',
    titulo: 'Resonancia Magnética de Cerebro',
    categoria: 'Estudios Especiales',
    precio: 3850.00,
    precioTexto: '$3,850.00 MXN',
    imagen: 'https://i.imgur.com/NqSHDQx.png',
    descripcion: 'Estudio de alta definición para diagnóstico neurológico completo.',
  },
  {
    id: '3',
    titulo: 'Tomografía Multicorte de Abdomen',
    categoria: 'Tomografía',
    precio: 2900.00,
    precioTexto: '$2,900.00 MXN',
    imagen: 'https://i.imgur.com/2XLVK0I.jpeg',
    descripcion: 'Evaluación precisa tridimensional de órganos abdominales.',
  },
  {
    id: '4',
    titulo: 'Reembolso e Informe Médico Digital',
    categoria: 'Servicios Digitales',
    precio: 450.00,
    precioTexto: '$450.00 MXN',
    imagen: 'https://i.imgur.com/Zktxl1j.jpeg',
    descripcion: 'Emisión acelerada y validada para aseguradoras y médicos especialistas.',
  },
];

/**
 * Consulta la lista de productos activos del microservicio Adicción (Spring Boot puerto 8084).
 * @param {number} timeoutMs - Tiempo límite de respuesta
 * @returns {Promise<Array>} Lista de productos adaptados para TiendaScreen
 */
export const fetchProductos = async (timeoutMs = 4500) => {
  const endpoint = `${getProductosUrl()}/api/productos`;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(endpoint, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      console.warn(`[productosService] Respuesta no exitosa: HTTP ${response.status}`);
      return DEFAULT_PRODUCTOS;
    }

    const data = await response.json();

    if (!Array.isArray(data) || data.length === 0) {
      return DEFAULT_PRODUCTOS;
    }

    // Normalizar y formatear para el carrito y vistas de TiendaScreen
    const adaptados = data.map((prod, idx) => {
      const precioNum = Number(prod.precio || 0);
      const precioFormateado = `$${precioNum.toLocaleString('es-MX', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })} MXN`;

      return {
        id: String(prod.idProducto || `prod-${idx}`),
        titulo: prod.nombre || 'Estudio Clínico MRI',
        categoria: prod.descuento > 0 ? `Descuento -$${prod.descuento}` : 'Catálogo MRI',
        precio: precioNum,
        precioTexto: precioFormateado,
        imagen: resolveImageUrl(prod.imagenUrl, 'productos') || 'https://i.imgur.com/jrViBRq.jpeg',
        descripcion: prod.descripcion || 'Estudio médico certificado por especialistas de Imagen Médica MRI.',
        descuento: Number(prod.descuento || 0),
        vendidos: prod.vendidos || 0,
        activo: prod.activo ?? true,
      };
    });

    return adaptados;
  } catch (error) {
    clearTimeout(timeoutId);
    console.warn(`[productosService] Error de conexión (${error.name || error.message}). Usando catálogo base.`);
    return DEFAULT_PRODUCTOS;
  }
};

export default {
  DEFAULT_PRODUCTOS,
  fetchProductos,
};

