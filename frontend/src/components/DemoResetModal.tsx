import React, { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, Text, TextInput, View } from 'react-native';
import { ScaledModal } from './TabletViewport';
import ModalBackdrop from './ModalBackdrop';
import { resetDemoDatabase } from '../api/demo';
import { useRestartApp } from '../context/AppSessionContext';
import { clearLocalDemoData } from '../services/demoCleanup';
import { COLORS } from '../theme';

// Panel oculto para desarrolladores (se abre con 5 toques seguidos en el título de "Mi perfil").
// Reinicia la base de datos al seed y la app a su estado inicial, para el siguiente visitante.
export default function DemoResetModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const restartApp = useRestartApp();
  const [key, setKey] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const close = () => {
    if (loading) return;
    setKey('');
    setError(null);
    onClose();
  };

  const reset = async () => {
    setLoading(true);
    setError(null);
    try {
      await resetDemoDatabase(key.trim());
      await clearLocalDemoData();
      setDone(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo reiniciar.');
    } finally {
      setLoading(false);
    }
  };

  const confirmReset = () => {
    Alert.alert(
      'Reiniciar la demostración',
      'Se borrarán todos los datos y cambios y se volverá a los datos iniciales.',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Reiniciar', style: 'destructive', onPress: reset },
      ],
    );
  };

  const disabled = loading || !key.trim();

  return (
    // Una vez reiniciada, la única salida es volver al inicio: lo que hay en pantalla ya no existe
    <ScaledModal visible={visible} transparent animationType="fade" onRequestClose={done ? restartApp : close}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', padding: 24 }}>
        {/* Tras reiniciar no se cierra tocando fuera: hay que volver al inicio */}
        <ModalBackdrop onPress={close} disabled={done || loading} />
        <View className="rounded-3xl bg-nanny-bg p-6">
          <Text className="text-center font-figtree-semibold text-subtitle text-nanny-text">Modo desarrollador</Text>
          {done ? (
            <>
              <Text className="mt-3 text-center font-figtree-semibold text-body text-nanny-green">
                Base de datos reiniciada.
              </Text>
              <Pressable
                onPress={restartApp}
                className="mt-4 items-center rounded-2xl bg-nanny-blue py-3 active:opacity-80"
                accessibilityRole="button"
              >
                <Text className="font-figtree-semibold text-body text-white">Volver al inicio</Text>
              </Pressable>
            </>
          ) : (
            <>
              <Text className="mt-2 text-center font-figtree text-body text-nanny-muted">
                Reinicia la base de datos a los datos iniciales. Se pierden todos los cambios.
              </Text>
              <TextInput
                value={key}
                onChangeText={setKey}
                editable={!loading}
                placeholder="Código de desarrollador"
                placeholderTextColor={COLORS.subtle}
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
                className="mt-4 rounded-2xl bg-white px-4 py-3 font-figtree text-body text-nanny-text"
              />
              {error && <Text className="mt-3 text-center font-figtree text-body text-nanny-red">{error}</Text>}
              {loading && (
                <Text className="mt-3 text-center font-figtree text-body text-nanny-muted">
                  Reiniciando… puede tardar hasta un minuto. No cierres la app.
                </Text>
              )}
              <Pressable
                onPress={confirmReset}
                disabled={disabled}
                style={{ opacity: disabled ? 0.5 : 1 }}
                className="mt-4 items-center rounded-2xl bg-nanny-blue py-3 active:opacity-80"
                accessibilityRole="button"
                accessibilityLabel="Reiniciar base de datos"
              >
                {loading ? <ActivityIndicator color="white" /> : <Text className="font-figtree-semibold text-body text-white">Reiniciar base de datos</Text>}
              </Pressable>
              <Pressable onPress={close} disabled={loading} className="mt-2 items-center rounded-2xl bg-nanny-card py-3" accessibilityRole="button">
                <Text className="font-figtree-semibold text-body text-nanny-text">Cerrar</Text>
              </Pressable>
            </>
          )}
        </View>
      </View>
    </ScaledModal>
  );
}
