import React from 'react';
import { Keyboard, Pressable, StyleSheet } from 'react-native';

/**
 * Zona transparente que ocupa todo el fondo oscuro de un modal: al tocar fuera de la
 * ventana se cierra. Va como primer hijo del contenedor del fondo, para que la ventana
 * (que se pinta encima) siga recibiendo sus propios toques.
 * Con disabled (p. ej. mientras se guarda) tocar fuera no hace nada.
 */
export default function ModalBackdrop({ onPress, disabled = false }: { onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable
      style={StyleSheet.absoluteFill}
      onPress={() => {
        if (disabled) return;
        Keyboard.dismiss();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel="Cerrar"
    />
  );
}
