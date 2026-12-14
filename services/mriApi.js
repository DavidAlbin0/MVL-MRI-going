import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const getBaseHost = () => {
  return '213.218.240.167';
};

export const HOST = getBaseHost();

export const API_URLS = {
  AUTH: `http://${HOST}:13080/api/auth`,
  CAROUSEL: `http://${HOST}:13081/api/carousel`,
  PRODUCTOS: `http://${HOST}:13084/api/productos`,
  PROMOCIONES: `http://${HOST}:13084/api/promociones`,
  COTIZACIONES: `http://${HOST}:13084/api/cotizaciones`,
  CITAS: `http://${HOST}:13084/api/citas`,
  TICKETS: `http://${HOST}:13084/api/tickets`,
  CANJES: `http://${HOST}:13084/api/canjes`,
  NOTIFICATIONS: `http://${HOST}:13030/notifications`,
};

let userToken = null;
export const setAuthToken = (token) => {
  userToken = token;
};

const requestInterceptor = async (headers = {}) => {
  let token = userToken;
  if (!token) {
    try {
      token = await AsyncStorage.getItem('token');
      if (token) userToken = token;
    } catch (_) {}
  }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
};

export const apiClient = {
  get: async (url, config = {}) => {
    const headers = await requestInterceptor({
      'Accept': 'application/json',
      ...(config.headers || {}),
    });
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), config.timeout || 10000);
    let res;
    try {
      res = await fetch(url, { method: 'GET', headers, signal: controller.signal });
    } finally {
      clearTimeout(timeoutId);
    }
    const text = await res.text();
    let data;
    try { data = JSON.parse(text); } catch { data = text; }
    if (!res.ok) {
      const err = new Error(data?.message || `HTTP ${res.status}`);
      err.response = { status: res.status, data };
      throw err;
    }
    return { data, status: res.status };
  },

  post: async (url, body, config = {}) => {
    const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
    const defaultHeaders = {
      'Accept': 'application/json',
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...(config.headers || {}),
    };
    const headers = await requestInterceptor(defaultHeaders);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), config.timeout || 10000);
    let res;
    try {
      res = await fetch(url, {
        method: 'POST',
        headers,
        body: isFormData ? body : JSON.stringify(body),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeoutId);
    }
    const text = await res.text();
    let data;
    try { data = JSON.parse(text); } catch { data = text; }
    if (!res.ok) {
      const err = new Error(data?.message || `HTTP ${res.status}`);
      err.response = { status: res.status, data };
      throw err;
    }
    return { data, status: res.status };
  },
};

export function formatCodigo16(raw = '') {
  const clean = String(raw).replace(/\s/g, '');
  return clean.match(/.{1,4}/g)?.join(' ') || raw;
}

