import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Image, RefreshControl, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { forumApi, type Tag, type ThreadSummary } from '../../api/forum';
import { useFamilySelection } from '../../context/FamilySelectionContext';
import ForumFilterBar from '../../components/foro/ForumFilterBar';
import ThreadCard from '../../components/foro/ThreadCard';
import ScreenBackground from '../../components/ScreenBackground';
import HeroHeader from '../../components/HeroHeader';
import { getUser } from '../../api/user';
import { COLORS, SHADOWS } from '../../theme';

const PAGE_SIZE = 20;

type ListItem = { type: 'filters' } | { type: 'status' } | { type: 'thread'; thread: ThreadSummary };

export default function ThreadListScreen() {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const route = useRoute<any>();
  const { selectedUserId, isAdmin } = useFamilySelection();
  const [tags, setTags] = useState<Tag[]>([]);
  const [tagId, setTagId] = useState<number | null>(null);
  // Hashtag elegido en el buscador o pulsado dentro de un hilo (normalizado, sin #)
  const [hashtag, setHashtag] = useState<string | null>(null);
  // Alto de la cabecera, para saber cuándo los filtros se quedan fijos arriba
  const [heroHeight, setHeroHeight] = useState(0);
  const [filtersStuck, setFiltersStuck] = useState(false);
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

  // Al pulsar un #hashtag dentro de un hilo se vuelve aquí filtrando solo por ese hashtag.
  // hashtagAt cambia en cada pulsación para que se aplique aunque sea el mismo hashtag
  const hashtagFromThread = route.params?.hashtag as string | undefined;
  const hashtagAt = route.params?.hashtagAt as number | undefined;
  useEffect(() => {
    if (!hashtagFromThread || !hashtagAt) return;
    setLoading(true);
    setTagId(null);
    setHashtag(hashtagFromThread);
  }, [hashtagFromThread, hashtagAt]);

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

  // Carga la primera página (al entrar, al cambiar de filtro o al tirar hacia abajo)
  const loadFirstPage = useCallback(async () => {
    setError(null);
    try {
      const result = await forumApi.getThreads({ tagId, hashtag, page: 1, limit: PAGE_SIZE });
      setThreads(result.items);
      setTotal(result.total);
      setPage(1);
    } catch {
      setError('No se pudo cargar el foro. Comprueba que el backend esté activo.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [tagId, hashtag]);

  useFocusEffect(
    useCallback(() => {
      loadFirstPage();
    }, [loadFirstPage]),
  );

  const loadMore = async () => {
    if (loadingMore || threads.length >= total) return;
    setLoadingMore(true);
    try {
      const result = await forumApi.getThreads({ tagId, hashtag, page: page + 1, limit: PAGE_SIZE });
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

  const selectHashtag = (name: string | null) => {
    if (name === hashtag) return;
    setLoading(true);
    setHashtag(name);
  };

  // Primero los filtros (fijos al hacer scroll); después los hilos o, si no hay, el estado de carga/vacío
  const listItems: ListItem[] = [
    { type: 'filters' },
    ...(loading || threads.length === 0
      ? [{ type: 'status' } as const]
      : threads.map((thread) => ({ type: 'thread' as const, thread }))),
  ];

  const renderStatus = () =>
    loading ? (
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
    );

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
          // La cabecera va dentro de la lista para que se desplace con el contenido. Los filtros son
          // el primer elemento y se quedan fijos arriba (sticky) al bajar por los hilos
          ListHeaderComponent={
            <View
              style={{ marginHorizontal: -20 }}
              onLayout={(event) => setHeroHeight(event.nativeEvent.layout.height)}
            >
              <HeroHeader
                title="Foro de Familias"
                illustration={
                  <Image
                    source={require('../../../assets/penguin-peek.png')}
                    style={{ width: 130, height: 130 * (133 / 311), marginBottom: -1 }}
                    resizeMode="contain"
                    accessibilityIgnoresInvertColors
                  />
                }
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
            </View>
          }
          // Índice 1: el 0 es la cabecera (ListHeaderComponent), el 1 son los filtros
          stickyHeaderIndices={[1]}
          onScroll={(event) => {
            const stuck = heroHeight > 0 && event.nativeEvent.contentOffset.y >= heroHeight - insets.top;
            if (stuck !== filtersStuck) setFiltersStuck(stuck);
          }}
          scrollEventThrottle={16}
          // Para poder tocar una sugerencia del buscador con el teclado abierto
          keyboardShouldPersistTaps="handled"
          // Al arrastrar la lista se cierra el teclado y el buscador pierde el foco (oculta sus sugerencias)
          keyboardDismissMode="on-drag"
          data={listItems}
          keyExtractor={(item) => (item.type === 'thread' ? String(item.thread.id) : item.type)}
          renderItem={({ item }) => {
            if (item.type === 'filters') {
              return (
                <View
                  // El hueco de la barra de estado se solapa con el final de la cabecera (transparente)
                  // y solo se pinta cuando los filtros están fijos arriba, para que no queden debajo de la hora
                  style={[
                    {
                      marginHorizontal: -20,
                      marginTop: -insets.top,
                      paddingTop: insets.top + 20,
                      paddingBottom: 14,
                      marginBottom: 6,
                    },
                    filtersStuck && { backgroundColor: COLORS.gradientStart, ...SHADOWS.card },
                  ]}
                >
                  <ForumFilterBar
                    tags={tags}
                    tagId={tagId}
                    onSelectTag={selectTag}
                    hashtag={hashtag}
                    onSelectHashtag={selectHashtag}
                  />
                </View>
              );
            }
            if (item.type === 'status') return renderStatus();
            return (
              <ThreadCard
                thread={item.thread}
                onPress={() => navigation.navigate('ThreadDetail', { threadId: item.thread.id })}
              />
            );
          }}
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
        />

      {/* Botón "+" redondo, abajo a la derecha */}
      <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 20, bottom: 24, alignItems: 'flex-end' }}>
        <TouchableOpacity
          onPress={openNewThread}
          style={[{ backgroundColor: COLORS.selected }, SHADOWS.floating]}
          className="h-14 w-14 items-center justify-center rounded-full"
          accessibilityRole="button"
          accessibilityLabel="Nuevo hilo"
        >
          <Ionicons name="add" size={26} color={COLORS.text} />
        </TouchableOpacity>
      </View>
    </View>
  );
}
