import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Platform,
  ScrollView,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { API_URL } from '../api/config';
import * as Notifications from 'expo-notifications';
import {
  checkNotificationPermissions,
  scheduleLocalEventNotification,
  registerBackendNotification,
  NOTIFICATION_PERMISSION_REQUIRED_TITLE,
  NOTIFICATION_PERMISSION_REQUIRED_MESSAGE,
} from '../services/notificationService';
import ScreenBackground from '../components/ScreenBackground';
import {
  confirmDeleteEntry,
  disableReminder,
  enableReminder,
  getEntry,
  parseEntryId,
  updateEntry,
} from '../services/calendarEntries';
import { COLORS, SHADOWS } from '../theme';
import { getPenguinAvatar, PenguinAvatarArt } from '../components/PenguinAvatar';

type Child = {
  id: number;
  name: string;
  avatarUrl?: string | null;
};

type EventTypeOption = 'GENERAL' | 'MEDICAL_APPOINTMENT' | 'VACCINE' | 'MEDICINE' | 'CONDITION';

const EVENT_TYPES: { id: EventTypeOption; label: string; icon: string; emoji: string }[] = [
  { id: 'GENERAL', label: 'General', icon: 'document-text-outline', emoji: '📋' },
  { id: 'MEDICINE', label: 'Medicamento', icon: 'medkit-outline', emoji: '💊' },
  { id: 'MEDICAL_APPOINTMENT', label: 'Cita médica', icon: 'pulse-outline', emoji: '🩺' },
  { id: 'VACCINE', label: 'Vacuna', icon: 'shield-outline', emoji: '💉' },
  { id: 'CONDITION', label: 'Síntoma', icon: 'bandage-outline', emoji: '🤒' },
];

export const SYMPTOMS_LIST: { id: string; label: string; emoji: string }[] = [
  { id: 'FEVER', label: 'Fiebre', emoji: '🌡️' },
  { id: 'COUGH', label: 'Tos', emoji: '🗣️' },
  { id: 'HEADACHE', label: 'Dolor de cabeza', emoji: '🤕' },
  { id: 'SORE_THROAT', label: 'Dolor de garganta', emoji: '🧣' },
  { id: 'VOMITING', label: 'Vómitos', emoji: '🤮' },
  { id: 'NAUSEA', label: 'Náuseas', emoji: '🤢' },
  { id: 'DIARRHEA', label: 'Diarrea', emoji: '💩' },
  { id: 'STOMACHACHE', label: 'Dolor de barriga', emoji: '😣' },
  { id: 'RUNNY_NOSE', label: 'Mocos', emoji: '🤧' },
  { id: 'NASAL_CONGESTION', label: 'Congestión nasal', emoji: '👃' },
  { id: 'SNEEZING', label: 'Estornudos', emoji: '🤧' },
  { id: 'EARACHE', label: 'Dolor de oído', emoji: '👂' },
  { id: 'FATIGUE', label: 'Cansancio', emoji: '🥱' },
  { id: 'IRRITABILITY', label: 'Irritabilidad', emoji: '😭' },
  { id: 'LOSS_OF_APPETITE', label: 'Falta de apetito', emoji: '🥣' },
  { id: 'TROUBLE_SLEEPING', label: 'Problemas para dormir', emoji: '😴' },
  { id: 'RASH', label: 'Erupción cutánea', emoji: '🩹' },
  { id: 'ITCHING', label: 'Picor', emoji: '🐜' },
  { id: 'CHILLS', label: 'Escalofríos', emoji: '🥶' },
  { id: 'DIZZINESS', label: 'Mareos', emoji: '💫' },
  { id: 'SHORTNESS_OF_BREATH', label: 'Dificultad al respirar', emoji: '🫁' },
  { id: 'WHEEZING', label: 'Pitidos al respirar', emoji: '🌬️' },
  { id: 'MUSCLE_PAIN', label: 'Dolor muscular', emoji: '💪' },
  { id: 'JOINT_PAIN', label: 'Dolor en articulaciones', emoji: '🦴' },
  { id: 'SWOLLEN_GLANDS', label: 'Ganglios inflamados', emoji: '🫧' },
  { id: 'RED_EYES', label: 'Ojos rojos', emoji: '👁️' },
  { id: 'WATERY_EYES', label: 'Ojos llorosos', emoji: '💧' },
  { id: 'CONSTIPATION', label: 'Estreñimiento', emoji: '🚽' },
  { id: 'CRAMPS', label: 'Calambres', emoji: '⚡' },
  { id: 'TOOTHACHE', label: 'Dolor de muelas', emoji: '🦷' },
];

const NOTIFICATION_ADVANCES = [
  { label: 'En el momento', minutes: 0 },
  { label: '15 min antes', minutes: 15 },
  { label: '30 min antes', minutes: 30 },
  { label: '1 h antes', minutes: 60 },
  { label: '1 día antes', minutes: 1440 },
];

