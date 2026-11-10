import { getNotificationsUrl } from '../config/apiConfig';

/**
 * Registra el token de notificaciones push (Expo / FCM) en el microservicio Notifications (NestJS).
 * @param {string} userId - Identificador de usuario (CURP, ID de paciente o 'anonimo')
 * @param {string} token - Expo Push Token (ej. 'ExponentPushToken[xxxx]')
 * @returns {Promise<boolean>}
 */
export const registerDeviceToken = async (userId, token) => {
  if (!token) {
    console.warn('[notificationsService] Intento de registro con token vacío.');
    return false;
  }

  const endpoint = `${getNotificationsUrl()}/notifications/register`;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 4000);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({
        userId: userId || 'guest-mobile-user',
        token,
      }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (response.ok) {
      console.log('[notificationsService] Dispositivo registrado exitosamente en microservicio');
      return true;
    } else {
      console.warn(`[notificationsService] Falló el registro: HTTP ${response.status}`);
      return false;
    }
  } catch (error) {
    clearTimeout(timeoutId);
    console.log(`[notificationsService] No se pudo conectar al microservicio de notificaciones (${error.message}).`);
    return false;
  }
};

export default {
  registerDeviceToken,
};

