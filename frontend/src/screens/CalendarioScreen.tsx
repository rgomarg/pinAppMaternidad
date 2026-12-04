import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Calendar, LocaleConfig } from 'react-native-calendars';
import { API_URL } from '../api/config';
import {
  checkNotificationPermissions,
  scheduleLocalEventNotification,
  cancelLocalEventNotification,
  registerBackendNotification,
  NOTIFICATION_PERMISSION_REQUIRED_TITLE,
  NOTIFICATION_PERMISSION_REQUIRED_MESSAGE,
} from '../services/notificationService';
import ScreenBackground from '../components/ScreenBackground';
import SwipeableEntry from '../components/SwipeableEntry';
import type { SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';
import { confirmDeleteEntry } from '../services/calendarEntries';
import HeroHeader from '../components/HeroHeader';
import { getPenguinAvatar, PenguinAvatarArt } from '../components/PenguinAvatar';
import { COLORS, SHADOWS, TYPOGRAPHY } from '../theme';



//Configuración del calendario en español
const DAYS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const MONTHS = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

LocaleConfig.locales['es'] = {
  monthNames: MONTHS,
  monthNamesShort: ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'],
  dayNames: DAYS,
  dayNamesShort: ['Do', 'Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá'],
  today: 'Hoy',
};
LocaleConfig.defaultLocale = 'es';

type RootTabParamList = {
  Calendario: { userId?: number | null } | undefined;
};

type Child = {
  id: number;
  name: string;
  avatarUrl?: string | null;
};

type CalendarEvent = {
  id: number | string;
  title: string;
  description?: string | null;
  date: string;
  startDate?: string;
  endDate?: string | null;
  type?: 'GENERAL' | 'MEDICAL_APPOINTMENT' | 'VACCINE' | 'MEDICINE' | 'CONDITION';
  child: Child;
  notification?: boolean;
  intervalHours?: number | null;
};

const EVENT_COLORS = {
  MEDICINE: '#4B8862',
  MEDICAL_APPOINTMENT: '#C0705A',
  GENERAL: '#4A86C5',
  VACCINE: '#C4831D',
  CONDITION: '#B84D8B',
} as const;

const getMonthRange = (monthDate: string) => {
  const [year, month] = monthDate.split('-').map(Number);
  const from = `${year}-${String(month).padStart(2, '0')}-01`;
  const nextMonth = new Date(Date.UTC(year, month, 1));
  const to = `${nextMonth.getUTCFullYear()}-${String(nextMonth.getUTCMonth() + 1).padStart(2, '0')}-01`;
  return { from, to };
};

const getToday = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const formatLongDate = (iso: string): string => {
  const [year, month, day] = iso.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return `${DAYS[date.getDay()]}, ${day} de ${MONTHS[month - 1].toLowerCase()} de ${year}`;
};

const formatEventTime = (isoString?: string): string => {
  if (!isoString) return '--:--';
  const d = new Date(isoString);
  if (isNaN(d.getTime())) return '--:--';
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

const getEventVisuals = (type?: string) => {
  switch (type) {
    case 'MEDICAL_APPOINTMENT':
      return {
        icon: 'pulse-outline' as const,
        bg: 'bg-[#FBEBE8]',
        border: 'border-[#F1CDC6]',
        color: '#C0705A',
        badge: 'Cita médica',
      };
    case 'MEDICINE':
      return {
        icon: 'medkit-outline' as const,
        bg: 'bg-[#EBF3ED]',
        border: 'border-[#CCE3D2]',
        color: '#4B8862',
        badge: 'Medicamento',
      };
    case 'VACCINE':
      return {
        icon: 'shield-outline' as const,
        bg: 'bg-[#FFF6E6]',
        border: 'border-[#FFE3B3]',
        color: '#C4831D',
        badge: 'Vacuna',
      };
    case 'CONDITION':
      return {
        icon: 'bandage-outline' as const,
        bg: 'bg-[#FCEAF5]',
        border: 'border-[#F3C9E0]',
        color: '#B84D8B',
        badge: 'Síntoma',
      };
    default:
      return {
        icon: 'calendar-outline' as const,
        bg: 'bg-[#EAF3FB]',
        border: 'border-[#C9DFF3]',
        color: '#4A86C5',
        badge: 'General',
      };
  }
};

export default function CalendarioScreen() {
  const navigation = useNavigation<any>();
  // Obtener el userId de los parámetros de la ruta
  const route = useRoute<RouteProp<RootTabParamList, 'Calendario'>>();
  //Para probar un usuario cambia su Id y si se pasa entre navegacion quitar comentarios
  const userId = route.params?.userId; 

  const [selectedDate, setSelectedDate] = useState(getToday);
  const [visibleMonth, setVisibleMonth] = useState(getToday);
  const [children, setChildren] = useState<Child[]>([]);
  const [guardianAvatarUrl, setGuardianAvatarUrl] = useState<string | null>(null);
  const [selectedChildId, setSelectedChildId] = useState<number | null>(null);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loadingChildren, setLoadingChildren] = useState(false);
  const [loadingEvents, setLoadingEvents] = useState(false);
  const [childrenError, setChildrenError] = useState<string | null>(null);
  const [eventsError, setEventsError] = useState<string | null>(null);
  const [togglingEventId, setTogglingEventId] = useState<number | string | null>(null);

  useEffect(() => {
    let cancelled = false;
  
    if (!userId) {
      setChildren([]);
      setGuardianAvatarUrl(null);
      setSelectedChildId(null);
      setChildrenError(null);
      setEvents([]);
      setEventsError(null);
      setLoadingChildren(false);
      setLoadingEvents(false);
      return;
    }

    const loadGuardian = async () => {
      setLoadingChildren(true);
      setChildrenError(null);
      setChildren([]);
      setSelectedChildId(null);

      try {
        const response = await fetch(`${API_URL}/user/${userId}`);
        if (!response.ok) {
          throw new Error(`Error al cargar los hijos (${response.status})`);
        }

        const data: { name?: string; avatarUrl?: string | null; children?: Child[] } = await response.json();
        if (!cancelled) {
          setGuardianAvatarUrl(data.avatarUrl ?? null);
          setChildren(Array.isArray(data.children) ? data.children : []);
        }
      } catch (error) {
        if (!cancelled) {
          setChildrenError(error instanceof Error ? error.message : 'No se pudieron cargar los hijos');
        }
      } finally {
        if (!cancelled) setLoadingChildren(false);
      }
    };

    void loadGuardian();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  // Al borrar desde la lista se vuelve a pedir el mes
  const [reloadKey, setReloadKey] = useState(0);
  const openRow = useRef<SwipeableMethods | null>(null);

  const editEntry = (event: CalendarEvent) =>
    navigation.navigate('CrearEvento', { userId, selectedDate, editId: event.id });

  const deleteCalendarEntry = (event: CalendarEvent) =>
    confirmDeleteEntry({
      id: event.id,
      title: event.title,
      startDate: event.startDate,
      selectedDate,
      userId,
      onDone: () => setReloadKey((key) => key + 1),
    });

   useFocusEffect(
    useCallback(() => {
    let cancelled = false;

    if (!userId) return;

    const loadEvents = async () => {
      setLoadingEvents(true);
      setEventsError(null);
      const { from, to } = getMonthRange(visibleMonth);
      const rangeQuery = `from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`;

      try {
        // Cargamos los eventos de todo el mes en paralelo por categoría.
        const [responseEvents, responseMedicine, responseVaccine, responseCondition] = await Promise.all([
          fetch(`${API_URL}/event/guardian/${userId}?${rangeQuery}`),
          fetch(`${API_URL}/medicine/guardian/${userId}?${rangeQuery}`),
          fetch(`${API_URL}/vaccine/guardian/${userId}?${rangeQuery}`),
          fetch(`${API_URL}/condition/guardian/${userId}?${rangeQuery}`),
        ]);

        const dataEvents: CalendarEvent[] = responseEvents.ok ? await responseEvents.json() : [];
        const dataMedicines: CalendarEvent[] = responseMedicine.ok ? await responseMedicine.json() : [];
        const dataVaccines: CalendarEvent[] = responseVaccine.ok ? await responseVaccine.json() : [];
        const dataConditions: CalendarEvent[] = responseCondition.ok ? await responseCondition.json() : [];

        const medicineKeys = new Set(
          dataMedicines.map((medicine) =>
            `${medicine.child.id}:${medicine.title.trim().toLocaleLowerCase()}:${medicine.date.slice(0, 10)}`,
          ),
        );

        // El medicamento es la fuente completa (dosis, intervalo e instrucciones).
        // Si también existe como evento antiguo, conservamos solo la tarjeta del medicamento.
        const uniqueEvents = dataEvents.filter((event) => {
          if (event.type !== 'MEDICINE') return true;
          const key = `${event.child?.id}:${event.title.trim().toLocaleLowerCase()}:${event.date.slice(0, 10)}`;
          return !medicineKeys.has(key);
        });

        // Unificamos los resultados y usamos IDs con prefijo por tipo de origen para
        // evitar colisiones entre eventos, medicamentos y vacunas.
        const combined = [...uniqueEvents, ...dataMedicines, ...dataVaccines, ...dataConditions]
        // Ordenamos cronológicamente por hora
        combined.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

        if (!cancelled) setEvents(combined);
      } catch (error) {
        if (!cancelled) {
          setEvents([]);
          setEventsError(error instanceof Error ? error.message : 'No se pudieron cargar los eventos');
        }
      } finally {
        if (!cancelled) setLoadingEvents(false);
      }
    };

    void loadEvents();
    return () => {
      cancelled = true;
    };
  }, [userId, visibleMonth, reloadKey]));

  const eventsForSelectedChild = useMemo(() => {
    return events
      .filter((event) => {
        if (selectedChildId !== null && event.child?.id !== selectedChildId) return false;
        if (event.type === 'MEDICINE') {
          const startDate = (event.startDate ?? event.date).slice(0, 10);
          const endDate = event.endDate?.slice(0, 10);
          return startDate <= selectedDate && (!endDate || endDate >= selectedDate);
        }
        return event.date.slice(0, 10) === selectedDate;
      })
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [events, selectedChildId, selectedDate]);

  const markedDates = useMemo(() => {
    const dateTypes = new Map<string, Set<keyof typeof EVENT_COLORS>>();
    const addMarker = (date: string, type: keyof typeof EVENT_COLORS) => {
      const types = dateTypes.get(date) ?? new Set<keyof typeof EVENT_COLORS>();
      types.add(type);
      dateTypes.set(date, types);
    };

    const { from, to } = getMonthRange(visibleMonth);
    const visibleEvents = selectedChildId === null
      ? events
      : events.filter((event) => event.child?.id === selectedChildId);

    visibleEvents.forEach((event) => {
      const type = event.type ?? 'GENERAL';
      if (type === 'MEDICINE') {
        const firstDay = (event.startDate ?? event.date).slice(0, 10);
        const lastDay = event.endDate?.slice(0, 10) ?? `${to.slice(0, 7)}-31`;
        let day = firstDay > from ? firstDay : from;
        while (day < to && day <= lastDay) {
          addMarker(day, 'MEDICINE');
          const next = new Date(`${day}T00:00:00Z`);
          next.setUTCDate(next.getUTCDate() + 1);
          day = next.toISOString().slice(0, 10);
        }
      } else {
        addMarker(event.date.slice(0, 10), type);
      }
    });

    const marked: Record<string, { selected?: boolean; selectedColor?: string; dots?: { key: string; color: string }[] }> = {};
    dateTypes.forEach((types, date) => {
      marked[date] = {
        dots: (Object.keys(EVENT_COLORS) as (keyof typeof EVENT_COLORS)[])
          .filter((type) => types.has(type))
          .map((type) => ({ key: type, color: EVENT_COLORS[type] })),
      };
    });
    marked[selectedDate] = { ...marked[selectedDate], selected: true, selectedColor: COLORS.selected };
    return marked;
  }, [events, selectedChildId, selectedDate, visibleMonth]);

  const handleToggleNotification = async (event: CalendarEvent) => {
    let endpoint = '';
    let itemType: 'EVENT' | 'VACCINE' | 'MEDICINE' = 'EVENT';
    let numericId = 0;

    const idStr = String(event.id);
    if (idStr.startsWith('vaccine-')) {
      numericId = parseInt(idStr.replace('vaccine-', ''), 10);
      endpoint = `${API_URL}/vaccine/${numericId}`;
      itemType = 'VACCINE';
    } else if (idStr.startsWith('medicine-')) {
      numericId = parseInt(idStr.replace('medicine-', ''), 10);
      endpoint = `${API_URL}/medicine/${numericId}`;
      itemType = 'MEDICINE';
    } else {
      // Proviene de la tabla Event (incluso si es cita médica, vacuna o medicamento guardado como Event)
      numericId = typeof event.id === 'number' ? event.id : parseInt(idStr.replace('event-', ''), 10);
      endpoint = `${API_URL}/event/${numericId}`;
      itemType = 'EVENT';
    }

    if (isNaN(numericId) || !endpoint) {
      Alert.alert('Error', 'Identificador del registro no válido.');
      return;
    }

    const currentNotification = !!event.notification;
    const nextNotification = !currentNotification;

    // Si el usuario intenta activar la alerta, verificar permisos a nivel de sistema del móvil
    if (nextNotification) {
      const hasPermission = await checkNotificationPermissions();
      if (!hasPermission) {
        Alert.alert(
          NOTIFICATION_PERMISSION_REQUIRED_TITLE,
          NOTIFICATION_PERMISSION_REQUIRED_MESSAGE,
          [{ text: 'Entendido' }],
        );
        return;
      }
    }

    setTogglingEventId(event.id);

    try {
      // 1. Actualizar el atributo booleano en el backend con fallback automático
      let res = await fetch(endpoint, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notification: nextNotification }),
      });

      // Si devuelve 404, verificar de forma defensiva la tabla alternativa
      if (res.status === 404) {
        if (endpoint.includes('/vaccine/')) {
          const altRes = await fetch(`${API_URL}/event/${numericId}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ notification: nextNotification }),
          });
          if (altRes.ok) {
            res = altRes;
            endpoint = `${API_URL}/event/${numericId}`;
            itemType = 'EVENT';
          }
        } else if (endpoint.includes('/medicine/')) {
          const altRes = await fetch(`${API_URL}/event/${numericId}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ notification: nextNotification }),
          });
          if (altRes.ok) {
            res = altRes;
            endpoint = `${API_URL}/event/${numericId}`;
            itemType = 'EVENT';
          }
        } else if (endpoint.includes('/event/')) {
          const fallbackTarget =
            event.type === 'VACCINE' ? 'vaccine' : event.type === 'MEDICINE' ? 'medicine' : null;
          if (fallbackTarget) {
            const altRes = await fetch(`${API_URL}/${fallbackTarget}/${numericId}`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ notification: nextNotification }),
            });
            if (altRes.ok) {
              res = altRes;
              endpoint = `${API_URL}/${fallbackTarget}/${numericId}`;
              itemType = fallbackTarget === 'vaccine' ? 'VACCINE' : 'MEDICINE';
            }
          }
        }
      }

      if (!res.ok) {
        throw new Error('No se pudo actualizar el estado de la notificación');
      }

      // 2. Gestionar alerta local en el dispositivo
      if (nextNotification) {
        const eventDate = new Date(event.date);
        const prefix =
          event.type === 'MEDICINE' || itemType === 'MEDICINE'
            ? 'Toma de medicación'
            : event.type === 'VACCINE' || itemType === 'VACCINE'
            ? 'Recordatorio de vacuna'
            : event.type === 'MEDICAL_APPOINTMENT'
            ? 'Cita médica'
            : 'Recordatorio';

        await scheduleLocalEventNotification({
          eventId: event.id,
          itemType,
          eventType: event.type,
          title: `${prefix}: ${event.title}`,
          body: `Programado para ${event.child?.name || 'tu hijo/a'}`,
          targetDate: eventDate,
          advanceMinutes: event.type === 'MEDICINE' || itemType === 'MEDICINE' ? 0 : 15,
          intervalHours: event.intervalHours,
          endDate: event.endDate,
        });

        if (userId) {
          let backendScheduledDate = new Date(
            eventDate.getTime() - (event.type === 'MEDICINE' || itemType === 'MEDICINE' ? 0 : 15) * 60 * 1000,
          );
          if (
            (event.type === 'MEDICINE' || itemType === 'MEDICINE') &&
            event.intervalHours &&
            event.intervalHours > 0
          ) {
            const intervalMs = event.intervalHours * 3600 * 1000;
            const nowMs = Date.now();
            let nextMs = backendScheduledDate.getTime();
            while (nextMs <= nowMs) {
              nextMs += intervalMs;
            }
            backendScheduledDate = new Date(nextMs);
          }

          await registerBackendNotification({
            userId,
            eventId: itemType === 'EVENT' ? numericId : undefined,
            vaccineId: itemType === 'VACCINE' ? numericId : undefined,
            medicineId: itemType === 'MEDICINE' ? numericId : undefined,
            type: itemType,
            title: `${prefix}: ${event.title}`,
            body: `Programado para ${event.child?.name || 'tu hijo/a'}`,
            scheduledAt: backendScheduledDate.toISOString(),
          });
        }
      } else {
        await cancelLocalEventNotification(event.id, itemType);
      }

      // 3. Actualizar estado local reactivo
      setEvents((prev) =>
        prev.map((e) => (e.id === event.id ? { ...e, notification: nextNotification } : e)),
      );
    } catch (error) {
      console.error('Error al alternar notificación:', error);
      Alert.alert('Error', 'No se pudo actualizar la notificación.');
    } finally {
      setTogglingEventId(null);
    }
  };


  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      <ScreenBackground />
      <ScrollView contentContainerStyle={{ paddingBottom: 110 }} style={{ flex: 1 }}>
        {/* La cabecera va dentro del scroll para que se desplace con el contenido */}
        <HeroHeader
          title="Calendario"
          illustration={
            <Image
              source={require('../../assets/penguin-sitting.png')}
              style={{ width: 100, height: 100 * (183 / 174) }}
              resizeMode="contain"
              accessibilityIgnoresInvertColors
            />
          }
          avatarUrl={guardianAvatarUrl}
          onProfilePress={() => navigation.navigate('Datos', { openUserPicker: Date.now() })}
        />
        <View style={{ paddingHorizontal: 20, paddingTop: 20 }}>

        <View className="flex-row justify-between items-start mb-6">
          <View>
            {/* Lista de hijos */}

            {loadingChildren ? (
            <ActivityIndicator
              className="mt-2 self-start"
              color="#46424A"
            />
          ) : childrenError ? (
            <Text className="text-body text-[#C0705A]">
              {childrenError}
            </Text>
          ) : children.length > 0 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>

              <View className="flex-row">
                {[{ id: null, name: 'Todos' }, ...children].map((child) => {
                  const active = selectedChildId === child.id;

                  return (
                    <Pressable
                      key={child.id ?? 'all'}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      onPress={() => setSelectedChildId(child.id)}
                      className={`mr-2 flex-row items-center rounded-full border px-3 py-1 ${
                        active
                          ? 'border-nanny-selected bg-nanny-selected'
                          : 'border-white bg-white'
                      }`}
                    >
                      {child.id !== null && <View
                        className={`mr-1.5 h-7 w-7 items-center justify-center overflow-hidden rounded-full ${
                          active ? 'bg-white/70' : 'bg-nanny-border-strong'
                        }`}
                      >
                        {getPenguinAvatar(child.avatarUrl) ? <PenguinAvatarArt avatar={getPenguinAvatar(child.avatarUrl)!} size={28} /> : child.avatarUrl ? <Image source={{ uri: child.avatarUrl }} className="h-full w-full" resizeMode="cover" /> : <Text className="text-body font-semibold text-nanny-muted">{child.name.charAt(0).toUpperCase()}</Text>}
                      </View>}
                      <Text
                        className="text-body font-semibold text-nanny-text"
                      >
                        {child.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </ScrollView>
              ) : userId ? (
                <Text className="text-body text-nanny-muted">Este usuario no tiene hijos registrados.</Text>
              ) : (
                <Text className="text-body text-nanny-muted">Elige un usuario para cargar sus hijos y eventos.</Text>
              )}
          </View>
          
        </View>

        {/* Calendario dentro de una tarjeta blanca, con la leyenda al pie */}
        <View className="rounded-[28px] bg-nanny-card px-3 pb-4 pt-2" style={SHADOWS.card}>
          <Calendar
            firstDay={1}
            markingType="multi-dot"
            onDayPress={(day) => {
              setSelectedDate(day.dateString);
              if (day.dateString.slice(0, 7) !== visibleMonth.slice(0, 7)) {
                setVisibleMonth(day.dateString);
              }
            }}
            onMonthChange={(month) => setVisibleMonth(month.dateString)}
            current={visibleMonth}
            style={{ backgroundColor: 'transparent'}}
            theme={{
              calendarBackground: 'transparent',
              textMonthFontSize: TYPOGRAPHY.subtitle.fontSize,
              textDayFontSize: TYPOGRAPHY.body.fontSize,
              textDayHeaderFontSize: TYPOGRAPHY.caption.fontSize,
              textSectionTitleColor: COLORS.subtle,
              dayTextColor: COLORS.text,
              textDisabledColor: COLORS.borderStrong,
              todayTextColor: COLORS.primary,
              selectedDayTextColor: COLORS.text,
              arrowColor: COLORS.primary }}
            renderHeader={(date) => (
              <Text className="text-subtitle font-semibold text-nanny-text">
                {MONTHS[date.getMonth()]} {date.getFullYear()}
              </Text>
            )}
            renderArrow={(direction: 'left' | 'right') => (
              <Ionicons name={direction === 'left' ? 'chevron-back' : 'chevron-forward'} size={22} color="#46424A" />
            )}
            markedDates={markedDates}
          />

          <View className="mt-3 flex-row flex-wrap items-center justify-center border-t border-nanny-border pt-3">
            {[
              { type: 'MEDICINE', label: 'Medicamento' },
              { type: 'MEDICAL_APPOINTMENT', label: 'Cita médica' },
              { type: 'GENERAL', label: 'General' },
              { type: 'VACCINE', label: 'Vacuna' },
              { type: 'CONDITION', label: 'Síntoma' },
            ].map(({ type, label }) => (
              <View key={type} className="mx-2 my-1 flex-row items-center">
                <View className="mr-1.5 h-2.5 w-2.5 rounded-full" style={{ backgroundColor: EVENT_COLORS[type as keyof typeof EVENT_COLORS] }} />
                <Text className="text-caption text-nanny-muted">{label}</Text>
              </View>
            ))}
          </View>
        </View>

        <View className="px-1 mt-6">
          <Text className="text-body font-semibold text-nanny-muted">{formatLongDate(selectedDate)}</Text>
          {loadingEvents ? (
            <ActivityIndicator className="mt-6" color="#46424A" />
          ) : eventsError ? (
            <Text className="mt-5 text-center text-nanny-muted">{eventsError}</Text>
          ) : eventsForSelectedChild.length === 0 ? (
            <Text className="mt-6 text-center italic text-nanny-muted">
              {userId ? 'No hay eventos para este día.' : 'Selecciona un usuario para consultar sus eventos.'}
            </Text>
          ) : (
            <>
            <View className="mt-2 flex-row items-center">
              <Ionicons name="swap-horizontal-outline" size={14} color={COLORS.muted} />
              <Text className="ml-1.5 text-caption text-nanny-muted">Desliza a la derecha para editar o eliminar</Text>
            </View>
            {eventsForSelectedChild.map((event) => {
              const visuals = getEventVisuals(event.type);
              const timeStr = formatEventTime(event.date);
              const isToggling = togglingEventId === event.id;
              const hasNotification = !!event.notification;

              return (
                <SwipeableEntry
                  key={event.id}
                  openRow={openRow}
                  onEdit={() => editEntry(event)}
                  onDelete={() => deleteCalendarEntry(event)}
                  // Botón de campanica a la derecha de la tarjeta
                  trailing={event.type !== 'CONDITION' && <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={() => handleToggleNotification(event)}
                    disabled={isToggling}
                    style={{
                      marginLeft: 10,
                      width: 44,
                      height: 44,
                      borderRadius: 22,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: hasNotification ? '#CFE7F9' : '#FFFFFF',
                      borderWidth: 1.5,
                      borderColor: hasNotification ? '#46424A' : '#E6E6E3',
                      shadowColor: '#000',
                      shadowOffset: { width: 0, height: 1 },
                      shadowOpacity: 0.08,
                      shadowRadius: 2,
                      elevation: 1,
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={
                      hasNotification
                        ? 'Desactivar notificaciones para este evento'
                        : 'Activar notificaciones para este evento'
                    }
                  >
                    {isToggling ? (
                      <ActivityIndicator size="small" color="#46424A" />
                    ) : (
                      <Ionicons
                        name={hasNotification ? 'notifications' : 'notifications-off-outline'}
                        size={20}
                        color={hasNotification ? '#46424A' : '#5A5A5E'}
                      />
                    )}
                  </TouchableOpacity>}
                >
                  {/* Tarjeta del evento (a la izquierda): blanca; el color del tipo va en el título */}
                  <Pressable
                    onPress={() => editEntry(event)}
                    className="flex-1 rounded-2xl border border-nanny-border bg-white px-4 py-3.5 active:opacity-80"
                    accessibilityRole="button"
                    accessibilityLabel={`Editar ${event.title}`}
                  >
                    <View className="flex-row items-center justify-between">
                      <View className="flex-row items-center flex-1 mr-2">
                        <Ionicons name={visuals.icon} size={18} color={visuals.color} />
                        <Text
                          numberOfLines={1}
                          style={{ color: visuals.color }}
                          className="ml-2 text-body font-semibold"
                        >
                          {event.child?.name ?? 'Hijo'} • {visuals.badge}
                        </Text>
                      </View>
                      <View className={`flex-row items-center rounded-full ${visuals.bg} px-2.5 py-0.5`}>
                        <Ionicons
                          name="time-outline"
                          size={13}
                          color={visuals.color}
                          style={{ marginRight: 4 }}
                        />
                        <Text style={{ color: visuals.color }} className="text-caption font-semibold">
                          {timeStr}
                        </Text>
                      </View>
                    </View>
                    <Text className="mt-2 text-body font-semibold text-nanny-text">
                      {event.title}
                    </Text>
                    {!!event.description && (
                      <Text className="mt-1 text-body text-nanny-muted">{event.description}</Text>
                    )}
                  </Pressable>
                </SwipeableEntry>
              );
            })}
            </>
          )}
        </View>
        </View>
      </ScrollView>
      {/* Botón "+" redondo, abajo a la derecha */}
      <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 20, bottom: 24, alignItems: 'flex-end' }}>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => navigation.navigate('CrearEvento', { userId, selectedDate })}
          style={[{ backgroundColor: COLORS.selected }, SHADOWS.floating]}
          className="h-14 w-14 items-center justify-center rounded-full"
          accessibilityRole="button"
          accessibilityLabel="Crear evento"
        >
          <Ionicons name="add" size={26} color={COLORS.text} />
        </TouchableOpacity>
      </View>
    </View>
  );
}
