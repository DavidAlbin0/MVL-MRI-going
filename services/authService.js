import { getValidatorUrl } from '../config/apiConfig';

/**
 * Servicio de Autenticación con el microservicio Validator (Spring Boot, puerto 8080).
 */

export const loginWithValidator = async (email, password, timeoutMs = 5000) => {
  const endpoint = `${getValidatorUrl()}/login`;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({
        email: email.trim(),
        password,
      }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || `Error de validación (HTTP ${response.status})`);
    }

    return data; // { token, email, role }
  } catch (error) {
    clearTimeout(timeoutId);
    throw error;
  }
};

export const registerWithValidator = async ({ email, password, role = 'ROLE_USER' }, timeoutMs = 5000) => {
  const endpoint = `${getValidatorUrl()}/register`;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({
        email: email.trim(),
        password,
        role,
      }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || `Error al registrar usuario (HTTP ${response.status})`);
    }

    return data; // { token, email, role }
  } catch (error) {
    clearTimeout(timeoutId);
    throw error;
  }
};

export const checkValidatorHealth = async (timeoutMs = 3000) => {
  const endpoint = `${getValidatorUrl()}/health`;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(endpoint, {
      method: 'GET',
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    return response.ok;
  } catch (err) {
    clearTimeout(timeoutId);
    return false;
  }
};

export default {
  loginWithValidator,
  registerWithValidator,
  checkValidatorHealth,
};

