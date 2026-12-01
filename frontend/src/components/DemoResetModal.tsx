import React, { useState } from 'react';
import { ActivityIndicator, Modal, Pressable, Text, TextInput, View } from 'react-native';
import { resetDemoRoles } from '../api/demo';
import { getUser } from '../api/user';
import { useFamilySelection } from '../context/FamilySelectionContext';
import { COLORS } from '../theme';

// Panel oculto para desarrolladores (se abre con 5 toques seguidos en el título de "Mi perfil").
// Devuelve a los usuarios del seed a su rol original, por ejemplo tras una demo de "Mejorar a PRO".
export default function DemoResetModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { selectedUserId, setSelectedUserRole } = useFamilySelection();
  const [key, setKey] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(null);

  const close = () => {
    setKey('');
    setError(null);
    setResult(null);
    onClose();
  };

  const reset = async () => {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const { updated } = await resetDemoRoles(key.trim());
      // El usuario que está en uso puede haber cambiado de rol: se actualiza al instante
      if (selectedUserId != null) {
        const user = await getUser(selectedUserId).catch(() => null);
        if (user) setSelectedUserRole(user.role);
      }
      setKey('');
      setResult(updated === 0 ? 'Todo estaba ya en su estado inicial.' : `Roles restablecidos (${updated} ${updated === 1 ? 'cambio' : 'cambios'}).`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo restablecer.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={close}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', padding: 24 }}>
        <View className="rounded-3xl bg-nanny-bg p-6">
          <Text className="text-center font-figtree-semibold text-subtitle text-nanny-text">Modo desarrollador</Text>
          <Text className="mt-2 text-center font-figtree text-body text-nanny-muted">
            Restablece los usuarios de demostración a su rol inicial (USER, PRO o ADMIN).
          </Text>
          <TextInput
            value={key}
            onChangeText={setKey}
            placeholder="Código de desarrollador"
            placeholderTextColor={COLORS.subtle}
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            className="mt-4 rounded-2xl bg-white px-4 py-3 font-figtree text-body text-nanny-text"
          />
          {error && <Text className="mt-3 text-center font-figtree text-body text-nanny-red">{error}</Text>}
          {result && <Text className="mt-3 text-center font-figtree-semibold text-body text-nanny-green">{result}</Text>}
          <Pressable
            onPress={reset}
            disabled={loading || !key.trim()}
            style={{ opacity: loading || !key.trim() ? 0.5 : 1 }}
            className="mt-4 items-center rounded-2xl bg-nanny-blue py-3 active:opacity-80"
            accessibilityRole="button"
            accessibilityLabel="Restablecer roles de demostración"
          >
            {loading ? <ActivityIndicator color="white" /> : <Text className="font-figtree-semibold text-body text-white">Restablecer roles</Text>}
          </Pressable>
          <Pressable onPress={close} className="mt-2 items-center rounded-2xl bg-nanny-card py-3" accessibilityRole="button">
            <Text className="font-figtree-semibold text-body text-nanny-text">Cerrar</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}
