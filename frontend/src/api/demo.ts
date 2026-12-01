import { API_URL } from './config';

// Solo para desarrolladores: devuelve los usuarios del seed a su rol inicial (USER/PRO/ADMIN).
// El servidor exige el código de DEMO_RESET_KEY (backend/.env).
export async function resetDemoRoles(key: string): Promise<{ updated: number }> {
  const response = await fetch(`${API_URL}/demo/reset-roles`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ key }),
  });
  if (response.status === 403) throw new Error('Código incorrecto.');
  if (response.status === 404) throw new Error('El reinicio de demostración no está activado en el servidor.');
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    const message = Array.isArray(body?.message) ? body.message.join('\n') : body?.message;
    throw new Error(message ?? 'No se pudo restablecer. Inténtalo de nuevo.');
  }
  return body;
}
