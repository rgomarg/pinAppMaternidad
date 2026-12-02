import * as Notifications from 'expo-notifications';
import { clearSharedChildren } from '../utils/qrShare';
import { setNotificationPreferences } from './notificationService';

// Borra lo que la app guarda en el propio móvil y que el reinicio de la base de datos no toca.
export async function clearLocalDemoData() {
  setNotificationPreferences(null);
  await clearSharedChildren(); // hijos compartidos por QR
  await Notifications.cancelAllScheduledNotificationsAsync().catch(() => {}); // avisos programados
}