export default function CrearEventoScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();

  const userId = route.params?.userId;
  const initialDateStr = route.params?.selectedDate;
  // Con editId la pantalla edita (o elimina) una entrada existente del calendario
  const editId = route.params?.editId as number | string | undefined;
  const editing = editId != null ? parseEntryId(editId) : null;

  // Estados de datos base
  const [children, setChildren] = useState<Child[]>([]);
  const [selectedChildId, setSelectedChildId] = useState<number | null>(null);
  const [loadingChildren, setLoadingChildren] = useState(true);

  // Tipo de evento
  const [eventType, setEventType] = useState<EventTypeOption>('GENERAL');

  // Campos comunes / Evento puntual
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [date, setDate] = useState<Date>(() => {
    if (initialDateStr) {
      const [y, m, d] = initialDateStr.split('-').map(Number);
      return new Date(y, m - 1, d, 9, 0, 0);
    }
    return new Date();
  });
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);

  // Campos Vacuna
  const [vaccineApplied, setVaccineApplied] = useState(false);

  // Campos Síntomas (Condition)
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [isSymptomsDropdownOpen, setIsSymptomsDropdownOpen] = useState(false);
  const [symptomSearch, setSymptomSearch] = useState('');

  const toggleSymptom = (symptomId: string) => {
    setSelectedSymptoms((prev) =>
      prev.includes(symptomId)
        ? prev.filter((id) => id !== symptomId)
        : [...prev, symptomId]
    );
  };

  const removeSymptom = (symptomId: string) => {
    setSelectedSymptoms((prev) => prev.filter((id) => id !== symptomId));
  };

  const handleSelectEventType = (type: EventTypeOption) => {
    setEventType(type);
    if (type === 'CONDITION') {
      setEnableNotification(false);
      const today = new Date();
      const selectedDay = new Date(date.getFullYear(), date.getMonth(), date.getDate());
      const todayDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      if (selectedDay > todayDay) {
        setDate(today);
      }
    }
  };

  // Campos Medicamento
  const [dosage, setDosage] = useState('');
  const [intervalHours, setIntervalHours] = useState('8');
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [showEndDatePicker, setShowEndDatePicker] = useState(false);
  const [showEndTimePicker, setShowEndTimePicker] = useState(false);
  const [instructions, setInstructions] = useState('');
  const [showDoseTip, setShowDoseTip] = useState(false); 

  // Notificaciones
  const [enableNotification, setEnableNotification] = useState(false);
  const [advanceMinutes, setAdvanceMinutes] = useState(15);

  const [saving, setSaving] = useState(false);

  const [loadingEntry, setLoadingEntry] = useState(editing != null);
  // Datos de la entrada que se edita y no tienen campo en el formulario
  const [original, setOriginal] = useState<{ title: string; type?: string; startDate?: string } | null>(null);

  useEffect(() => {
    if (!editing) return;
    let cancelled = false;
    getEntry(editing.source, editing.recordId)
      .then((record) => {
        if (cancelled) return;
        setSelectedChildId(record.childId);
        setEnableNotification(!!record.notification);
        if (editing.source === 'condition') {
          setEventType('CONDITION');
          setSelectedSymptoms(record.tag);
          setNotes(record.notes ?? '');
          setDate(new Date(record.timestamp));
          setOriginal({ title: 'este síntoma' });
        } else if (editing.source === 'vaccine') {
          setEventType('VACCINE');
          setTitle(record.name);
          setVaccineApplied(!!record.appliedAt);
          const when = record.appliedAt ?? record.scheduledFor;
          if (when) setDate(new Date(when));
          setOriginal({ title: record.name });
        } else if (editing.source === 'medicine') {
          setEventType('MEDICINE');
          setTitle(record.name);
          setDosage(record.dosage);
          setIntervalHours(record.intervalHours ? String(record.intervalHours) : '');
          setDate(new Date(record.startDate));
          setEndDate(record.endDate ? new Date(record.endDate) : null);
          setInstructions(record.instructions ?? '');
          setOriginal({ title: record.name, startDate: record.startDate });
        } else {
          // Las vacunas o medicamentos antiguos guardados como evento se editan como evento y conservan su tipo
          setEventType(record.type === 'MEDICAL_APPOINTMENT' ? 'MEDICAL_APPOINTMENT' : 'GENERAL');
          setTitle(record.title);
          setNotes(record.description ?? '');
          setDate(new Date(record.date));
          setOriginal({ title: record.title, type: record.type });
        }
        setLoadingEntry(false);
      })
      .catch((error: Error) => {
        if (cancelled) return;
        Alert.alert('Error', error.message);
        navigation.goBack();
      });
    return () => {
      cancelled = true;
    };
  }, [editId]);

  // Cargar hijos del usuario
  useEffect(() => {
    let cancelled = false;

    async function loadChildren() {
      if (!userId) {
        setLoadingChildren(false);
        return;
      }
      try {
        const res = await fetch(`${API_URL}/user/${userId}`);
        if (!res.ok) throw new Error('Error al cargar datos del usuario');
        const data = await res.json();
        if (!cancelled && Array.isArray(data.children)) {
          setChildren(data.children);
          if (data.children.length > 0) {
            // Al editar ya viene el hijo de la entrada: no se sobrescribe
            setSelectedChildId((current) => current ?? data.children[0].id);
          }
        }
      } catch (err) {
        console.error('Error cargando hijos:', err);
      } finally {
        if (!cancelled) setLoadingChildren(false);
      }
    }

    void loadChildren();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const selectedChild = children.find((c) => c.id === selectedChildId);

  // Selector de fecha nativo
  const openDateModal = (
    currentValue: Date,
    mode: 'date' | 'time',
    onSelect: (selected: Date) => void,
    fallbackIosSetter: (v: boolean) => void,
    maximumDate?: Date,
  ) => {
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: currentValue,
        mode,
        is24Hour: true,
        maximumDate,
        onChange: (event, selected) => {
          if (event.type === 'set' && selected) {
            onSelect(selected);
          }
        },
      });
    } else {
      fallbackIosSetter(true);
    }
  };

  const handleDateChange = (newDate: Date) => {
    const updated = new Date(date);
    updated.setFullYear(newDate.getFullYear(), newDate.getMonth(), newDate.getDate());
    const now = new Date();
    if (eventType === 'CONDITION') {
      const selectedDay = new Date(updated.getFullYear(), updated.getMonth(), updated.getDate());
      const todayDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      if (selectedDay > todayDay) {
        setDate(now);
        return;
      }
    }
    if (eventType === 'VACCINE' && vaccineApplied && updated.getTime() > now.getTime()) {
      const isFutureDay = new Date(newDate).setHours(0, 0, 0, 0) > new Date().setHours(0, 0, 0, 0);
      if (isFutureDay) {
        Alert.alert('Fecha no válida', 'La fecha de una vacuna ya aplicada no puede ser posterior a hoy.');
      } else {
        Alert.alert('Hora no válida', 'La hora no puede ser posterior a la actual para una vacuna ya aplicada.');
      }
      setDate(now);
      return;
    }
    setDate(updated);
  };

  const handleTimeChange = (newTime: Date) => {
    const updated = new Date(date);
    updated.setHours(newTime.getHours(), newTime.getMinutes(), 0, 0);
    const now = new Date();
    if (eventType === 'VACCINE' && vaccineApplied && updated.getTime() > now.getTime()) {
      Alert.alert('Hora no válida', 'No puedes seleccionar una hora posterior a la actual para una vacuna ya aplicada.');
      setDate(now);
      return;
    }
    setDate(updated);
  };

  const handleEndDateChange = (newDate: Date) => {
    const base = endDate ? new Date(endDate) : new Date(date);
    base.setFullYear(newDate.getFullYear(), newDate.getMonth(), newDate.getDate());
    setEndDate(base);
  };

  const handleEndTimeChange = (newTime: Date) => {
    const base = endDate ? new Date(endDate) : new Date(date);
    base.setHours(newTime.getHours(), newTime.getMinutes(), 0, 0);
    setEndDate(base);
  };

  // Manejo de activación de alerta desde el switch
  const handleToggleNotification = async (value: boolean) => {
    if (value) {
      const hasPermission = await checkNotificationPermissions();
      if (!hasPermission) {
        Alert.alert(
          NOTIFICATION_PERMISSION_REQUIRED_TITLE,
          NOTIFICATION_PERMISSION_REQUIRED_MESSAGE,
          [{ text: 'Entendido' }],
        );
        setEnableNotification(false);
        return;
      }
    }
    setEnableNotification(value);
  };

  // Validaciones y Guardado
  const handleSave = async () => {
    if (!selectedChildId) {
      return Alert.alert('Falta el hijo/a', 'Debes seleccionar a qué hijo se asigna este evento.');
    }

    if (eventType === 'CONDITION') {
      if (selectedSymptoms.length === 0) {
        return Alert.alert('Síntoma obligatorio', 'Por favor selecciona al menos un síntoma de la lista.');
      }
    } else {
      if (!title.trim()) {
        return Alert.alert('Campo obligatorio', 'Por favor introduce el nombre o título del registro.');
      }
    }

    if (eventType === 'MEDICINE') {
      if (!dosage.trim()) {
        return Alert.alert('Dosis obligatoria', 'Por favor especifica la dosis (ej. 2.5 ml).');
      }
      const parsedInterval = parseInt(intervalHours, 10);
      if (intervalHours.trim() && (isNaN(parsedInterval) || parsedInterval <= 0)) {
        return Alert.alert('Intervalo no válido', 'El intervalo debe ser un número entero de horas mayor a 0.');
      }
      if (endDate && endDate <= date) {
        return Alert.alert('Fecha de fin inválida', 'La fecha y hora de fin deben ser posteriores a las de inicio.');
      }
    }

    if (eventType === 'VACCINE' && vaccineApplied) {
      const now = new Date();
      if (date.getTime() > now.getTime()) {
        return Alert.alert('Fecha u hora no válida', 'No puedes registrar una vacuna ya aplicada con una fecha u hora posterior a la actual.');
      }
    }

    setSaving(true);

    try {
      if (editing) {
        await saveChanges(editing);
        return;
      }

      if (eventType === 'CONDITION') {
        const res = await fetch(`${API_URL}/condition`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            tag: selectedSymptoms,
            timestamp: date.toISOString(),
            notes: notes.trim() || undefined,
            childId: selectedChildId,
          }),
        });
        if (!res.ok) throw new Error('Error al registrar el síntoma');
        navigation.goBack();
        return;
      }

      // Si el usuario intentó configurar alerta, comprobamos permisos a nivel de sistema del móvil
      let notificationAllowed = false;
      let permissionRestricted = false;

      if (enableNotification) {
        const hasPermissions = await checkNotificationPermissions();
        if (hasPermissions) {
          notificationAllowed = true;
        } else {
          // El sistema detecta la restricción del dispositivo
          permissionRestricted = true;
          notificationAllowed = false;
        }
      }

      let createdId: number | null = null;
      let scheduledNotifTime: Date | null = null;
      let notifTitle = '';
      let notifBody = '';
      let notifType: 'EVENT' | 'VACCINE' | 'MEDICINE' = 'EVENT';

      if (eventType === 'GENERAL' || eventType === 'MEDICAL_APPOINTMENT') {
        const res = await fetch(`${API_URL}/event`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: title.trim(),
            description: notes.trim() || undefined,
            date: date.toISOString(),
            type: eventType,
            childId: selectedChildId,
            notification: notificationAllowed,
          }),
        });
        if (!res.ok) throw new Error('Error al crear el evento');
        const createdEvent = await res.json();
        createdId = createdEvent.id;

        scheduledNotifTime = new Date(date.getTime() - advanceMinutes * 60 * 1000);
        notifTitle = eventType === 'MEDICAL_APPOINTMENT' ? `Cita médica: ${title}` : `Recordatorio: ${title}`;
        notifBody = `Evento para ${selectedChild?.name || 'tu hijo/a'}`;
        notifType = 'EVENT';
      } else if (eventType === 'VACCINE') {
        const res = await fetch(`${API_URL}/vaccine`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: title.trim(),
            childId: selectedChildId,
            appliedAt: vaccineApplied ? date.toISOString() : null,
            scheduledFor: !vaccineApplied ? date.toISOString() : null,
            notification: notificationAllowed,
          }),
        });
        if (!res.ok) throw new Error('Error al registrar la vacuna');
        const createdVaccine = await res.json();
        createdId = createdVaccine.id;

        if (!vaccineApplied) {
          scheduledNotifTime = new Date(date.getTime() - advanceMinutes * 60 * 1000);
          notifTitle = `Recordatorio de vacuna: ${title}`;
          notifBody = `Vacuna programada para ${selectedChild?.name || 'tu hijo/a'}`;
          notifType = 'VACCINE';
        }
      } else if (eventType === 'MEDICINE') {
        const parsedInterval = parseInt(intervalHours, 10);
        const res = await fetch(`${API_URL}/medicine`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: title.trim(),
            dosage: dosage.trim(),
            intervalHours: isNaN(parsedInterval) ? undefined : parsedInterval,
            startDate: date.toISOString(),
            endDate: endDate ? endDate.toISOString() : null,
            instructions: instructions.trim() || undefined,
            childId: selectedChildId,
            notification: notificationAllowed,
          }),
        });
        if (!res.ok) throw new Error('Error al registrar el medicamento');
        const createdMed = await res.json();
        createdId = createdMed.id;

        scheduledNotifTime = new Date(date.getTime() - advanceMinutes * 60 * 1000);
        notifTitle = `Toma de medicación: ${title}`;
        notifBody = `Administrar ${dosage.trim()} a ${selectedChild?.name || 'tu hijo/a'}`;
        notifType = 'MEDICINE';
      }

      // Si los permisos están concedidos y se activó la notificación
      if (notificationAllowed && createdId && scheduledNotifTime) {
        try {
          const uniqueId = notifType === 'EVENT' ? createdId : `${notifType.toLowerCase()}-${createdId}`;
          const parsedInterval = parseInt(intervalHours, 10);
          await scheduleLocalEventNotification({
            eventId: uniqueId,
            itemType: notifType,
            eventType,
            title: notifTitle,
            body: notifBody,
            targetDate: scheduledNotifTime,
            advanceMinutes: 0,
            intervalHours: notifType === 'MEDICINE' && !isNaN(parsedInterval) ? parsedInterval : undefined,
            endDate: notifType === 'MEDICINE' ? endDate : undefined,
          });

          // Registrar también en el backend
          if (userId) {
            await registerBackendNotification({
              userId,
              eventId: notifType === 'EVENT' ? createdId : undefined,
              vaccineId: notifType === 'VACCINE' ? createdId : undefined,
              medicineId: notifType === 'MEDICINE' ? createdId : undefined,
              type: notifType,
              title: notifTitle,
              body: notifBody,
              scheduledAt: scheduledNotifTime.toISOString(),
            });
          }
        } catch (notifErr) {
          console.warn('Error al programar alerta en el dispositivo:', notifErr);
        }
      }

      // Si el dispositivo tenía las notificaciones desactivadas a nivel de sistema:
      // Se despliega el mensaje informativo indicado y se garantiza que el evento
      // se mantiene guardado en la agenda sin bloquear el uso del calendario.
      if (permissionRestricted) {
        Alert.alert(
          NOTIFICATION_PERMISSION_REQUIRED_TITLE,
          `${NOTIFICATION_PERMISSION_REQUIRED_MESSAGE}\n\nEl evento se ha guardado correctamente en tu calendario sin la alerta vinculada.`,
          [
            {
              text: 'Entendido',
              onPress: () => navigation.goBack(),
            },
          ],
          { cancelable: false },
        );
        return;
      }

      navigation.goBack();
    } catch (err: any) {
      console.error('Error guardando evento:', err);
      Alert.alert('Error', err.message || 'No se pudo guardar el registro. Inténtalo de nuevo.');
    } finally {
      setSaving(false);
    }
  };

  const saveChanges = async ({ source, recordId }: NonNullable<typeof editing>) => {
    const childId = selectedChildId!;
    if (source === 'condition') {
      await updateEntry(source, recordId, { tag: selectedSymptoms, timestamp: date.toISOString(), notes: notes.trim(), childId });
      navigation.goBack();
      return;
    }

    const parsedInterval = parseInt(intervalHours, 10);
    const interval = isNaN(parsedInterval) ? null : parsedInterval;
    const data =
      source === 'vaccine'
        ? vaccineApplied
          ? { name: title.trim(), childId, appliedAt: date.toISOString() }
          : { name: title.trim(), childId, appliedAt: null, scheduledFor: date.toISOString() }
        : source === 'medicine'
        ? {
            name: title.trim(),
            dosage: dosage.trim(),
            intervalHours: interval,
            startDate: date.toISOString(),
            endDate: endDate ? endDate.toISOString() : null,
            instructions: instructions.trim(),
            childId,
          }
        : { title: title.trim(), description: notes.trim(), date: date.toISOString(), childId };

    const allowed = enableNotification && (await checkNotificationPermissions());

    // Se guarda sin aviso (cancela los anteriores) y, si procede, se programa de nuevo
    await updateEntry(source, recordId, { ...data, notification: false });
    await disableReminder(source, recordId);

    if (allowed) {
      const childName = selectedChild?.name || 'tu hijo/a';
      const reminderType = source === 'event' ? original?.type ?? eventType : eventType;
      await enableReminder(source, recordId, {
        userId,
        eventType: reminderType,
        title:
          source === 'medicine'
            ? `Toma de medicación: ${title.trim()}`
            : source === 'vaccine'
            ? `Recordatorio de vacuna: ${title.trim()}`
            : reminderType === 'MEDICAL_APPOINTMENT'
            ? `Cita médica: ${title.trim()}`
            : `Recordatorio: ${title.trim()}`,
        body: source === 'medicine' ? `Administrar ${dosage.trim()} a ${childName}` : `Programado para ${childName}`,
        date,
        advanceMinutes,
        intervalHours: interval,
        endDate,
      });
    }

    if (enableNotification && !allowed) {
      Alert.alert(
        NOTIFICATION_PERMISSION_REQUIRED_TITLE,
        `${NOTIFICATION_PERMISSION_REQUIRED_MESSAGE}\n\nLos cambios se han guardado sin la alerta.`,
        [{ text: 'Entendido', onPress: () => navigation.goBack() }],
        { cancelable: false },
      );
      return;
    }
    navigation.goBack();
  };

  const deleteEditedEntry = () => {
    if (editId == null || !original) return;
    confirmDeleteEntry({
      id: editId,
      title: original.title,
      startDate: original.startDate,
      selectedDate: initialDateStr,
      userId,
      onStart: () => setSaving(true),
      onDone: () => navigation.goBack(),
      onFinally: () => setSaving(false),
    });
  };

  const formatDateStr = (d: Date) =>
    `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;

  const formatTimeStr = (d: Date) =>
    `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.background }}>
      <ScreenBackground />
      {/* Cabecera superior idéntica al diseño */}
      <View className="flex-row items-center justify-between px-6 pb-3 pt-5">
        <TouchableOpacity onPress={() => navigation.goBack()} disabled={saving} accessibilityRole="button">
          <Text className="font-figtree text-[16px] text-nanny-text">Cancelar</Text>
        </TouchableOpacity>
        <Text className="font-figtree-medium text-[22px] text-nanny-text">{editing ? 'Editar evento' : 'Añadir evento'}</Text>
        <TouchableOpacity onPress={handleSave} disabled={saving || loadingEntry}>
          {saving ? (
            <ActivityIndicator size="small" color="#46424A" />
          ) : (
            <Text className="font-figtree-medium text-[16px] text-nanny-text">Guardar</Text>
          )}
        </TouchableOpacity>
      </View>

      {loadingEntry ? (
        <ActivityIndicator className="mt-10" color="#46424A" />
      ) : (
      <ScrollView contentContainerStyle={{ padding: 24, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
        {/* Tarjeta de selección de hijo */}
        <View className="mb-6 rounded-[28px] bg-nanny-card p-4" style={SHADOWS.card}>
          <View className="flex-row items-center">
            <View className="mr-3.5 h-12 w-12 items-center justify-center overflow-hidden rounded-full bg-nanny-blue/20">
              {getPenguinAvatar(selectedChild?.avatarUrl) ? <PenguinAvatarArt avatar={getPenguinAvatar(selectedChild?.avatarUrl)!} size={48} /> : selectedChild?.avatarUrl ? <Image source={{ uri: selectedChild.avatarUrl }} className="h-full w-full" resizeMode="cover" /> : <Text className="text-subtitle font-semibold text-nanny-blue">{selectedChild?.name ? selectedChild.name.charAt(0).toUpperCase() : '?'}</Text>}
            </View>
            <View className="flex-1">
              <Text className="text-body font-semibold text-nanny-text">
                {selectedChild?.name ?? 'Selecciona un hijo/a'}
              </Text>
              <Text className="text-caption text-nanny-muted">{editing ? 'Evento de su calendario de salud.' : 'El evento se añadirá a su calendario de salud.'}</Text>
            </View>
          </View>

          {/* Selector de hijos si hay más de 1 */}
          {children.length > 1 && (
            <View className="mt-3 flex-row flex-wrap gap-2 border-t border-nanny-border pt-3">
              {children.map((c) => (
                <TouchableOpacity
                  key={c.id}
                  onPress={() => setSelectedChildId(c.id)}
                  className={`flex-row items-center rounded-full px-3 py-1 border ${
                    selectedChildId === c.id
                      ? 'border-nanny-selected bg-nanny-selected'
                      : 'border-nanny-border bg-nanny-bg'
                  }`}
                >
                  <View className="mr-1.5 h-6 w-6 items-center justify-center overflow-hidden rounded-full bg-white">
                    {getPenguinAvatar(c.avatarUrl) ? <PenguinAvatarArt avatar={getPenguinAvatar(c.avatarUrl)!} size={24} /> : c.avatarUrl ? <Image source={{ uri: c.avatarUrl }} className="h-full w-full" resizeMode="cover" /> : <Text className="text-[11px] font-semibold">{c.name.charAt(0).toUpperCase()}</Text>}
                  </View>
                  <Text
                    className={`text-caption font-semibold ${
                      selectedChildId === c.id ? 'text-nanny-text' : 'text-nanny-muted'
                    }`}
                  >
                    {c.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        {/* Tipo de evento (Cuadrícula 2x2 como en la imagen) */}
        {!editing && (
        <>
        <Text className="mb-3 font-figtree-medium text-[17px] text-nanny-text">Tipo de evento *</Text>
        <View className="mb-6 flex-row flex-wrap justify-between gap-y-3">
          {EVENT_TYPES.map((t) => {
            const isSelected = eventType === t.id;
            return (
              <TouchableOpacity
                key={t.id}
                onPress={() => handleSelectEventType(t.id)}
                className={`w-[48%] flex-row items-center rounded-full border-2 px-5 py-3.5 shadow-sm ${
                  isSelected ? 'border-nanny-selected bg-nanny-selected' : 'border-transparent bg-nanny-card'
                }`}
                accessibilityRole="radio"
                accessibilityState={{ selected: isSelected }}
              >
                <Text className="mr-2.5 text-body">{t.emoji}</Text>
                <Text
                  className={`text-body ${
                    isSelected ? 'font-figtree-semibold text-nanny-text' : 'font-figtree text-nanny-text'
                  }`}
                >
                  {t.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
        </>
        )}

        {/* Selector Desplegable de Síntomas (Solo cuando es CONDITION) */}
        {eventType === 'CONDITION' && (
          <View className="mb-6">
            <Text className="mb-3 font-figtree-medium text-[17px] text-nanny-text">
              Síntomas del niño/a *
            </Text>

            {/* Botón que despliega la lista */}
            <TouchableOpacity
              onPress={() => setIsSymptomsDropdownOpen((prev) => !prev)}
              className="flex-row items-center justify-between rounded-full bg-nanny-card px-6 py-4 shadow-sm"
            >
              <View className="flex-row items-center flex-1 pr-2">
                <Text className="text-body mr-2.5">🤒</Text>
                <Text
                  numberOfLines={1}
                  className={`text-body ${
                    selectedSymptoms.length > 0
                      ? 'font-semibold text-nanny-text'
                      : 'text-nanny-subtle'
                  }`}
                >
                  {selectedSymptoms.length > 0
                    ? `${selectedSymptoms.length} síntoma${
                        selectedSymptoms.length === 1 ? '' : 's'
                      } seleccionado${selectedSymptoms.length === 1 ? '' : 's'}`
                    : 'Toca para abrir la lista de síntomas...'}
                </Text>
              </View>
              <Ionicons
                name={isSymptomsDropdownOpen ? 'chevron-up' : 'chevron-down'}
                size={22}
                color="#5A5A5E"
              />
            </TouchableOpacity>

            {/* Menú desplegable con lista scrolleable y buscador */}
            {isSymptomsDropdownOpen && (
              <View className="mt-2 rounded-2xl border border-nanny-border bg-nanny-bg p-3 shadow-sm">
                {/* Buscador rápido de síntomas */}
                <View className="mb-2.5 flex-row items-center rounded-xl border border-nanny-border bg-nanny-card px-3 py-2">
                  <Ionicons name="search" size={16} color="#5A5A5E" style={{ marginRight: 6 }} />
                  <TextInput
                    value={symptomSearch}
                    onChangeText={setSymptomSearch}
                    placeholder="Buscar síntoma (ej. fiebre, tos...)"
                    placeholderTextColor="#9E9EA3"
                    className="flex-1 text-body text-nanny-text p-0"
                  />
                  {symptomSearch.length > 0 && (
                    <TouchableOpacity onPress={() => setSymptomSearch('')}>
                      <Ionicons name="close-circle" size={16} color="#5A5A5E" />
                    </TouchableOpacity>
                  )}
                </View>

                {/* Lista scrolleable con altura fija */}
                <ScrollView
                  nestedScrollEnabled
                  style={{ maxHeight: 220 }}
                  showsVerticalScrollIndicator
                >
                  {SYMPTOMS_LIST.filter((s) =>
                    s.label.toLowerCase().includes(symptomSearch.toLowerCase())
                  ).map((s) => {
                    const isSel = selectedSymptoms.includes(s.id);
                    return (
                      <TouchableOpacity
                        key={s.id}
                        onPress={() => toggleSymptom(s.id)}
                        className={`flex-row items-center justify-between rounded-xl px-3 py-2.5 mb-1 ${
                          isSel ? 'bg-[#faece7]' : 'bg-transparent'
                        }`}
                      >
                        <View className="flex-row items-center flex-1 pr-2">
                          <Text className="mr-2 text-body">{s.emoji}</Text>
                          <Text
                            className={`text-body ${
                              isSel ? 'font-semibold text-[#cc7a66]' : 'text-nanny-text'
                            }`}
                          >
                            {s.label}
                          </Text>
                        </View>
                        {isSel ? (
                          <Ionicons name="checkmark-circle" size={20} color="#cc7a66" />
                        ) : (
                          <Ionicons name="add-circle-outline" size={20} color="#D0D0CC" />
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>
            )}

            {/* SECCIÓN ABAJO: Síntomas seleccionados */}
            <View className="mt-4">
              <View className="mb-2 flex-row items-center justify-between">
                <Text className="text-caption font-semibold uppercase tracking-wider text-nanny-muted">
                  Síntomas seleccionados ({selectedSymptoms.length})
                </Text>
                {selectedSymptoms.length > 0 && (
                  <TouchableOpacity onPress={() => setSelectedSymptoms([])}>
                    <Text className="text-caption font-medium text-[#cc7a66]">
                      Borrar todos
                    </Text>
                  </TouchableOpacity>
                )}
              </View>

              {selectedSymptoms.length === 0 ? (
                <View className="rounded-2xl border border-dashed border-nanny-border-strong bg-nanny-bg/50 p-4 items-center">
                  <Text className="text-caption text-nanny-muted text-center">
                    Ningún síntoma seleccionado todavía. Toca la lista desplegable de arriba para elegir.
                  </Text>
                </View>
              ) : (
                <View className="flex-row flex-wrap gap-2">
                  {selectedSymptoms.map((symptomId) => {
                    const item = SYMPTOMS_LIST.find((s) => s.id === symptomId);
                    if (!item) return null;
                    return (
                      <View
                        key={item.id}
                        className="flex-row items-center rounded-2xl border border-[#cc7a66] bg-[#faece7] pl-3 pr-2 py-1.5"
                      >
                        <Text className="mr-1.5 text-body">{item.emoji}</Text>
                        <Text className="mr-2 text-body font-semibold text-[#cc7a66]">
                          {item.label}
                        </Text>
                        <TouchableOpacity
                          onPress={() => removeSymptom(item.id)}
                          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        >
                          <Ionicons name="close-circle" size={18} color="#cc7a66" />
                        </TouchableOpacity>
                      </View>
                    );
                  })}
                </View>
              )}
            </View>
          </View>
        )}

        {/* Campo Título / Nombre (No necesario en Síntoma porque se eligen de la lista) */}
        {eventType !== 'CONDITION' && (
          <>
            <Text className="mb-3 font-figtree-medium text-[17px] text-nanny-text">
              {eventType === 'MEDICINE'
                ? 'Nombre del medicamento *'
                : eventType === 'VACCINE'
                ? 'Nombre de la vacuna *'
                : 'Título *'}
            </Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder={
                eventType === 'MEDICINE'
                  ? 'Ej. Apiretal 100 mg/ml'
                  : eventType === 'VACCINE'
                  ? 'Ej. Meningitis B'
                  : eventType === 'MEDICAL_APPOINTMENT'
                  ? 'Ej. Revisión de los 6 meses'
                  : 'Ej. Resfriado común'
              }
              placeholderTextColor="#9E9EA3"
              className="mb-6 rounded-full bg-nanny-card px-6 py-4 shadow-sm text-body text-nanny-text"
            />
          </>
        )}

        {/* Campos adicionales para VACUNA */}
        {eventType === 'VACCINE' && (
          <View className="mb-6">
            <Text className="mb-3 font-figtree-medium text-[17px] text-nanny-text">Estado de la vacuna *</Text>
            <View className="flex-row gap-3">
              {[false, true].map((applied) => {
                const selected = vaccineApplied === applied;
                return (
                  <TouchableOpacity
                    key={String(applied)}
                    onPress={() => {
                      setVaccineApplied(applied);
                      if (applied) {
                        const now = new Date();
                        if (date.getTime() > now.getTime()) {
                          setDate(now);
                        }
                      }
                    }}
                    className={`flex-1 items-center rounded-full py-4 shadow-sm ${
                      selected ? 'bg-nanny-selected' : 'bg-nanny-card'
                    }`}
                  >
                    <Text
                      className="font-figtree text-[16px] text-nanny-text"
                    >
                      {applied ? 'Ya aplicada' : 'Pendiente'}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}

        {/* Campos adicionales para MEDICAMENTO */}
        {eventType === 'MEDICINE' && (
          <>
            <View className="mb-6 flex-row gap-3">
              <View className="flex-1">
                <View className="mb-2 flex-row items-center">
                  <Text className="text-body font-semibold text-nanny-muted">Dosis *</Text>
                  <TouchableOpacity
                    onPress={() => setShowDoseTip((v) => !v)}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    className="ml-1.5"
                  >
                    <Ionicons name="information-circle-outline" size={18} color="#5A5A5E" />
                  </TouchableOpacity>
                </View>
                <TextInput
                  value={dosage}
                  onChangeText={(text) => {
                    setDosage(text);
                    setShowDoseTip(false);
                  }}
                  placeholder="Ej. 2.5 ml"
                  placeholderTextColor="#9E9EA3"
                  className="rounded-full bg-nanny-card px-6 py-4 shadow-sm text-body text-nanny-text"
                />
                {showDoseTip && (
                  <View className="mt-2 rounded-xl bg-nanny-text px-3 py-2">
                    <Text className="text-caption text-white">
                      Indica la cantidad por toma, con su unidad. Ej: 2.5 ml, 1 comprimido, 5 gotas.
                    </Text>
                  </View>
                )}
              </View>
              <View className="flex-1">
                <Text className="mb-3 font-figtree-medium text-[17px] text-nanny-text">Intervalo (horas)</Text>
                <TextInput
                  value={intervalHours}
                  onChangeText={setIntervalHours}
                  keyboardType="numeric"
                  placeholder="Ej. 8"
                  placeholderTextColor="#9E9EA3"
                  className="rounded-full bg-nanny-card px-6 py-4 shadow-sm text-body text-nanny-text"
                />
              </View>
            </View>
          </>
        )}

        {/* Fila Fecha y Hora (igual a la imagen) */}
        <View className="mb-6 flex-row gap-3">
          <View className="flex-1">
            <Text className="mb-3 font-figtree-medium text-[17px] text-nanny-text">
              {eventType === 'MEDICINE'
                ? 'Fecha de inicio *'
                : eventType === 'VACCINE'
                ? vaccineApplied
                  ? 'Fecha de aplicación *'
                  : 'Fecha prevista *'
                : eventType === 'CONDITION'
                ? 'Fecha en que se detectó *'
                : 'Fecha *'}
            </Text>
            <TouchableOpacity
              onPress={() => {
                const maxDate =
                  eventType === 'CONDITION' || (eventType === 'VACCINE' && vaccineApplied)
                    ? new Date()
                    : undefined;
                openDateModal(date, 'date', handleDateChange, setShowDatePicker, maxDate);
              }}
              className="flex-row items-center justify-between rounded-full bg-nanny-card px-6 py-4 shadow-sm"
            >
              <Text className="text-body text-nanny-text">{formatDateStr(date)}</Text>
              <Ionicons name="calendar-outline" size={20} color="#1C1C1E" />
            </TouchableOpacity>
          </View>

          <View className="flex-1">
            <Text className="mb-3 font-figtree-medium text-[17px] text-nanny-text">Hora</Text>
            <TouchableOpacity
              onPress={() => {
                const maxDate = eventType === 'VACCINE' && vaccineApplied ? new Date() : undefined;
                openDateModal(date, 'time', handleTimeChange, setShowTimePicker, maxDate);
              }}
              className="flex-row items-center justify-between rounded-full bg-nanny-card px-6 py-4 shadow-sm"
            >
              <Text className="text-body text-nanny-text">{formatTimeStr(date)}</Text>
              <Ionicons name="time-outline" size={20} color="#1C1C1E" />
            </TouchableOpacity>
          </View>
        </View>

        {/* iOS Pickers */}
        {showDatePicker && (
          <DateTimePicker
            value={date}
            mode="date"
            display="default"
            maximumDate={
              eventType === 'CONDITION' || (eventType === 'VACCINE' && vaccineApplied)
                ? new Date()
                : undefined
            }
            onChange={(_, sel) => {
              setShowDatePicker(false);
              if (sel) handleDateChange(sel);
            }}
          />
        )}
        {showTimePicker && (
          <DateTimePicker
            value={date}
            mode="time"
            display="default"
            maximumDate={eventType === 'VACCINE' && vaccineApplied ? new Date() : undefined}
            onChange={(_, sel) => {
              setShowTimePicker(false);
              if (sel) handleTimeChange(sel);
            }}
          />
        )}

        {/* Fila Fecha y Hora de FIN (Siempre visible para medicamentos, opcional, con fecha y hora) */}
        {eventType === 'MEDICINE' && (
          <View className="mb-6">
            <View className="mb-2 flex-row items-center justify-between">
              <Text className="text-body font-semibold text-nanny-muted">
                Fecha y hora de fin (opcional)
              </Text>
              
            </View>

            <View className="flex-row gap-3">
              <View className="flex-1">
                <TouchableOpacity
                  onPress={() =>
                    openDateModal(
                      endDate || new Date(date),
                      'date',
                      handleEndDateChange,
                      setShowEndDatePicker,
                    )
                  }
                  className="flex-row items-center justify-between rounded-full bg-nanny-card px-6 py-4 shadow-sm"
                >
                  <Text
                    className={`text-body ${
                      endDate ? 'text-nanny-text' : 'text-nanny-subtle'
                    }`}
                  >
                    {endDate ? formatDateStr(endDate) : 'dd/mm/aaaa'}
                  </Text>
                  <Ionicons
                    name="calendar-outline"
                    size={20}
                    color={endDate ? '#1C1C1E' : '#9E9EA3'}
                  />
                </TouchableOpacity>
              </View>

              <View className="flex-1">
                <TouchableOpacity
                  onPress={() =>
                    openDateModal(
                      endDate || new Date(date),
                      'time',
                      handleEndTimeChange,
                      setShowEndTimePicker,
                    )
                  }
                  className="flex-row items-center justify-between rounded-full bg-nanny-card px-6 py-4 shadow-sm"
                >
                  <Text
                    className={`text-body ${
                      endDate ? 'text-nanny-text' : 'text-nanny-subtle'
                    }`}
                  >
                    {endDate ? formatTimeStr(endDate) : '--:--'}
                  </Text>
                  <Ionicons
                    name="time-outline"
                    size={20}
                    color={endDate ? '#1C1C1E' : '#9E9EA3'}
                  />
                </TouchableOpacity>
              </View>
            </View>
            <Text className="mt-1.5 text-caption text-nanny-muted">
              Déjalo en blanco si se trata de un tratamiento continuo o crónico.
            </Text>
            {endDate && (
              <TouchableOpacity onPress={() => setEndDate(null)} className="mt-2 self-start" accessibilityRole="button">
                <Text className="text-caption font-semibold text-nanny-red">Quitar fecha de fin</Text>
              </TouchableOpacity>
            )}

            {/* Pickers iOS para Fin */}
            {showEndDatePicker && (
              <DateTimePicker
                value={endDate || new Date(date)}
                mode="date"
                display="default"
                onChange={(_, sel) => {
                  setShowEndDatePicker(false);
                  if (sel) handleEndDateChange(sel);
                }}
              />
            )}
            {showEndTimePicker && (
              <DateTimePicker
                value={endDate || new Date(date)}
                mode="time"
                display="default"
                onChange={(_, sel) => {
                  setShowEndTimePicker(false);
                  if (sel) handleEndTimeChange(sel);
                }}
              />
            )}
          </View>
        )}

        {/* Notas para Evento / Instrucciones para Medicamento / Notas para Síntoma */}
        {eventType === 'MEDICINE' ? (
          <View className="mb-6">
            <Text className="mb-3 font-figtree-medium text-[17px] text-nanny-text">Instrucciones</Text>
            <TextInput
              value={instructions}
              onChangeText={setInstructions}
              placeholder="Ej. Tomar después de las comidas o con abundante agua"
              placeholderTextColor="#9E9EA3"
              multiline
              numberOfLines={3}
              style={{ minHeight: 80, textAlignVertical: 'top' }}
              className="rounded-[24px] bg-nanny-card px-5 py-4 font-figtree text-[16px] text-nanny-text shadow-sm"
            />
          </View>
        ) : eventType === 'CONDITION' ? (
          <View className="mb-6">
            <Text className="mb-3 font-figtree-medium text-[17px] text-nanny-text">Notas sobre los síntomas</Text>
            <TextInput
              value={notes}
              onChangeText={setNotes}
              placeholder="Describe lo que quieras: intensidad, temperatura, comportamiento, indicaciones..."
              placeholderTextColor="#9E9EA3"
              multiline
              numberOfLines={4}
              style={{ minHeight: 100, textAlignVertical: 'top' }}
              className="rounded-[24px] bg-nanny-card px-5 py-4 font-figtree text-[16px] text-nanny-text shadow-sm"
            />
          </View>
        ) : eventType !== 'VACCINE' ? (
          <View className="mb-6">
            <Text className="mb-3 font-figtree-medium text-[17px] text-nanny-text">Notas</Text>
            <TextInput
              value={notes}
              onChangeText={setNotes}
              placeholder="Añade indicaciones o información relevante"
              placeholderTextColor="#9E9EA3"
              multiline
              numberOfLines={4}
              style={{ minHeight: 100, textAlignVertical: 'top' }}
              className="rounded-[24px] bg-nanny-card px-5 py-4 font-figtree text-[16px] text-nanny-text shadow-sm"
            />
          </View>
        ) : null}

        {/* Control de Notificaciones (No disponible para Síntomas) */}
        {eventType !== 'CONDITION' && (
          <View className="mb-8 rounded-[28px] bg-nanny-card p-5" style={SHADOWS.card}>
            <View className="flex-row items-center justify-between">
              <View className="flex-1 pr-3">
                <Text className="text-body font-semibold text-nanny-text">Recordatorio</Text>
                <Text className="text-caption text-nanny-muted">
                  {eventType === 'MEDICINE'
                    ? 'Aviso para la toma según la pauta'
                    : 'Recibe una alerta en tu dispositivo'}
                </Text>
              </View>
              <Switch
                value={enableNotification}
                onValueChange={handleToggleNotification}
                trackColor={{ false: '#E6E6E3', true: '#46424A' }}
              />
            </View>

            {enableNotification && (
              <View className="mt-4 border-t border-nanny-border pt-4">
                <Text className="mb-2.5 text-caption font-semibold uppercase tracking-wider text-nanny-muted">
                  Antelación del aviso
                </Text>
                <View className="flex-row flex-wrap gap-2">
                  {NOTIFICATION_ADVANCES.map((item) => {
                    const selected = advanceMinutes === item.minutes;
                    return (
                      <TouchableOpacity
                        key={item.minutes}
                        onPress={() => setAdvanceMinutes(item.minutes)}
                        className={`rounded-full px-3 py-1.5 border ${
                          selected
                            ? 'border-nanny-selected bg-nanny-selected'
                            : 'border-nanny-border bg-nanny-bg'
                        }`}
                      >
                        <Text
                          className={`text-caption font-medium ${
                            selected ? 'text-nanny-text' : 'text-nanny-muted'
                          }`}
                        >
                          {item.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {eventType === 'MEDICINE' && (
                  <Text className="mt-3 text-caption italic text-nanny-muted">
                    ℹ️ Se programará la alerta para la próxima toma. Una vez enviada, el sistema programará la siguiente automáticamente sin saturar tu calendario.
                  </Text>
                )}

                <TouchableOpacity
                  onPress={async () => {
                    try {
                      await Notifications.requestPermissionsAsync();
                      if (Platform.OS === 'android') {
                        await Notifications.setNotificationChannelAsync('default', {
                          name: 'default',
                          importance: Notifications.AndroidImportance.MAX,
                          vibrationPattern: [0, 250, 250, 250],
                          lightColor: '#46424A',
                          sound: 'default',
                        }).catch(() => {});
                      }
                      await Notifications.scheduleNotificationAsync({
                        content: {
                          title: '🔔 Alerta de prueba',
                          body: '¡Las alertas funcionan perfectamente en tu dispositivo!',
                          sound: 'default',
                          priority: Notifications.AndroidNotificationPriority.HIGH,
                        },
                        trigger: {
                          type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
                          seconds: 2,
                          channelId: 'default',
                        },
                      });
                      Alert.alert('Prueba en curso', 'En 2 segundos sonará la alerta en tu dispositivo.');
                    } catch (e: any) {
                      Alert.alert('Error', e?.message || 'Error desconocido');
                    }
                  }}
                  className="mt-3.5 flex-row items-center justify-center rounded-xl border border-nanny-blue bg-nanny-soft py-2.5 px-4"
                >
                  <Ionicons name="notifications-outline" size={16} color="#46424A" />
                  <Text className="ml-2 text-caption font-semibold text-nanny-blue">
                    Probar alerta ahora (sonará en 2s)
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}
        {editing && (
          <TouchableOpacity
            onPress={deleteEditedEntry}
            disabled={saving}
            className="flex-row items-center justify-center rounded-full bg-nanny-card py-4 shadow-sm"
            accessibilityRole="button"
            accessibilityLabel="Eliminar evento"
          >
            <Ionicons name="trash-outline" size={20} color={COLORS.danger} />
            <Text style={{ color: COLORS.danger }} className="ml-2 font-figtree-semibold text-[16px]">Eliminar evento</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
      )}
    </SafeAreaView>
  );
}
