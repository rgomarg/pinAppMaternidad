import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Image, RefreshControl, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { forumApi, type Tag, type ThreadSummary } from '../../api/forum';
import { useFamilySelection } from '../../context/FamilySelectionContext';
import TagChips from '../../components/foro/TagChips';
import ThreadCard from '../../components/foro/ThreadCard';
import ScreenBackground from '../../components/ScreenBackground';
import HeroHeader from '../../components/HeroHeader';
import { getUser } from '../../api/user';
import { COLORS, SHADOWS } from '../../theme';

const PAGE_SIZE = 20;

export default function ThreadListScreen() {
  const navigation = useNavigation<any>();
  const { selectedUserId, isAdmin } = useFamilySelection();
  const [tags, setTags] = useState<Tag[]>([]);
  const [tagId, setTagId] = useState<number | null>(null);
  const [threads, setThreads] = useState<ThreadSummary[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [activeUser, setActiveUser] = useState<{ name: string; avatarUrl: string | null } | null>(null);

  useEffect(() => {
    forumApi.getTags().then(setTags).catch(() => setTags([]));
  }, []);

  // Nombre y foto del usuario activo para la cabecera
  useEffect(() => {
    if (!selectedUserId) {
      setActiveUser(null);
      return;
    }
    getUser(selectedUserId)
      .then((user) => setActiveUser({ name: user.name, avatarUrl: user.avatarUrl ?? null }))
      .catch(() => setActiveUser(null));
  }, [selectedUserId]);

  // Carga la primera página (al entrar, al cambiar de tag o al tirar hacia abajo)
  const loadFirstPage = useCallback(async () => {
    setError(null);
    try {
      const result = await forumApi.getThreads({ tagId, page: 1, limit: PAGE_SIZE });
      setThreads(result.items);
      setTotal(result.total);
      setPage(1);
    } catch {
      setError('No se pudo cargar el foro. Comprueba que el backend esté activo.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [tagId]);

  useFocusEffect(
    useCallback(() => {
      loadFirstPage();
    }, [loadFirstPage]),
  );

  const loadMore = async () => {
    if (loadingMore || threads.length >= total) return;
    setLoadingMore(true);
    try {
      const result = await forumApi.getThreads({ tagId, page: page + 1, limit: PAGE_SIZE });
      setThreads((current) => [...current, ...result.items]);
      setPage(result.page);
      setTotal(result.total);
    } catch {
      // Se reintenta al volver a llegar al final de la lista
    } finally {
      setLoadingMore(false);
    }
  };

  const selectTag = (id: number | null) => {
    setLoading(true);
    setTagId((current) => (current === id ? null : id));
  };

  const openNewThread = () => {
    if (!selectedUserId) {
      Alert.alert('Selecciona un usuario', 'Elige un usuario en la pestaña Inicio para poder publicar en el foro.');
      return;
    }
    navigation.navigate('NewThread');
  };

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      <ScreenBackground />
      <FlatList
          // La cabecera y los filtros van dentro de la lista para que se desplacen con el contenido
          ListHeaderComponent={
            <View style={{ marginHorizontal: -20, marginBottom: 12 }}>
              <HeroHeader
                title="Foro de Familias"
                subtitle="Explora los temas de conversación más recientes"
                illustration={
                  <Image
                    source={require('../../../assets/penguin-peek.png')}
                    style={{ width: 130, height: 130 * (133 / 311), marginBottom: -1 }}
                    resizeMode="contain"
                    accessibilityIgnoresInvertColors
                  />
                }
                userName={activeUser?.name}
                avatarUrl={activeUser?.avatarUrl}
                onProfilePress={() => navigation.navigate('Datos', { openUserPicker: Date.now() })}
                actions={
                  isAdmin && (
                    <TouchableOpacity
                      onPress={() => navigation.navigate('AdminPanel')}
                      className="h-10 w-10 items-center justify-center rounded-full bg-white/80"
                      accessibilityRole="button"
                      accessibilityLabel="Abrir panel de moderación"
                    >
                      <Ionicons name="shield-checkmark-outline" size={19} color={COLORS.primary} />
                    </TouchableOpacity>
                  )
                }
              />
              <View className="pb-2 pl-5 pt-5">
                <TagChips
                  tags={tags}
                  selected={tagId ? [tagId] : []}
                  onToggle={selectTag}
                  onClear={() => selectTag(null)}
                />
              </View>
            </View>
          }
          data={loading ? [] : threads}
          keyExtractor={(thread) => String(thread.id)}
          renderItem={({ item }) => (
            <ThreadCard
              thread={item}
              onPress={() => navigation.navigate('ThreadDetail', { threadId: item.id })}
            />
          )}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 112 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadFirstPage();
              }}
            />
          }
          onEndReached={loadMore}
          onEndReachedThreshold={0.4}
          ListFooterComponent={loadingMore ? <ActivityIndicator color={COLORS.primary} /> : undefined}
          ListEmptyComponent={loading ? (
            <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 36 }} />
          ) : (
            <View className="items-center rounded-[26px] bg-nanny-card px-6 py-8" style={SHADOWS.card}>
              <View className="mb-4 h-12 w-12 items-center justify-center rounded-full bg-nanny-soft">
                <Ionicons name={error ? 'cloud-offline-outline' : 'chatbox-ellipses-outline'} size={22} color={COLORS.primary} />
              </View>
              <Text className="text-center font-figtree-semibold text-[16px] text-nanny-text">
                {error ? 'No se pudo cargar el foro' : 'Todavía no hay conversaciones aquí'}
              </Text>
              <Text className="mt-2 text-center font-figtree text-[14px] leading-[21px] text-nanny-muted">
                {error
                  ? 'Comprueba que el backend esté activo y vuelve a intentarlo.'
                  : 'Sé la primera persona en compartir una duda o experiencia sobre este tema.'}
              </Text>
              <TouchableOpacity
                onPress={error ? () => { setLoading(true); loadFirstPage(); } : openNewThread}
                className="mt-5 rounded-full bg-nanny-blue px-6 py-3"
                accessibilityRole="button"
              >
                <Text className="font-figtree text-[16px] text-white">{error ? 'Reintentar' : 'Iniciar conversación'}</Text>
              </TouchableOpacity>
            </View>
          )}
        />

      {/* Botón "+" blanco centrado abajo, como el resto de pantallas principales */}
      <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 24, alignItems: 'center' }}>
        <TouchableOpacity
          onPress={openNewThread}
          style={[{ backgroundColor: COLORS.surface }, SHADOWS.floating]}
          className="h-14 w-14 items-center justify-center rounded-2xl"
          accessibilityRole="button"
          accessibilityLabel="Nuevo hilo"
        >
          <Ionicons name="add" size={26} color={COLORS.text} />
        </TouchableOpacity>
      </View>
    </View>
  );
}
