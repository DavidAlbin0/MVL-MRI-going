import { Platform } from 'react-native';

// 1. Configurar IP base automática según la plataforma
export const getBaseHost = () => {
  if (Platform.OS === 'android') {
    // Si estás en emulador Android usa '10.0.2.2'; si usas teléfono físico por WiFi, pon tu IP local ('192.168.0.124')
    return '192.168.0.124';
  }
  return 'localhost';
};

export const HOST = getBaseHost();

export const API_URLS = {
  AUTH: `http://${HOST}:8080/api/auth`,
  CAROUSEL: `http://${HOST}:8082/api/carousel`,
  PRODUCTOS: `http://${HOST}:8084/api/productos`,
  PROMOCIONES: `http://${HOST}:8084/api/promociones`,
  COTIZACIONES: `http://${HOST}:8084/api/cotizaciones`,
  CITAS: `http://${HOST}:8084/api/citas`,
  TICKETS: `http://${HOST}:8084/api/tickets`,
  CANJES: `http://${HOST}:8084/api/canjes`,
  NOTIFICATIONS: `http://${HOST}:3030/notifications`,
};

// 2. Cliente HTTP compatible con Axios (funciona nativo en React Native)
let userToken: string | null = null;
export const setAuthToken = (token: string | null) => {
  userToken = token;
};

const requestInterceptor = (headers: Record<string, string> = {}) => {
  if (userToken) {
    headers['Authorization'] = `Bearer ${userToken}`;
  }
  return headers;
};

export const apiClient = {
  get: async (url: string, config: any = {}) => {
    const headers = requestInterceptor({
      'Accept': 'application/json',
      ...(config.headers || {}),
    });
    const res = await fetch(url, { method: 'GET', headers });
    const text = await res.text();
    let data;
    try { data = JSON.parse(text); } catch { data = text; }
    if (!res.ok) {
      const err: any = new Error(data?.message || `HTTP ${res.status}`);
      err.response = { status: res.status, data };
      throw err;
    }
    return { data, status: res.status };
  },

  post: async (url: string, body: any, config: any = {}) => {
    const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
    const defaultHeaders: Record<string, string> = {
      'Accept': 'application/json',
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...(config.headers || {}),
    };
    const headers = requestInterceptor(defaultHeaders);

    const res = await fetch(url, {
      method: 'POST',
      headers,
      body: isFormData ? body : JSON.stringify(body),
    });
    const text = await res.text();
    let data;
    try { data = JSON.parse(text); } catch { data = text; }
    if (!res.ok) {
      const err: any = new Error(data?.message || `HTTP ${res.status}`);
      err.response = { status: res.status, data };
      throw err;
    }
    return { data, status: res.status };
  },
};

