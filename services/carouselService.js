import { getCarouselUrl, resolveImageUrl } from '../config/apiConfig';

/**
 * Lista vacía por defecto cuando no hay banners registrados en el microservicio.
 */
export const DEFAULT_CAROUSEL_DATA = [];

/**
 * Consulta las imágenes dinámicas del microservicio Carrousel (Spring Boot).
 * @param {number} timeoutMs - Tiempo máximo de espera en milisegundos (default: 4000)
 * @returns {Promise<Array<{ id: string|number, title: string, image: string, displayOrder?: number }>>}
 */
export const fetchCarouselImages = async (timeoutMs = 4000) => {
  const endpoint = `${getCarouselUrl()}/api/carousel`;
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
      console.warn(`[carouselService] Respuesta no exitosa: HTTP ${response.status}`);
      return [];
    }

    const data = await response.json();

    if (!Array.isArray(data) || data.length === 0) {
      return [];
    }

    // Mapear los datos del microservicio a la estructura que espera el Carousel
    const formatted = data.map((item, index) => ({
      id: item.id || `carousel-${item.displayOrder || index}`,
      title: item.fileName || item.description || `Banner ${index + 1}`,
      image: resolveImageUrl(item.fileUrl, 'carousel'),
      displayOrder: item.displayOrder ?? index,
    }));

    return formatted;
  } catch (error) {
    clearTimeout(timeoutId);
    console.warn(`[carouselService] Error de conexión (${error.name || error.message}).`);
    return [];
  }
};

export default {
  DEFAULT_CAROUSEL_DATA,
  fetchCarouselImages,
};

