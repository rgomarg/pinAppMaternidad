import { Alert } from 'react-native';
import { API_URL } from '../api/config';
import {
  cancelLocalEventNotification,
  checkNotificationPermissions,
  registerBackendNotification,
  scheduleLocalEventNotification,
} from './notificationService';

// Edición y borrado de las entradas del calendario. Cada entrada viene de una tabla distinta,
// que se reconoce por el prefijo del id (no por el tipo: hay vacunas guardadas como Event).
export type EntrySource = 'event' | 'vaccine' | 'medicine' | 'condition';

export function parseEntryId(id: number | string): { source: EntrySource; recordId: number } {
  const match = String(id).match(/^(?:(event|vaccine|medicine|condition)-)?(\d+)$/);
  if (!match) throw new Error('Identificador del registro no válido.');
  return { source: (match[1] as EntrySource) ?? 'event', recordId: Number(match[2]) };
}

async function request(source: EntrySource, recordId: number, init?: RequestInit) {
  const response = await fetch(`${API_URL}/${source}/${recordId}`, init);
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    const message = Array.isArray(body?.message) ? body.message.join('\n') : body?.message;
    throw new Error(message ?? 'No se pudo completar la operación. Inténtalo de nuevo.');
  }
  return body;
}

export async function getEntry(source: EntrySource, recordId: number) {
  const record = await request(source, recordId);
  if (!record) throw new Error('Este registro ya no existe.');
  return record;
}

export function updateEntry(source: EntrySource, recordId: number, data: Record<string, unknown>) {
  return request(source, recordId, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
}

// Quita del móvil los avisos programados para el registro
async function cancelReminder(source: EntrySource, recordId: number) {
  if (source === 'condition') return; // los síntomas no tienen avisos
  if (source === 'event') await cancelLocalEventNotification(recordId, 'EVENT');
  else await cancelLocalEventNotification(`${source}-${recordId}`, source.toUpperCase());
}

export type Reminder = {
  userId?: number | null;
  eventType: string;
  title: string;
  body: string;
  date: Date;
  advanceMinutes: number;
  intervalHours?: number | null;
  endDate?: Date | null;
};

// Activa el aviso de un registro que se acaba de guardar con notification: false (eso ya
// canceló en el servidor los avisos pendientes, así no se duplican).
export async function enableReminder(source: Exclude<EntrySource, 'condition'>, recordId: number, reminder: Reminder) {
  await updateEntry(source, recordId, { notification: true });

  const itemType = source === 'event' ? 'EVENT' : source === 'vaccine' ? 'VACCINE' : 'MEDICINE';
  const { userId, eventType, title, body, date, advanceMinutes, intervalHours, endDate } = reminder;
  const firstTime = new Date(date.getTime() - advanceMinutes * 60 * 1000);

  await scheduleLocalEventNotification({
    eventId: source === 'event' ? recordId : `${source}-${recordId}`,
    itemType,
    eventType,
    title,
    body,
    targetDate: firstTime,
    advanceMinutes: 0,
    intervalHours: source === 'medicine' ? intervalHours : undefined,
    endDate: source === 'medicine' ? endDate : undefined,
  });

  // En el servidor se registra el próximo aviso que todavía esté por llegar
  let next = firstTime.getTime();
  if (source === 'medicine' && intervalHours && intervalHours > 0) {
    const step = intervalHours * 3600 * 1000;
    if (next <= Date.now()) next += Math.ceil((Date.now() - next + 1) / step) * step;
  }
  if (userId && next > Date.now() && (!endDate || next <= endDate.getTime())) {
    await registerBackendNotification({
      userId,
      eventId: source === 'event' ? recordId : undefined,
      vaccineId: source === 'vaccine' ? recordId : undefined,
      medicineId: source === 'medicine' ? recordId : undefined,
      type: itemType,
      title,
      body,
      scheduledAt: new Date(next).toISOString(),
    });
  }
}

export async function disableReminder(source: EntrySource, recordId: number) {
  await cancelReminder(source, recordId);
}

async function deleteEntry(source: EntrySource, recordId: number) {
  await request(source, recordId, { method: 'DELETE' });
  await cancelReminder(source, recordId);
}

// Deja el tratamiento terminado justo antes del día elegido: los días anteriores se conservan
async function endMedicineBefore(recordId: number, day: string, userId?: number | null) {
  const record = await getEntry('medicine', recordId);
  const [year, month, date] = day.split('-').map(Number);
  // El calendario compara fechas en UTC y los avisos usan hora local: se toma el corte más temprano
  const end = new Date(Math.min(Date.UTC(year, month - 1, date), new Date(year, month - 1, date).getTime()) - 1000);

  await updateEntry('medicine', recordId, { endDate: end.toISOString(), notification: false });
  await cancelReminder('medicine', recordId);

  if (record.notification && (await checkNotificationPermissions())) {
    await enableReminder('medicine', recordId, {
      userId,
      eventType: 'MEDICINE',
      title: `Toma de medicación: ${record.name}`,
      body: `Administrar ${record.dosage} a ${record.child?.name ?? 'tu hijo/a'}`,
      date: new Date(record.startDate),
      advanceMinutes: 15,
      intervalHours: record.intervalHours,
      endDate: end,
    });
  }
}

type DeleteOptions = {
  id: number | string;
  title: string;
  startDate?: string; // solo medicamentos
  selectedDate?: string; // día del calendario desde el que se borra (AAAA-MM-DD)
  userId?: number | null;
  onStart?: () => void;
  onDone: () => void;
  onFinally?: () => void;
};

// Pide confirmación y borra. En un tratamiento que ya venía de días anteriores deja elegir
// entre terminarlo desde el día elegido o eliminarlo entero.
export function confirmDeleteEntry({ id, title, startDate, selectedDate, userId, onStart, onDone, onFinally }: DeleteOptions) {
  const { source, recordId } = parseEntryId(id);

  const run = (action: () => Promise<void>) => async () => {
    onStart?.();
    try {
      await action();
      onDone();
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'No se pudo eliminar.');
    } finally {
      onFinally?.();
    }
  };

  if (source === 'medicine' && startDate && selectedDate && selectedDate > startDate.slice(0, 10)) {
    const [, month, day] = selectedDate.split('-');
    Alert.alert('Eliminar medicamento', `«${title}» es un tratamiento que se repite varios días.`, [
      { text: `Terminar desde el ${day}/${month}`, onPress: run(() => endMedicineBefore(recordId, selectedDate, userId)) },
      { text: 'Eliminar todo', style: 'destructive', onPress: run(() => deleteEntry(source, recordId)) },
      { text: 'Cancelar', style: 'cancel' },
    ]);
    return;
  }

  Alert.alert('Eliminar evento', `¿Seguro que quieres eliminar «${title}»? No se puede deshacer.`, [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Eliminar', style: 'destructive', onPress: run(() => deleteEntry(source, recordId)) },
  ]);
}
