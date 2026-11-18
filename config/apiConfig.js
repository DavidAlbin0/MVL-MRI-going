/**
 * Configuración Centralizada de Microservicios y APIs
 * Imagen Médica MRI
 * 
 * Modos de conexión para Android / iOS:
 * 1. 'WIFI': Celular físico conectado a la misma red Wi-Fi de la PC (IP Local).
 * 2. 'EMULATOR': Emulador oficial de Android Studio (AVD) -> 10.0.2.2.
 * 3. 'USB': Celular físico con cable USB y 'adb reverse' activo -> localhost / 127.0.0.1.
 */

// =========================================================================
// AJUSTES PRINCIPALES
// =========================================================================

// Modo activo: 'WIFI' | 'EMULATOR' | 'USB'
export const CURRENT_MODE = 'WIFI';

// IP del VPS de producción / pruebas
export const LOCAL_WIFI_IP = '213.218.240.167';

// IP especial de Android Emulator hacia el Host (tu PC)
export const ANDROID_EMULATOR_IP = '10.0.2.2';

// Localhost para modo USB con adb reverse
export const USB_LOCALHOST_IP = '127.0.0.1';

// Mapeo oficial de Puertos (VPS)
export const PORTS = {
  GRAPHQL: 4040,       // PRBackend GraphQL / Apollo
  VALIDATOR: 13080,    // Validator Service (Auth / JWT)
  CAROUSEL: 13081,     // Carrousel Service
  PRODUCTOS: 13084,    // Adicción Service (Productos / Catálogo)
  NOTIFICATIONS: 13030, // Notifications Service (NestJS)
};

// Variable mutable en memoria por si el usuario cambia de red en caliente
let dynamicHostOverride = null;

export const setHostOverride = (newHost) => {
  dynamicHostOverride = newHost;
};

export const getBaseHost = () => {
  if (dynamicHostOverride) {
    return dynamicHostOverride;
  }

  switch (CURRENT_MODE) {
    case 'EMULATOR':
      return ANDROID_EMULATOR_IP;
    case 'USB':
      return USB_LOCALHOST_IP;
    case 'WIFI':
    default:
      return LOCAL_WIFI_IP;
  }
};

// =========================================================================
// URLS DE LOS MICROSERVICIOS
// =========================================================================

export const getGraphqlUrl = () => {
  return `http://${getBaseHost()}:${PORTS.GRAPHQL}/graphql`;
};

export const getValidatorUrl = () => {
  return `http://${getBaseHost()}:${PORTS.VALIDATOR}/api/auth`;
};

export const getCarouselUrl = () => {
  return `http://${getBaseHost()}:${PORTS.CAROUSEL}`;
};

export const getProductosUrl = () => {
  return `http://${getBaseHost()}:${PORTS.PRODUCTOS}`;
};

export const getNotificationsUrl = () => {
  return `http://${getBaseHost()}:${PORTS.NOTIFICATIONS}`;
};

/**
 * Resuelve rutas relativas de imágenes subidas en los microservicios
 * @param {string} path - Ruta relativa (ej: '/uploads/abc.png' o '/api/productos/view/xyz.png') o absoluta (http...)
 * @param {'carousel' | 'productos'} serviceType - Qué servicio aloja la imagen
 * @returns {string} URL absoluta lista para <Image source={{ uri }} />
 */
export const resolveImageUrl = (path, serviceType = 'carousel') => {
  if (!path) return null;

  // Si ya es una URL externa (Imgur, Firebase, Cloudinary, etc.)
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }

  const base = serviceType === 'carousel' ? getCarouselUrl() : getProductosUrl();
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${base}${normalizedPath}`;
};

export default {
  CURRENT_MODE,
  PORTS,
  getBaseHost,
  getGraphqlUrl,
  getValidatorUrl,
  getCarouselUrl,
  getProductosUrl,
  getNotificationsUrl,
  resolveImageUrl,
  setHostOverride,
};