export const MriService = {
  setAuthToken,
  // --- AUTENTICACIÓN ---
  login: async (email, password) => {
    const { data } = await apiClient.post(`${API_URLS.AUTH}/login`, { email, password });
    setAuthToken(data.token);
    return data;
  },

  register: async (email, password, extra = {}) => {
    const { data } = await apiClient.post(`${API_URLS.AUTH}/register`, {
      email,
      password,
      ...extra,
    });
    return data;
  },

  verificarRecuperacion: async (curp, email) => {
    const { data } = await apiClient.post(`${API_URLS.AUTH}/forgot-password/verify`, { curp, email });
    return data;
  },

  restablecerContrasena: async (curp, email, newPassword) => {
    const { data } = await apiClient.post(`${API_URLS.AUTH}/forgot-password/reset`, { curp, email, newPassword });
    return data;
  },

  // --- HOME Y BANNERS ---
  getBanners: async () => {
    // 1. Intenta en el puerto 8082 (oficial)
    try {
      const { data } = await apiClient.get(API_URLS.CAROUSEL);
      if (Array.isArray(data) && data.length > 0) {
        return data.map((b, idx) => {
          let url = b.fileUrl || b.imageUri || b.image || '';
          if (typeof url === 'string' && url.length > 0 && !url.startsWith('http')) {
            url = `http://${HOST}:13081${url.startsWith('/') ? '' : '/'}${url}`;
          }
          return {
            id: b.id || idx,
            title: b.description || b.fileName || 'Promoción MRI',
            image: url,
            imageUri: url,
            displayOrder: b.displayOrder ?? idx,
          };
        }).sort((a, b) => a.displayOrder - b.displayOrder);
      }
    } catch (err8082) {
      // 2. Fallback al puerto 8081 por si el contenedor sigue en 8081
      try {
        const res = await fetch(`http://${HOST}:8081/api/carousel`);
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data) && data.length > 0) {
            return data.map((b, idx) => {
              let url = b.fileUrl || b.imageUri || b.image || '';
              if (typeof url === 'string' && url.length > 0 && !url.startsWith('http')) {
                url = `http://${HOST}:8081${url.startsWith('/') ? '' : '/'}${url}`;
              }
              return {
                id: b.id || idx,
                title: b.description || b.fileName || 'Promoción MRI',
                image: url,
                imageUri: url,
                displayOrder: b.displayOrder ?? idx,
              };
            }).sort((a, b) => a.displayOrder - b.displayOrder);
          }
        }
      } catch (err8081) {}
    }

    // Únicamente lo que devuelve el microservicio: si no hay nada o está offline, lista vacía
    return [];
  },

  // --- DESCUENTOS Y PROMOCIONES ---
  getPromocionesActivas: async () => {
    try {
      const { data } = await apiClient.get(`${API_URLS.PROMOCIONES}/activas`);
      if (Array.isArray(data)) {
        return data.map((p, idx) => {
          let img = p.imagenUrl || p.image || p.imageUri || '';
          if (typeof img === 'string' && img.length > 0 && !img.startsWith('http')) {
            img = `http://${HOST}:13084${img.startsWith('/') ? '' : '/'}${img}`;
          }
          const valor = p.valorDescuento != null ? p.valorDescuento : 0;
          const tipoDesc = p.tipoDescuento || 'PORCENTAJE';
          const badgeText = tipoDesc === 'PORCENTAJE' ? `${valor}% OFF` : `$${valor} OFF`;

          return {
            ...p,
            id: p.idPromocion || p.id || `promo-${idx}`,
            idPromocion: p.idPromocion || p.id || `promo-${idx}`,
            title: p.titulo || p.title || 'Promoción MRI',
            titulo: p.titulo || p.title || 'Promoción MRI',
            category: p.tipo || 'General',
            discount: badgeText,
            discountBadgeColor: p.tipo === 'GLOBAL' ? '#137333' : '#0056BD',
            originalPrice: p.precioOriginal ? `$${p.precioOriginal} MXN` : '',
            promoPrice: p.precioPromo ? `$${p.precioPromo} MXN` : (valor ? `${badgeText}` : ''),
            code: p.codigo || (p.tipo === 'GLOBAL' ? 'DESCUENTO DIRECTO' : 'GENERAR CÓDIGO'),
            image: img,
            imagenUrl: img,
            imageUri: img,
            validity: p.fechaFin ? `Válido hasta ${p.fechaFin}` : 'Vigente',
            description: p.descripcion || 'Aprovecha esta tarifa preferencial en Imagen Médica MRI.',
            features: p.indicaciones ? [p.indicaciones] : ['Atención profesional', 'Equipo de alta tecnología'],
            prepNotes: p.indicaciones || 'Presentarse con 10 minutos de anticipación.',
            tipo: p.tipo || 'GLOBAL',
            tipoDescuento: tipoDesc,
            valorDescuento: valor,
            activo: p.activo !== false,
          };
        });
      }
      return [];
    } catch (err) {
      console.log('Error al consultar promociones activas:', err.message);
      return [];
    }
  },

  // --- CATÁLOGO DE ESTUDIOS ---
  getCatalogoEstudios: async () => {
    const { data } = await apiClient.get(API_URLS.PRODUCTOS);
    return data;
  },

  // --- COTIZACIONES (1 a 3 estudios) ---
  solicitarCotizacion: async (payload) => {
    const { data } = await apiClient.post(API_URLS.COTIZACIONES, payload);
    return data;
  },

  // --- CITAS Y SALAS (Horario 06:00 - 22:00) ---
  agendarCita: async (payload) => {
    try {
      const { data } = await apiClient.post(API_URLS.CITAS, payload);
      return { success: true, cita: data };
    } catch (error) {
      if (error.response?.status === 409 || error.status === 409) {
        return { success: false, error: 'Ese horario y sala ya están ocupados. Elige otro horario.' };
      }
      return { success: false, error: error.message || 'No se pudo agendar la cita médica.' };
    }
  },

  listarCitas: async (fecha) => {
    try {
      const url = fecha ? `${API_URLS.CITAS}?fecha=${fecha}` : `${API_URLS.CITAS}/mias`;
      const { data } = await apiClient.get(url);
      return Array.isArray(data) ? data : [];
    } catch (e) {
      return [];
    }
  },

  // --- MONEDERO: SUBIR FOTO DEL TICKET FÍSICO ---
  subirTicket: async (params) => {
    const formData = new FormData();
    const imgUri = params.imageUri || params.fileUri;
    if (imgUri && !imgUri.startsWith('data:')) {
      formData.append('file', {
        uri: imgUri,
        name: params.fileName || `ticket_${Date.now()}.jpg`,
        type: 'image/jpeg',
      });
    }

    formData.append('uuidTicket', params.uuidTicket);
    formData.append('userId', params.userId);
    formData.append('pacienteNombre', params.pacienteNombre || 'Paciente MRI');
    formData.append('pacienteCurp', params.pacienteCurp || '');
    formData.append('montoCompra', String(params.montoCompra));

    try {
      const { data } = await apiClient.post(API_URLS.TICKETS, formData);
      return { success: true, ticket: data };
    } catch (error) {
      if (error.response?.status === 409) {
        return { success: false, code: 409, error: 'Este ticket ya fue registrado previamente (antifraude).' };
      }
      return { success: false, code: error.response?.status, error: error.message || 'Error al enviar el ticket para validación.' };
    }
  },

  // --- CONSULTAR SALDO DE MONEDERO ---
  getSaldoMonedero: async (userId) => {
    const { data } = await apiClient.get(`${API_URLS.TICKETS}/monedero/${encodeURIComponent(userId)}`);
    return data.saldoActual ?? 0;
  },

  getMonederoPorCurp: async (curp) => {
    const { data } = await apiClient.get(`${API_URLS.TICKETS}/monedero/curp/${encodeURIComponent(curp.trim().toUpperCase())}`);
    return data;
  },

  // --- CUPONES DE DESCUENTO DE 16 DÍGITOS ---
  generarCodigoDescuento16Digitos: async (payload) => {
    const { data } = await apiClient.post(`${API_URLS.CANJES}/generar`, payload);
    return data;
  },

  misCodigosDescuento: async (pacienteEmail) => {
    const { data } = await apiClient.get(`${API_URLS.CANJES}/paciente/${encodeURIComponent(pacienteEmail.trim())}`);
    return data;
  },

  // --- NOTIFICACIONES PUSH (EXPO) ---
  registrarExpoToken: async (userId, token) => {
    const { data } = await apiClient.post(`${API_URLS.NOTIFICATIONS}/register`, { userId, token });
    return data;
  },
};

export default MriService;
