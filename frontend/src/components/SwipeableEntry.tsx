import React, { useRef, type RefObject } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ReanimatedSwipeable, { type SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { COLORS } from '../theme';

const ACTION_WIDTH = 68;
const GAP = 8;
// Dos botones, el hueco entre ellos y el que los separa de la tarjeta
const ACTIONS_WIDTH = ACTION_WIDTH * 2 + GAP + 10;

type Props = {
  children: React.ReactNode;
  // Elemento a la derecha de la tarjeta (la campana): sale y se desvanece al deslizar
  trailing?: React.ReactNode;
  // Fila abierta en ese momento, compartida por la lista para que solo haya una
  openRow: RefObject<SwipeableMethods | null>;
  onEdit: () => void;
  onDelete: () => void;
};

// Atajo como en el iPhone: al deslizar hacia la derecha aparecen "Editar" y "Eliminar" a la
// izquierda. Deslizar solo enseña los botones; nunca borra por sí mismo.
export default function SwipeableEntry({ children, trailing, openRow, onEdit, onDelete }: Props) {
  const row = useRef<SwipeableMethods>(null);
  // Cuánto se ha desplazado la fila; mueve a la vez los botones y la campana
  const offset = useSharedValue(0);

  const trailingStyle = useAnimatedStyle(() => ({
    opacity: interpolate(offset.value, [0, ACTIONS_WIDTH * 0.45], [1, 0], Extrapolation.CLAMP),
    transform: [
      { translateX: interpolate(offset.value, [0, ACTIONS_WIDTH], [0, 40], Extrapolation.CLAMP) },
      { scale: interpolate(offset.value, [0, ACTIONS_WIDTH * 0.45], [1, 0.5], Extrapolation.CLAMP) },
    ],
  }));

  const press = (action: () => void) => () => {
    row.current?.close();
    action();
  };

  return (
    <ReanimatedSwipeable
      ref={row}
      friction={1}
      leftThreshold={48}
      overshootLeft={false}
      // Margen antes de activar el gesto, para no abrir filas sin querer al hacer scroll
      dragOffsetFromLeft={16}
      // La tarjeta puede salir hasta el borde de la pantalla en vez de cortarse en el margen
      containerStyle={{ marginTop: 14, overflow: 'visible' }}
      onSwipeableWillOpen={() => {
        if (openRow.current !== row.current) openRow.current?.close();
        openRow.current = row.current;
      }}
      renderLeftActions={(_, translation) => (
        <Actions translation={translation} offset={offset} onEdit={press(onEdit)} onDelete={press(onDelete)} />
      )}
    >
      <View className="flex-row items-center">
        {children}
        {trailing && <Animated.View style={trailingStyle}>{trailing}</Animated.View>}
      </View>
    </ReanimatedSwipeable>
  );
}

function Actions({ translation, offset, onEdit, onDelete }: {
  translation: SharedValue<number>;
  offset: SharedValue<number>;
  onEdit: () => void;
  onDelete: () => void;
}) {
  useAnimatedReaction(
    () => translation.value,
    (value) => {
      offset.value = value;
    },
  );

  // Con la fila cerrada son totalmente invisibles: no asoman por detrás de la tarjeta
  const containerStyle = useAnimatedStyle(() => ({
    opacity: interpolate(offset.value, [0, 28], [0, 1], Extrapolation.CLAMP),
  }));

  return (
    <Animated.View style={[{ width: ACTIONS_WIDTH, flexDirection: 'row', gap: GAP }, containerStyle]}>
      <Action label="Editar" icon="create-outline" background={COLORS.selected} color={COLORS.text} offset={offset} from={0} onPress={onEdit} />
      <Action label="Eliminar" icon="trash-outline" background="#F8DDD6" color={COLORS.danger} offset={offset} from={ACTION_WIDTH * 0.5} onPress={onDelete} />
    </Animated.View>
  );
}

function Action({ label, icon, background, color, offset, from, onPress }: {
  label: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  background: string;
  color: string;
  offset: SharedValue<number>;
  from: number; // desplazamiento a partir del cual empieza a crecer
  onPress: () => void;
}) {
  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(offset.value, [from, ACTIONS_WIDTH], [0.4, 1], Extrapolation.CLAMP) }],
  }));

  return (
    <Pressable
      onPress={onPress}
      style={{ backgroundColor: background, width: ACTION_WIDTH }}
      className="items-center justify-center rounded-2xl active:opacity-70"
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <Animated.View style={[{ alignItems: 'center' }, iconStyle]}>
        <View className="h-10 w-10 items-center justify-center rounded-full bg-white">
          <Ionicons name={icon} size={20} color={color} />
        </View>
        <Text style={{ color }} className="mt-1.5 font-figtree-semibold text-[12px]">{label}</Text>
      </Animated.View>
    </Pressable>
  );
}
