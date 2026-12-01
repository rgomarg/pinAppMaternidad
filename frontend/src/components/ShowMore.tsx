import React, { createContext, useContext, useEffect, useState } from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SHADOWS } from '../theme';

// Las listas de la ficha del hijo enseñan 5 elementos y cargan de 5 en 5 con "Ver más".
export const PAGE = 5;

// Cuando este valor cambia (al salir de la pestaña) todas las listas vuelven a mostrar solo 5.
export const CollapseResetContext = createContext(0);

export function useVisibleCount(resetDeps: unknown[] = []) {
  const resetKey = useContext(CollapseResetContext);
  const [visible, setVisible] = useState(PAGE);
  useEffect(() => { setVisible(PAGE); }, [resetKey, ...resetDeps]); // eslint-disable-line react-hooks/exhaustive-deps
  return [visible, setVisible] as const;
}

// Botón "Ver más" centrado bajo la lista
export function ShowMoreButton({ onPress, loading = false }: { onPress: () => void; loading?: boolean }) {
  return (
    <View className="mb-1 mt-1 items-center">
      <TouchableOpacity
        onPress={onPress}
        disabled={loading}
        activeOpacity={0.8}
        accessibilityRole="button"
        accessibilityLabel="Ver más"
        style={SHADOWS.field}
        className="min-w-[140px] flex-row items-center justify-center rounded-full bg-nanny-card px-6 py-3"
      >
        {loading ? (
          <ActivityIndicator size="small" color={COLORS.primary} />
        ) : (
          <>
            <Text style={{ color: COLORS.text }} className="font-figtree-medium text-[15px]">Ver más</Text>
            <Ionicons name="chevron-down" size={16} color={COLORS.text} style={{ marginLeft: 6 }} />
          </>
        )}
      </TouchableOpacity>
    </View>
  );
}
