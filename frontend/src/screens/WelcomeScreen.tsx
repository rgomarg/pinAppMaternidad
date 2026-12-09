import React from 'react';
import { Image, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ScreenBackground from '../components/ScreenBackground';
import { COLORS } from '../theme';

/**
 * Pantalla inicial con el fondo degradado de la aplicación, el logo de KORA
 * arriba y el pingüino en el centro; al pulsar cualquiera de los dos entra en Datos.
 */
export default function WelcomeScreen({ onEnter }: { onEnter: () => void }) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: COLORS.background, zIndex: 50 }]}>
      <ScreenBackground />
      <View
        className="flex-1 items-center justify-center px-8"
        style={{ paddingTop: insets.top + 12, paddingBottom: insets.bottom + 88 }}
      >
        <TouchableOpacity
          onPress={onEnter}
          activeOpacity={0.75}
          accessibilityRole="button"
          accessibilityLabel="Entrar en la aplicación"
          className="items-center justify-center p-4"
          style={{ marginBottom: 96 }}
        >
          <Image
            source={require('../../assets/kora-logo.png')}
            style={{ width: 240, height: 240 * (349 / 655) }}
            resizeMode="contain"
            accessibilityIgnoresInvertColors
          />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={onEnter}
          activeOpacity={0.75}
          accessibilityRole="button"
          accessibilityLabel="Entrar en la aplicación"
          className="items-center justify-center p-4"
        >
          <Image
            source={require('../../assets/penguin-wave.png')}
            style={{ width: 220, height: 220 * (354 / 427) }}
            resizeMode="contain"
            accessibilityIgnoresInvertColors
          />
        </TouchableOpacity>
      </View>
    </View>
  );
}
