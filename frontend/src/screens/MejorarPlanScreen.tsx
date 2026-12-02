import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { upgradeToPro } from '../api/user';
import { useFamilySelection } from '../context/FamilySelectionContext';
import { COLORS } from '../theme';
import ScreenBackground from '../components/ScreenBackground';
import ProStar from '../components/ProStar';

const BENEFITS = [
  'Historial médico completo de cada hijo',
  'Resumen con IA de los hilos del foro',
  'Artículos, guías y recetas recomendadas',
];

export default function MejorarPlanScreen() {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { selectedUserId, selectedUserRole, setSelectedUserRole } = useFamilySelection();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const alreadyPro = selectedUserRole === 'PRO' || selectedUserRole === 'ADMIN';

  // Tras el éxito se vuelve atrás solo. El temporizador vive en un efecto para que se cancele si
  // la pantalla se cierra antes; si se cerró mientras aún cargaba, el efecto ni siquiera llega a ejecutarse.
  useEffect(() => {
    if (!done) return;
    const timer = setTimeout(() => {
      // Durante la animación de salida la pantalla sigue montada: solo vuelve si aún está delante
      if (navigation.isFocused() && navigation.canGoBack()) navigation.goBack();
    }, 1800);
    return () => clearTimeout(timer);
  }, [done, navigation]);

  const upgrade = async () => {
    if (selectedUserId == null) {
      setError('No se ha seleccionado ningún usuario.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await upgradeToPro(selectedUserId);
      // Al cambiar el rol del contexto, historial, foro, recomendaciones y pestañas se desbloquean al instante
      setSelectedUserRole('PRO');
      setDone(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo cambiar el plan. Inténtalo de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View className="flex-1 bg-nanny-bg">
      <ScreenBackground />
      <View style={{ paddingTop: insets.top + 20 }} className="flex-row items-center px-6 pb-3">
        <Pressable
          onPress={() => navigation.goBack()}
          className="w-20"
          accessibilityRole="button"
          accessibilityLabel="Volver"
        >
          <Text className="font-figtree text-[16px] text-nanny-text">Volver</Text>
        </Pressable>
        <Text className="flex-1 text-center font-figtree-medium text-[22px] text-nanny-text">Mejorar plan</Text>
        <View className="w-20" />
      </View>

      <ScrollView contentContainerStyle={{ padding: 24, paddingBottom: 48 }}>
        <View className="items-center rounded-3xl bg-white p-6">
          <View className="mb-3 h-16 w-16 items-center justify-center rounded-full bg-nanny-soft">
            <ProStar size={28} />
          </View>
          <Text className="text-center font-figtree-semibold text-subtitle text-nanny-text">Plan PRO</Text>
          <View className="mt-4 w-full gap-2.5">
            {BENEFITS.map((benefit) => (
              <View key={benefit} className="flex-row items-center">
                <Ionicons name="checkmark-circle" size={18} color="#65a882" />
                <Text className="ml-2 flex-1 font-figtree text-body text-nanny-text">{benefit}</Text>
              </View>
            ))}
          </View>
        </View>

        <View className="mt-4 flex-row items-center rounded-2xl bg-nanny-blue/15 px-4 py-3">
          <Ionicons name="information-circle" size={20} color={COLORS.primary} />
          <Text className="ml-2 flex-1 font-figtree text-body text-nanny-text">
            La pasarela de pago estará disponible próximamente.
          </Text>
        </View>

        {error && (
          <View className="mt-4 rounded-2xl bg-nanny-red/15 px-4 py-3">
            <Text className="font-figtree text-body text-nanny-red">{error}</Text>
          </View>
        )}

        {done ? (
          <View className="mt-4 flex-row items-center rounded-2xl bg-nanny-green/15 px-4 py-3">
            <Ionicons name="checkmark-circle" size={18} color="#65a882" />
            <Text className="ml-2 flex-1 font-figtree-semibold text-body text-nanny-green">
              ¡Ya eres usuario PRO! Las funciones premium están activadas.
            </Text>
          </View>
        ) : alreadyPro ? (
          <Text className="mt-4 text-center font-figtree text-body text-nanny-muted">Ya tienes el plan PRO.</Text>
        ) : (
          <Pressable
            onPress={upgrade}
            disabled={loading}
            className="mt-6 flex-row items-center justify-center rounded-2xl bg-nanny-blue py-4 active:opacity-80"
            style={{ opacity: loading ? 0.7 : 1 }}
            accessibilityRole="button"
            accessibilityLabel="Pasar a usuario PRO"
          >
            {loading ? (
              <ActivityIndicator color="white" />
            ) : (
              <>
                <ProStar />
                <Text className="ml-2 font-figtree-semibold text-body text-white">Pasar a usuario PRO</Text>
              </>
            )}
          </Pressable>
        )}
      </ScrollView>
    </View>
  );
}
