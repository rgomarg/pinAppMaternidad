import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { adminApi, type AdminReport, type AdminThread, type AdminUser } from '../../api/admin';
import { COLORS, SHADOWS } from '../../theme';

type Summary = { users: AdminUser[]; threads: AdminThread[]; reports: AdminReport[] };

// Pantalla de inicio del administrador: no tiene hijos, así que en lugar de los datos
// de crecimiento ve un resumen de la moderación del foro y accesos directos al panel.
export default function AdminHome({ adminId }: { adminId: number }) {
  const navigation = useNavigation<any>();
  const [summary, setSummary] = useState<Summary | null>(null);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      setError(null);
      Promise.all([adminApi.getUsers(adminId), adminApi.getThreads(adminId), adminApi.getReports(adminId)])
        .then(([users, threads, reports]) => !cancelled && setSummary({ users, threads, reports }))
        .catch((e) => !cancelled && setError(e instanceof Error ? e.message : 'No se pudo cargar el resumen.'));
      return () => {
        cancelled = true;
      };
    }, [adminId]),
  );

  const openPanel = (tab: 'threads' | 'users' | 'reports') =>
    navigation.navigate('Foro', {
      screen: 'AdminPanel',
      params: { tab, from: 'home', openedAt: Date.now() },
      initial: false,
    });

  if (error) return <Text className="font-figtree mt-12 text-center text-body text-nanny-muted">{error}</Text>;
  if (!summary) return <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 48 }} />;

  const count = <T extends { status: string }>(items: T[], status: string) =>
    items.filter((item) => item.status === status).length;

  return (
    <View>
      <Text className="mb-3 font-figtree-semibold text-body uppercase tracking-wider text-nanny-muted">Foro</Text>
      <View className="mb-6 flex-row flex-wrap gap-3">
        <StatTile label="Hilos visibles" value={count(summary.threads, 'VISIBLE')} icon="chatbubbles-outline" />
        <StatTile label="Hilos eliminados" value={count(summary.threads, 'DELETED')} icon="trash-outline" alert />
        <StatTile
          label="Ocultos por bloqueo"
          value={count(summary.threads, 'AUTHOR_BLOCKED')}
          icon="eye-off-outline"
          alert
        />
        <StatTile label="Ocultos por reporte" value={count(summary.threads, 'HIDDEN')} icon="flag-outline" />
        <StatTile label="Reportes pendientes" value={count(summary.reports, 'PENDING')} icon="alert-circle-outline" alert />
      </View>

      <Text className="mb-3 font-figtree-semibold text-body uppercase tracking-wider text-nanny-muted">Usuarios</Text>
      <View className="mb-6 flex-row flex-wrap gap-3">
        <StatTile label="Usuarios activos" value={count(summary.users, 'ACTIVE')} icon="people-outline" />
        <StatTile label="Usuarios bloqueados" value={count(summary.users, 'BLOCKED')} icon="ban-outline" alert />
      </View>

      <Text className="mb-3 font-figtree-semibold text-body uppercase tracking-wider text-nanny-muted">Acciones</Text>
      <ShortcutButton
        icon="shield-checkmark-outline"
        title="Moderar hilos"
        subtitle="Buscar, eliminar o restaurar hilos del foro"
        onPress={() => openPanel('threads')}
      />
      <ShortcutButton
        icon="flag-outline"
        title="Revisar reportes"
        subtitle="Aceptar o rechazar los reportes de hilos y mensajes"
        onPress={() => openPanel('reports')}
      />
      <ShortcutButton
        icon="person-remove-outline"
        title="Gestionar usuarios"
        subtitle="Bloquear o desbloquear usuarios y su contenido"
        onPress={() => openPanel('users')}
      />
      <ShortcutButton
        icon="chatbubbles-outline"
        title="Ir al foro"
        subtitle="Ver el foro como lo ven las familias y moderar desde él"
        onPress={() => navigation.navigate('Foro', { screen: 'ThreadList' })}
      />
    </View>
  );
}

function StatTile({
  label,
  value,
  icon,
  alert = false,
}: {
  label: string;
  value: number;
  icon: keyof typeof Ionicons.glyphMap;
  alert?: boolean;
}) {
  const highlighted = alert && value > 0;
  return (
    <View style={[{ width: '47%' }, SHADOWS.card]} className="rounded-3xl bg-nanny-card p-4">
      <Ionicons name={icon} size={18} color={highlighted ? COLORS.red : COLORS.primary} />
      <Text className={`mt-2 font-figtree-bold text-title ${highlighted ? 'text-nanny-red' : 'text-nanny-text'}`}>{value}</Text>
      <Text className="font-figtree-medium text-body text-nanny-muted" numberOfLines={2}>{label}</Text>
    </View>
  );
}

function ShortcutButton({
  icon,
  title,
  subtitle,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      className="mb-3 flex-row items-center rounded-3xl bg-white p-5" style={SHADOWS.card}
      accessibilityRole="button"
      accessibilityLabel={title}
    >
      <View className="h-10 w-10 items-center justify-center rounded-full bg-nanny-blue/15">
        <Ionicons name={icon} size={20} color={COLORS.primary} />
      </View>
      <View className="ml-4 flex-1">
        <Text className="font-figtree-semibold text-body text-nanny-text">{title}</Text>
        <Text className="font-figtree text-body text-nanny-muted">{subtitle}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={COLORS.muted} />
    </TouchableOpacity>
  );
}
