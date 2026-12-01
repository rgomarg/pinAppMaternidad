import React from 'react';
import { Modal, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { Gradients, PenguinFigure } from './Penguin';
import { COLORS } from '../theme';

/**
 * Avatares predefinidos de los hijos (estilo "perfil de Netflix"): cuatro pingüinos
 * con un complemento distinto sobre un fondo de color. El avatar elegido se guarda en
 * Child.avatarUrl como "penguin:1" ... "penguin:4"; cualquier otro valor (URL o data URI
 * antiguo) se sigue mostrando como imagen normal.
 */

const LINE = '#2A2A2E';

export type PenguinAvatarOption = { id: string; label: string; bg: string };

export const PENGUIN_AVATARS: PenguinAvatarOption[] = [
  { id: 'penguin:1', label: 'Pingüino con gorro', bg: '#CFE7F9' },
  { id: 'penguin:2', label: 'Pingüino con bufanda', bg: '#F8F0CF' },
  { id: 'penguin:3', label: 'Pingüino con lazo', bg: '#F9E1E6' },
  { id: 'penguin:4', label: 'Pingüino con gafas', bg: '#E3F1E6' },
];

export function getPenguinAvatar(value?: string | null) {
  return PENGUIN_AVATARS.find((option) => option.id === value) ?? null;
}

// Complementos dibujados en las coordenadas locales del pingüino (caja 100 x 132)
function Accessory({ n }: { n: number }) {
  switch (n) {
    case 1: // gorro de lana con pompón
      return (
        <G>
          <Path d="M17 19 C13 -9 87 -9 83 19 C68 15 32 15 17 19 Z" fill="#E2566B" stroke={LINE} strokeWidth={1.5} strokeLinejoin="round" />
          <Rect x={15} y={14} width={70} height={8} rx={4} fill="#F4F4F2" stroke={LINE} strokeWidth={1.5} />
          <Circle cx={50} cy={-5} r={7} fill="#F4F4F2" stroke={LINE} strokeWidth={1.5} />
        </G>
      );
    case 2: // bufanda
      return (
        <G>
          <Path d="M64 58 L76 58 L80 88 L66 85 Z" fill="#E8A13A" stroke={LINE} strokeWidth={1.5} strokeLinejoin="round" />
          <Path d="M12 46 C30 58 70 58 88 46 L90 58 C70 70 30 70 10 58 Z" fill="#F2B84B" stroke={LINE} strokeWidth={1.5} strokeLinejoin="round" />
          <Path d="M30 55 L32 66 M50 58 L51 69 M70 55 L71 66" stroke="#E8A13A" strokeWidth={3} strokeLinecap="round" />
        </G>
      );
    case 3: // lazo rosa en la cabeza
      return (
        <G>
          <Path d="M50 4 L26 -8 L26 14 Z" fill="#E86FA0" stroke={LINE} strokeWidth={1.5} strokeLinejoin="round" />
          <Path d="M50 4 L74 -8 L74 14 Z" fill="#E86FA0" stroke={LINE} strokeWidth={1.5} strokeLinejoin="round" />
          <Circle cx={50} cy={4} r={5.5} fill="#F28DB4" stroke={LINE} strokeWidth={1.5} />
        </G>
      );
    default: // gafas redondas
      return (
        <G>
          <Circle cx={38} cy={26} r={10} fill="#FFFFFF" fillOpacity={0.35} stroke={LINE} strokeWidth={2} />
          <Circle cx={62} cy={26} r={10} fill="#FFFFFF" fillOpacity={0.35} stroke={LINE} strokeWidth={2} />
          <Path d="M48 25 C49.5 23 50.5 23 52 25" stroke={LINE} strokeWidth={2} fill="none" strokeLinecap="round" />
          <Path d="M28 24 L12 20 M72 24 L88 20" stroke={LINE} strokeWidth={2} strokeLinecap="round" />
        </G>
      );
  }
}

// Círculo con el pingüino elegido (cabeza y tronco, sin patas)
export function PenguinAvatarArt({ avatar, size = 72 }: { avatar: PenguinAvatarOption; size?: number }) {
  const n = Number(avatar.id.split(':')[1]);
  const gradientId = `pgAvatar${n}`;
  return (
    <View
      style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: avatar.bg }}
      className="items-center justify-center overflow-hidden"
      accessibilityLabel={avatar.label}
    >
      <Svg width={size} height={size} viewBox="-8 -16 116 116">
        <Gradients id={gradientId} />
        <PenguinFigure id={gradientId} x={0} y={4} feet={false} />
        <G transform="translate(0 4)">
          <Accessory n={n} />
        </G>
      </Svg>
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
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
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
                  style={{ width: '47%', borderColor: active ? COLORS.primary : 'transparent' }}
                  className="items-center rounded-[28px] border-2 py-4"
                >
                  <PenguinAvatarArt avatar={option} size={96} />
                  {active && (
                    <View className="absolute right-3 top-3 h-6 w-6 items-center justify-center rounded-full" style={{ backgroundColor: COLORS.primary }}>
                      <Ionicons name="checkmark" size={15} color="#fff" />
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}
