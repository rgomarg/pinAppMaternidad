import React, { useCallback, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Alert,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  useWindowDimensions,
  View,
} from "react-native";
import {
  useFocusEffect,
  useNavigation,
  useRoute,
} from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { forumApi, type MessageNode, type ThreadDetail } from "../../api/forum";
import { adminApi } from "../../api/admin";
import { useFamilySelection } from "../../context/FamilySelectionContext";
import AuthorAvatar, {
  ProBadge,
  timeAgo,
} from "../../components/foro/AuthorAvatar";
import ConversationScroll from "../../components/foro/ConversationScroll";
import MessageItem from "../../components/foro/MessageItem";
import ModeratableAuthor from "../../components/foro/ModeratableAuthor";
import ReplyComposer from "../../components/foro/ReplyComposer";
import ReportModal from "../../components/foro/ReportModal";
import HashtagText from "../../components/foro/HashtagText";
import {
  ProUpgradeModal,
  SummaryButton,
  SummaryCard,
  useThreadSummary,
} from "../../components/foro/ThreadSummary";
import ScreenBackground from '../../components/ScreenBackground';
import { COLORS, SHADOWS } from '../../theme';

const SCREEN_PADDING = 16;

export default function ThreadDetailScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const threadId: number = route.params.threadId;
  const { selectedUserId, selectedUserRole, isAdmin } = useFamilySelection();

  // Vuelve al listado del foro filtrando por el hashtag pulsado en el texto del hilo
  const openHashtag = (hashtag: string) =>
    navigation.popTo("ThreadList", { hashtag, hashtagAt: Date.now() });
  // Resumen con IA: solo usuarios PRO (el backend lo vuelve a comprobar con ProGuard)
  const summary = useThreadSummary(
    threadId,
    selectedUserId,
    selectedUserRole === "PRO",
  );
  // Ancho de una conversación sin sangría: la pantalla menos el padding lateral del ScrollView
  const { width: windowWidth } = useWindowDimensions();
  const conversationWidth = windowWidth - SCREEN_PADDING * 2;

  const [thread, setThread] = useState<ThreadDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [replyingTo, setReplyingTo] = useState<MessageNode | null>(null);
  const [reportTarget, setReportTarget] = useState<{
    type: "THREAD" | "MESSAGE";
    id: number;
  } | null>(null);
  const [headerHeight, setHeaderHeight] = useState(0);
  const headerProgress = useRef(new Animated.Value(1)).current;
  const headerHidden = useRef(false);
  const lastScrollY = useRef(0);

  const setHeaderHiddenState = (hidden: boolean) => {
    if (headerHidden.current === hidden) return;
    headerHidden.current = hidden;
    Animated.timing(headerProgress, {
      toValue: hidden ? 0 : 1,
      duration: hidden ? 180 : 360,
      delay: hidden ? 0 : 80,
      useNativeDriver: false,
    }).start();
  };

  const handleContentScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = Math.max(0, event.nativeEvent.contentOffset.y);
    const delta = y - lastScrollY.current;
    if (y <= 16) {
      setHeaderHiddenState(false);
    } else if (delta > 4) {
      setHeaderHiddenState(true);
    } else if (delta < -4) {
      setHeaderHiddenState(false);
    }
    lastScrollY.current = y;
  };

  // selectedUserId permite al backend marcar los mensajes con like del usuario
  const loadThread = useCallback(async () => {
    setError(null);
    try {
      setThread(await forumApi.getThread(threadId, selectedUserId));
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo cargar el hilo.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [threadId, selectedUserId]);

  useFocusEffect(
    useCallback(() => {
      loadThread();
    }, [loadThread]),
  );

  const confirmDelete = (
    title: string,
    message: string,
    onConfirm: () => Promise<void>,
  ) =>
    Alert.alert(title, message, [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Eliminar",
        style: "destructive",
        onPress: () =>
          onConfirm().catch((e) =>
            Alert.alert(
              "No se pudo eliminar",
              e instanceof Error ? e.message : "Inténtalo de nuevo.",
            ),
          ),
      },
    ]);

  const deleteThread = () =>
    confirmDelete(
      "Eliminar hilo",
      "El hilo y sus respuestas dejarán de estar visibles en el foro.",
      async () => {
        await forumApi.deleteThread(threadId, selectedUserId!);
        navigation.goBack();
      },
    );

  // Moderación: un admin puede eliminar cualquier hilo (borrado lógico, restaurable desde el panel)
  const moderateThread = () =>
    confirmDelete(
      "Eliminar hilo (moderación)",
      "El hilo desaparecerá del foro de inmediato. Podrás restaurarlo desde el panel de moderación.",
      async () => {
        await adminApi.deleteThread(selectedUserId!, threadId);
        navigation.goBack();
      },
    );

  // Las respuestas al mensaje no se pierden: pasan al primer nivel del hilo
  const deleteMessage = (message: MessageNode) =>
    confirmDelete(
      "Eliminar mensaje",
      "Esta acción no se puede deshacer.",
      async () => {
        await forumApi.deleteMessage(message.id, selectedUserId!);
        if (replyingTo?.id === message.id) setReplyingTo(null);
        await loadThread();
      },
    );

  // Moderación: un admin puede eliminar cualquier comentario (borrado lógico, restaurable desde el panel)
  const moderateMessage = (message: MessageNode) =>
    confirmDelete(
      "Eliminar comentario (moderación)",
      "El comentario desaparecerá del foro de inmediato. Podrás restaurarlo desde el panel de moderación.",
      async () => {
        await adminApi.deleteMessage(selectedUserId!, message.id);
        if (replyingTo?.id === message.id) setReplyingTo(null);
        await loadThread();
      },
    );

  const sendReply = async (content: string) => {
    if (!selectedUserId) return false;
    try {
      await forumApi.createMessage({
        content,
        authorId: selectedUserId,
        threadId,
        parentId: replyingTo?.id,
      });
      setReplyingTo(null);
      // Se recarga el hilo para ver la respuesta en su sitio del árbol
      await loadThread();
      return true;
    } catch (e) {
      Alert.alert(
        "No se pudo enviar",
        e instanceof Error ? e.message : "Inténtalo de nuevo.",
      );
      return false;
    }
  };

  return (
    <KeyboardAvoidingView
      behavior="padding"
      style={{ flex: 1, paddingTop: insets.top, backgroundColor: COLORS.background }}
    >
      <ScreenBackground />
      {/* Cabecera transparente sobre el degradado, como el resto de pantallas */}
      <Animated.View
        onLayout={(event) => {
          if (headerHeight === 0) setHeaderHeight(event.nativeEvent.layout.height);
        }}
        style={[
          { overflow: 'hidden' },
          headerHeight > 0
            ? {
                height: headerProgress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, headerHeight],
                }),
                opacity: headerProgress,
                transform: [{ translateY: headerProgress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [-headerHeight, 0],
                }) }],
              }
            : undefined,
        ]}
      >
        <View className="flex-row items-center justify-between px-5 pb-3 pt-5">
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            className="min-w-[96px] flex-row items-center"
            accessibilityRole="button"
            accessibilityLabel="Volver al foro"
          >
            <Ionicons name="chevron-back" size={20} color={COLORS.text} />
            <Text className="ml-1 font-figtree text-[16px] text-nanny-text">Foro</Text>
          </TouchableOpacity>
          <Text className="font-figtree-medium text-[22px] text-nanny-text">Conversación</Text>
          <View className="min-w-[96px] items-end">
            {thread && thread.owner.id === selectedUserId ? (
              <TouchableOpacity
                onPress={deleteThread}
                accessibilityRole="button"
                accessibilityLabel="Eliminar hilo"
              >
                <Ionicons name="trash-outline" size={20} color={COLORS.danger} />
              </TouchableOpacity>
            ) : (
              thread &&
              isAdmin && (
                <TouchableOpacity
                  onPress={moderateThread}
                  className="flex-row items-center"
                  accessibilityRole="button"
                  accessibilityLabel="Eliminar hilo como administrador"
                >
                  <Ionicons name="shield-outline" size={18} color={COLORS.danger} />
                  <Text className="ml-1 font-figtree-medium text-[16px] text-nanny-danger">Eliminar</Text>
                </TouchableOpacity>
              )
            )}
          </View>
        </View>
      </Animated.View>

      {loading ? (
        <ActivityIndicator
          size="large"
          color={COLORS.primary}
          style={{ marginTop: 48 }}
        />
      ) : !thread ? (
        <Text className="mt-12 px-6 text-center font-figtree text-nanny-muted">{error}</Text>
      ) : (
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: SCREEN_PADDING, paddingTop: 16, paddingBottom: 32 }}
          onScroll={handleContentScroll}
          scrollEventThrottle={16}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadThread();
              }}
            />
          }
        >
          {/* Tarjeta del hilo */}
          <View className="mb-7 rounded-[28px] bg-nanny-card p-5" style={SHADOWS.card}>
            {/* Al bloquear al autor el hilo deja de ser público, así que se vuelve al listado */}
            <ModeratableAuthor
              author={thread.owner}
              onBlocked={() => navigation.goBack()}
              className="mb-5 flex-row items-center self-start"
            >
              <AuthorAvatar author={thread.owner} size={44} />
              <View className="ml-3">
                <View className="flex-row items-center">
                  <Text className="font-figtree-medium text-[16px] text-nanny-text">
                    {thread.owner.name}
                  </Text>
                  <ProBadge author={thread.owner} />
                </View>
                <Text className="font-figtree text-[13px] text-nanny-subtle">
                  {timeAgo(thread.createdAt)}
                </Text>
              </View>
            </ModeratableAuthor>
            <Text className="font-figtree-medium text-[22px] leading-[29px] text-nanny-text">
              {thread.title}
            </Text>
            <HashtagText
              className="mt-4 text-justify font-figtree text-[15px] leading-[24px] text-nanny-muted"
              hashtags={thread.hashtags.map((h) => h.name)}
              onPressHashtag={openHashtag}
            >
              {thread.content}
            </HashtagText>
            {thread.tags.length > 0 && (
              <View className="mt-4 flex-row flex-wrap gap-2">
                {thread.tags.map((tag) => (
                  <View key={tag.id} className="rounded-full bg-nanny-soft px-2.5 py-0.5">
                    <Text className="font-figtree text-[12px] text-nanny-primary-dark">{tag.name}</Text>
                  </View>
                ))}
              </View>
            )}
            <View className="mt-4 flex-row items-center justify-between border-t border-nanny-border pt-4">
              <SummaryButton state={summary} />
              {thread.owner.id !== selectedUserId && (
                <TouchableOpacity
                  onPress={() =>
                    setReportTarget({ type: "THREAD", id: thread.id })
                  }
                  disabled={thread.reportedByMe}
                  className="flex-row items-center px-1 py-2"
                  accessibilityRole="button"
                  accessibilityLabel={thread.reportedByMe ? "Hilo ya reportado" : "Reportar hilo"}
                >
                  <Ionicons
                    name={thread.reportedByMe ? "flag" : "flag-outline"}
                    size={18}
                    color={thread.reportedByMe ? COLORS.danger : COLORS.text}
                  />
                  <Text
                    style={{ color: thread.reportedByMe ? COLORS.danger : COLORS.text }}
                    className="ml-2 font-figtree text-[16px]"
                  >
                    {thread.reportedByMe ? "Reportado" : "Reportar"}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
            <SummaryCard state={summary} />
          </View>

          <View className="mb-3 ml-1 flex-row items-baseline">
            <Text className="font-figtree-medium text-[16px] text-nanny-text">Respuestas</Text>
            <Text className="ml-1.5 font-figtree text-[14px] text-nanny-subtle">· {thread.messageCount}</Text>
          </View>
          {thread.messages.length === 0 ? (
            <View className="items-center rounded-[22px] bg-nanny-card px-5 py-6" style={SHADOWS.card}>
              <Text className="text-center font-figtree text-[14px] text-nanny-muted">
                Nadie ha respondido todavía. ¡Escribe la primera respuesta!
              </Text>
            </View>
          ) : (
            // Cada conversación (mensaje de primer nivel + sus respuestas) tiene su propio
            // scroll horizontal: si la sangría la saca de la pantalla se desplaza sin mover las demás
            thread.messages.map((message) => (
              <ConversationScroll key={message.id}>
                <MessageItem
                  message={message}
                  replyTargetId={replyingTo?.id}
                  availableWidth={conversationWidth}
                  userId={selectedUserId}
                  onReply={setReplyingTo}
                  onDelete={deleteMessage}
                  onAuthorBlocked={loadThread}
                  onReport={(m) => setReportTarget({ type: "MESSAGE", id: m.id })}
                  onModerate={isAdmin ? moderateMessage : undefined}
                />
              </ConversationScroll>
            ))
          )}
        </ScrollView>
      )}

      {thread &&
        (selectedUserId ? (
          <ReplyComposer
            replyingTo={replyingTo?.author.name ?? null}
            onCancelReply={() => setReplyingTo(null)}
            onSend={sendReply}
          />
        ) : (
          <Text className="bg-white px-6 py-4 text-center font-figtree text-body text-nanny-muted">
            Elige un usuario en la pestaña Inicio para poder responder.
          </Text>
        ))}
      {reportTarget && (
        <ReportModal
          visible
          targetType={reportTarget.type}
          targetId={reportTarget.id}
          reporterId={selectedUserId}
          onClose={() => setReportTarget(null)}
          onReported={loadThread}
        />
      )}
      <ProUpgradeModal state={summary} />

    </KeyboardAvoidingView>
  );
}
