import React from 'react';
import { Image, Pressable, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS } from '../theme';

const DAYS_LONG = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const MONTHS_LONG_ES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

// "Martes, 1 de diciembre"
function formatToday(date: Date) {
  return `${DAYS_LONG[date.getDay()]}, ${date.getDate()} de ${MONTHS_LONG_ES[date.getMonth()]}`;
}

/**
 * Cabecera de las pantallas principales (mockup "Perfil de Leo"), apoyada
 * directamente sobre el degradado de ScreenBackground: arriba la fecha y el
 * selector "Perfil de X ⌄"; a la derecha los botones extra y el avatar del
 * usuario (ambos abren el selector de usuarios). Debajo, título grande,
 * subtítulo e ilustración. Ocupa también la zona de la barra de estado, así
 * que la pantalla no debe añadir el padding superior.
 */
export default function HeroHeader({
  title,
  subtitle,
  userName,
  avatarUrl,
  onProfilePress,
  illustration,
  actions,
}: {
  title: string;
  subtitle?: string;
  /** Nombre del usuario activo; sin él se muestra "Elegir perfil" */
  userName?: string | null;
  avatarUrl?: string | null;
  /** Abre el selector de usuarios; sin él no se muestran selector ni avatar */
  onProfilePress?: () => void;
  illustration?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const profileLabel = userName ? `Perfil de ${userName}` : 'Elegir perfil';

  return (
    <View style={{ paddingTop: insets.top + 16 }}>
      <View className="min-h-[48px] flex-row items-start justify-between gap-3 px-6">
        <View className="flex-1">
          <Text className="font-figtree text-[14px] leading-[18px] text-nanny-text">{formatToday(new Date())}</Text>
          {onProfilePress && (
            <Pressable
              onPress={onProfilePress}
              accessibilityRole="button"
              accessibilityLabel={`${profileLabel}. Cambiar de usuario`}
              className="mt-1 flex-row items-center self-start"
            >
              <Text className="font-figtree-medium text-[22px] leading-[28px] text-nanny-text">{profileLabel}</Text>
              <Ionicons name="chevron-down" size={20} color={COLORS.text} style={{ marginLeft: 6 }} />
            </Pressable>
          )}
        </View>
        <View className="flex-row items-center gap-3">
          {actions}
          {onProfilePress && (
            <TouchableOpacity
              onPress={onProfilePress}
              accessibilityRole="button"
              accessibilityLabel="Cambiar de usuario o editar mi perfil"
              className="h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-nanny-placeholder"
            >
              {avatarUrl ? (
                <Image source={{ uri: avatarUrl }} style={{ width: '100%', height: '100%' }} />
              ) : (
                <Ionicons name="person" size={18} color="#ffffff" />
              )}
            </TouchableOpacity>
          )}
        </View>
      </View>
      <View className="flex-row items-end">
        <View className="flex-1 pb-6 pl-6 pr-2 pt-6">
          <Text className="font-figtree-medium text-[34px] leading-[40px] text-nanny-text">{title}</Text>
          {subtitle && (
            <Text className="mt-1 font-figtree text-[15px] leading-[20px] text-nanny-muted">{subtitle}</Text>
          )}
        </View>
        {illustration && <View className="pr-4">{illustration}</View>}
      </View>
    </View>
  );
}