// 3. Funciones listas para conectar la App con los Microservicios
export const MriService = {
  // --- AUTENTICACIÓN ---
  login: async (email: string, password: string) => {
    const { data } = await apiClient.post(`${API_URLS.AUTH}/login`, { email, password });
    setAuthToken(data.token);
    return data;
  },

  register: async (email: string, password: string) => {
    const { data } = await apiClient.post(`${API_URLS.AUTH}/register`, { email, password });
    return data;
  },

  // --- HOME Y BANNERS ---
  getBanners: async () => {
    // 1. Intenta en el puerto 8082 (oficial)
    try {
      const { data } = await apiClient.get(API_URLS.CAROUSEL);
      if (Array.isArray(data) && data.length > 0) {
        return data.map((b: any, idx: number) => {
          let url = b.fileUrl || b.imageUri || b.image || '';
          if (typeof url === 'string' && url.length > 0 && !url.startsWith('http')) {
            url = `http://${HOST}:8082${url.startsWith('/') ? '' : '/'}${url}`;
          }
          return {
            id: b.id || idx,
            title: b.description || b.fileName || 'Promoción MRI',
            image: url,
            imageUri: url,
            displayOrder: b.displayOrder ?? idx,
          };
        }).sort((a: any, b: any) => a.displayOrder - b.displayOrder);
      }
    } catch (err8082) {
      // 2. Fallback al puerto 8081 por si el contenedor sigue en 8081
      try {
        const res = await fetch(`http://${HOST}:8081/api/carousel`);
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data) && data.length > 0) {
            return data.map((b: any, idx: number) => {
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
            }).sort((a: any, b: any) => a.displayOrder - b.displayOrder);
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
        return data.map((p: any, idx: number) => {
          let img = p.imagenUrl || p.image || p.imageUri || '';
          if (typeof img === 'string' && img.length > 0 && !img.startsWith('http')) {
            img = `http://${HOST}:8084${img.startsWith('/') ? '' : '/'}${img}`;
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
    } catch (err: any) {
      console.log('Error al consultar promociones activas:', err?.message);
      return [];
    }
  },

  // --- CATÁLOGO DE ESTUDIOS ---
  getCatalogoEstudios: async () => {
    const { data } = await apiClient.get(API_URLS.PRODUCTOS);
    return data;
  },

  // --- COTIZACIONES (1 a 3 estudios) ---
  solicitarCotizacion: async (payload: {
    pacienteNombre: string;
    pacienteTelefono: string;
    pacienteEmail: string;
    pacienteCurp: string;
    sucursal: string;
    estudios: string[];
  }) => {
    const { data } = await apiClient.post(API_URLS.COTIZACIONES, payload);
    return data; // Devuelve la cotización con folio COT-XXXX
  },

  // --- CITAS Y SALAS (Horario 06:00 - 22:00) ---
  agendarCita: async (payload: {
    pacienteNombre: string;
    pacienteTelefono: string;
    pacienteEmail: string;
    pacienteCurp: string;
    estudio: string;
    sucursal: string;
    sala: string;
    fechaCita: string; // Formato YYYY-MM-DD
    horaCita: string;  // Formato HH:mm (ej. "10:00")
  }) => {
    try {
      const { data } = await apiClient.post(API_URLS.CITAS, payload);
      return { success: true, cita: data };
    } catch (error: any) {
      if (error.response?.status === 409 || error.status === 409) {
        return { success: false, error: 'Ese horario y sala ya están ocupados. Elige otro horario.' };
      }
      return { success: false, error: error.message || 'No se pudo agendar la cita médica.' };
    }
  },

  listarCitas: async (fecha?: string) => {
    try {
      const url = fecha ? `${API_URLS.CITAS}?fecha=${fecha}` : API_URLS.CITAS;
      const { data } = await apiClient.get(url);
      return Array.isArray(data) ? data : [];
    } catch (e) {
      return [];
    }
  },

  // --- MONEDERO: SUBIR FOTO DEL TICKET FÍSICO ---
  subirTicket: async (params: {
    imageUri: string;
    uuidTicket: string;
    userId: string;
    pacienteNombre: string;
    pacienteCurp: string;
    montoCompra: number;
  }) => {
    const formData = new FormData();
    formData.append('file', {
      uri: params.imageUri,
      name: `ticket_${Date.now()}.jpg`,
      type: 'image/jpeg',
    } as any);

    formData.append('uuidTicket', params.uuidTicket);
    formData.append('userId', params.userId);
    formData.append('pacienteNombre', params.pacienteNombre);
    formData.append('pacienteCurp', params.pacienteCurp);
    formData.append('montoCompra', String(params.montoCompra));

    try {
      const { data } = await apiClient.post(API_URLS.TICKETS, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return { success: true, ticket: data };
    } catch (error: any) {
      if (error.response?.status === 409) {
        return { success: false, error: 'Este ticket ya fue registrado previamente (antifraude).' };
      }
      return { success: false, error: 'Error al enviar el ticket para validación.' };
    }
  },

  // --- CONSULTAR SALDO DE MONEDERO (POR EMAIL O POR CURP) ---
  getSaldoMonedero: async (userId: string) => {
    const { data } = await apiClient.get(`${API_URLS.TICKETS}/monedero/${encodeURIComponent(userId)}`);
    return data.saldoActual ?? 0;
  },

  getMonederoPorCurp: async (curp: string) => {
    const { data } = await apiClient.get(`${API_URLS.TICKETS}/monedero/curp/${encodeURIComponent(curp.trim().toUpperCase())}`);
    return data; // { idMonedero, pacienteEmail, pacienteNombre, pacienteCurp, saldoActual }
  },

  // --- CUPONES DE DESCUENTO DE 16 DÍGITOS (PARA CANJE EN CAJA) ---
  generarCodigoDescuento16Digitos: async (payload: {
    idPromocion: string;
    pacienteEmail: string;
    pacienteNombre: string;
    pacienteCurp: string;
  }) => {
    const { data } = await apiClient.post(`${API_URLS.CANJES}/generar`, payload);
    return data; // Contiene: codigo (16 dígitos), tituloPromocion, tipoDescuento, valorDescuento, estado ('GENERADO')
  },

  misCodigosDescuento: async (pacienteEmail: string) => {
    const { data } = await apiClient.get(`${API_URLS.CANJES}/paciente/${encodeURIComponent(pacienteEmail.trim())}`);
    return data;
  },

  // --- NOTIFICACIONES PUSH (EXPO) ---
  registrarExpoToken: async (userId: string, token: string) => {
    const { data } = await apiClient.post(`${API_URLS.NOTIFICATIONS}/register`, { userId, token });
    return data;
  },
};

export default MriService;

