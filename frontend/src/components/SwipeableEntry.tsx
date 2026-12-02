import React, { useRef, type RefObject } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ReanimatedSwipeable, { type SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';
import { COLORS } from '../theme';

type Props = {
  children: React.ReactNode;
  // Fila abierta en ese momento, compartida por la lista para que solo haya una
  openRow: RefObject<SwipeableMethods | null>;
  onEdit: () => void;
  onDelete: () => void;
};

// Atajo como en el iPhone: al deslizar a la izquierda aparecen "Editar" y "Eliminar".
// Deslizar solo enseña los botones; nunca borra por sí mismo.
export default function SwipeableEntry({ children, openRow, onEdit, onDelete }: Props) {
  const row = useRef<SwipeableMethods>(null);

  const press = (action: () => void) => () => {
    row.current?.close();
    action();
  };

  return (
    <ReanimatedSwipeable
      ref={row}
      friction={1.5}
      rightThreshold={50}
      overshootRight={false}
      containerStyle={{ marginTop: 16 }}
      onSwipeableWillOpen={() => {
        if (openRow.current !== row.current) openRow.current?.close();
        openRow.current = row.current;
      }}
      renderRightActions={() => (
        <View className="ml-2 flex-row gap-2">
          <Action label="Editar" icon="create-outline" color={COLORS.primary} onPress={press(onEdit)} />
          <Action label="Eliminar" icon="trash-outline" color={COLORS.danger} onPress={press(onDelete)} />
        </View>
      )}
    >
      {children}
    </ReanimatedSwipeable>
  );
}

function Action({ label, icon, color, onPress }: {
  label: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  color: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={{ backgroundColor: color, width: 76 }}
      className="items-center justify-center rounded-2xl active:opacity-80"
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <Ionicons name={icon} size={22} color="#ffffff" />
      <Text className="mt-1 font-figtree-semibold text-[12px] text-white">{label}</Text>
    </Pressable>
  );
}
