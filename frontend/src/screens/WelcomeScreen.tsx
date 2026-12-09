import React from 'react';
import { Image, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ScreenBackground from '../components/ScreenBackground';
import { COLORS } from '../theme';

/**
 * Pantalla inicial con el fondo degradado de la aplicación, el logo de KORA
 * centrado (al pulsar entra en Datos) y la ilustración de pingüinos abajo.
 */
export default function WelcomeScreen({ onEnter }: { onEnter: () => void }) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: COLORS.background, zIndex: 50 }]}>
      <ScreenBackground />
      <View
        className="flex-1 items-center justify-center px-8"
        style={{ paddingTop: insets.top, paddingBottom: 180 }}
      >
        <TouchableOpacity
          onPress={onEnter}
          activeOpacity={0.75}
          accessibilityRole="button"
          accessibilityLabel="Entrar en la aplicación"
          className="items-center justify-center p-4"
        >
          <Image
            source={require('../../assets/kora-logo.png')}
            style={{ width: 240, height: 240 * (349 / 655) }}
            resizeMode="contain"
            accessibilityIgnoresInvertColors
          />
        </TouchableOpacity>
      </View>
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: insets.bottom + 72,
          alignItems: 'center',
        }}
      >
        <Image
          source={require('../../assets/penguin-wave.png')}
          style={{ width: 210, height: 210 * (354 / 427) }}
          resizeMode="contain"
          accessibilityIgnoresInvertColors
        />
      </View>
    </View>
  );
}
