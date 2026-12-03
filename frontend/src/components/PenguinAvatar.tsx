import React from 'react';
import { Image, ImageSourcePropType, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../theme';
import { ScaledModal } from './TabletViewport';

/**
 * Avatares predefinidos de los hijos (estilo "perfil de Netflix"): seis pingüinos
 * ilustrados con un complemento distinto sobre un fondo de color. El avatar elegido se
 * guarda en Child.avatarUrl como "penguin:1" ... "penguin:6"; cualquier otro valor (URL o
 * data URI antiguo) se sigue mostrando como imagen normal.
 */

export type PenguinAvatarOption = { id: string; label: string; image: ImageSourcePropType };

export const PENGUIN_AVATARS: PenguinAvatarOption[] = [
  { id: 'penguin:1', label: 'Pingüino con chistera', image: require('../../assets/penguin-avatar-1.jpg') },
  { id: 'penguin:2', label: 'Pingüino con lazo', image: require('../../assets/penguin-avatar-2.jpg') },
  { id: 'penguin:3', label: 'Pingüino con sombrero de flor', image: require('../../assets/penguin-avatar-3.jpg') },
  { id: 'penguin:4', label: 'Pingüino con gorra de hélice', image: require('../../assets/penguin-avatar-4.jpg') },
  { id: 'penguin:5', label: 'Pingüino con gafas de sol', image: require('../../assets/penguin-avatar-5.jpg') },
  { id: 'penguin:6', label: 'Pingüino sin accesorio', image: require('../../assets/penguin-avatar-6.jpg') },
];

export function getPenguinAvatar(value?: string | null) {
  return PENGUIN_AVATARS.find((option) => option.id === value) ?? null;
}

// Imagen del pingüino recortada en círculo, ajustada al hueco (size x size) donde se use
export function PenguinAvatarArt({ avatar, size = 72 }: { avatar: PenguinAvatarOption; size?: number }) {
  return (
    <View
      style={{ width: size, height: size, borderRadius: size / 2 }}
      className="overflow-hidden"
      accessibilityLabel={avatar.label}
    >
      <Image source={avatar.image} style={{ width: size, height: size }} resizeMode="cover" />
    </View>
  );
}

// Selector en una hoja inferior: cuadrícula de avatares con el actual marcado
export function PenguinAvatarPicker({
  visible,
  selected,
  onSelect,
  onClose,
}: {
  visible: boolean;
  selected: string | null;
  onSelect: (id: string) => void;
  onClose: () => void;
}) {
  return (
    <ScaledModal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity activeOpacity={1} onPress={onClose} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'flex-end' }}>
        <TouchableOpacity activeOpacity={1} className="rounded-t-[32px] bg-white px-6 pb-10 pt-6">
          <View className="mb-5 flex-row items-center justify-between">
            <Text style={{ color: COLORS.text }} className="font-figtree-medium text-[20px]">Elige un avatar</Text>
            <TouchableOpacity onPress={onClose} hitSlop={10} accessibilityRole="button" accessibilityLabel="Cerrar">
              <Ionicons name="close" size={24} color={COLORS.text} />
            </TouchableOpacity>
          </View>
          <View className="flex-row flex-wrap justify-between gap-y-5">
            {PENGUIN_AVATARS.map((option) => {
              const active = option.id === selected;
              return (
                <TouchableOpacity
                  key={option.id}
                  onPress={() => { onSelect(option.id); onClose(); }}
                  accessibilityRole="button"
                  accessibilityLabel={option.label}
                  accessibilityState={{ selected: active }}
                  style={{ width: '31%', borderColor: active ? COLORS.primary : 'transparent' }}
                  className="items-center rounded-[24px] border-2 py-3"
                >
                  <PenguinAvatarArt avatar={option} size={80} />
                  {active && (
                    <View className="absolute right-1 top-1 h-6 w-6 items-center justify-center rounded-full" style={{ backgroundColor: COLORS.primary }}>
                      <Ionicons name="checkmark" size={15} color="#fff" />
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </TouchableOpacity>
      </TouchableOpacity>
    </ScaledModal>
  );
}
