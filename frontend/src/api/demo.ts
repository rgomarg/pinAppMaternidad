import { API_URL } from './config';

// Solo para desarrolladores: BORRA todos los datos y deja la base de datos como la crea el seed.
// El servidor exige el código de DEMO_RESET_KEY (backend/.env).
export async function resetDemoDatabase(key: string): Promise<void> {
  const response = await fetch(`${API_URL}/demo/reset-database`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ key }),
  });
  if (response.ok) return;
  if (response.status === 403) throw new Error('Código incorrecto.');
  if (response.status === 404) throw new Error('El reinicio de demostración no está activado en el servidor.');
  if (response.status === 409) throw new Error('Ya hay un reinicio en marcha. Espera unos segundos.');
  const body = await response.json().catch(() => null);
  throw new Error(typeof body?.message === 'string' ? body.message : 'No se pudo reiniciar. Inténtalo de nuevo.');
}
