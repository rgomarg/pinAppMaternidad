import React, { useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { MessageNode } from '../../api/forum';
import AuthorAvatar, { ProBadge, timeAgo } from './AuthorAvatar';
import LikeButton from './LikeButton';
import ModeratableAuthor from './ModeratableAuthor';
import { COLORS, SHADOWS } from '../../theme';

// Sangría de cada nivel de respuestas: margen + padding + línea guía a la izquierda
const INDENT_MARGIN = 16;
const INDENT_PADDING = 12;
const INDENT_BORDER = 2;
const INDENT_STEP = INDENT_MARGIN + INDENT_PADDING + INDENT_BORDER;

// Las tarjetas se estrechan con cada nivel hasta este ancho. A partir de ahí dejan de
// encogerse y la conversación se desborda hacia la derecha (scroll horizontal en ThreadDetailScreen)
const MIN_CARD_WIDTH = 260;

const countReplies = (message: MessageNode): number =>
  message.replies.reduce((total, reply) => total + 1 + countReplies(reply), 0);

type Props = {
  message: MessageNode;
  depth?: number;
  replyTargetId?: number | null;
  // Ancho disponible para la conversación en el nivel 0 (ancho de la pantalla menos márgenes)
  availableWidth: number;
  userId: number | null;
  onReply: (message: MessageNode) => void;
  onDelete: (message: MessageNode) => void;
  onReport: (message: MessageNode) => void;
  // Solo para admins: tras bloquear al autor desde su nombre
  onAuthorBlocked: () => void;
  // Solo para admins: eliminar el comentario de otro usuario (borrado lógico)
  onModerate?: (message: MessageNode) => void;
};

export default function MessageItem({ message, depth = 0, replyTargetId, availableWidth, userId, onReply, onDelete, onAuthorBlocked, onReport, onModerate }: Props) {
  const isReplyTarget = message.id === replyTargetId;
  const [repliesCollapsed, setRepliesCollapsed] = useState(false);
  const [replyConnectorEnd, setReplyConnectorEnd] = useState(0);
  const totalReplies = countReplies(message);
  // Se fija el ancho explícitamente: dentro de un ScrollView horizontal el ancho no está acotado
  const cardWidth = Math.max(availableWidth - depth * INDENT_STEP, MIN_CARD_WIDTH);

  return (
    <View>
      <View
        style={[
          { width: cardWidth },
          SHADOWS.card,
          isReplyTarget
            ? { borderWidth: 2, borderColor: COLORS.primary, backgroundColor: '#EAF3FB' }
            : undefined,
        ]}
        className="mb-3 rounded-[22px] bg-nanny-card px-4 pb-3.5 pt-4"
      >
        <View className="mb-3 flex-row items-center">
          <ModeratableAuthor author={message.author} onBlocked={onAuthorBlocked} className="flex-row items-center">
            <AuthorAvatar author={message.author} size={28} />
            <Text className="ml-2.5 font-figtree-medium text-[15px] text-nanny-text">{message.author.name}</Text>
            <ProBadge author={message.author} />
          </ModeratableAuthor>
          <Text className="ml-auto font-figtree text-[13px] text-nanny-subtle">{timeAgo(message.createdAt)}</Text>
        </View>
        {isReplyTarget && (
          <View className="mb-2.5 flex-row items-center self-start rounded-full bg-white/80 px-2.5 py-1">
            <Ionicons name="arrow-undo-outline" size={13} color={COLORS.primary} />
            <Text className="ml-1.5 font-figtree-medium text-[12px] text-nanny-primary-dark">
              Respondiendo a este mensaje
            </Text>
          </View>
        )}
        <Text className="text-justify font-figtree text-[15px] leading-[24px] text-nanny-text">{message.content}</Text>
        <View className="mt-4 flex-row items-center">
          <LikeButton message={message} userId={userId} />
          <TouchableOpacity onPress={() => onReply(message)} className="ml-6 flex-row items-center" accessibilityRole="button">
            <Ionicons name="arrow-undo-outline" size={14} color={COLORS.primary} />
            <Text className="ml-1.5 font-figtree-medium text-[14px] text-nanny-blue">Responder</Text>
          </TouchableOpacity>
          {message.author.id !== userId && (
            <TouchableOpacity
              onPress={() => onReport(message)}
              disabled={message.reportedByMe}
              className="ml-auto"
              accessibilityRole="button"
              accessibilityLabel={message.reportedByMe ? "Mensaje ya reportado" : "Reportar mensaje"}
            >
              <Ionicons
                name={message.reportedByMe ? "flag" : "flag-outline"}
                size={15}
                color={message.reportedByMe ? COLORS.danger : COLORS.muted}
              />
            </TouchableOpacity>
          )}
          {message.author.id !== userId && onModerate && (
            <TouchableOpacity
              onPress={() => onModerate(message)}
              className="ml-4"
              accessibilityRole="button"
              accessibilityLabel="Eliminar mensaje como administrador"
            >
              <Ionicons name="trash-outline" size={16} color={COLORS.danger} />
            </TouchableOpacity>
          )}
          {message.author.id === userId && (
            <TouchableOpacity
              onPress={() => onDelete(message)}
              className="ml-auto"
              accessibilityRole="button"
              accessibilityLabel="Eliminar mensaje"
            >
              <Ionicons name="trash-outline" size={16} color={COLORS.muted} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {message.replies.length > 0 && (
        <View
          style={{
            marginLeft: INDENT_MARGIN,
            paddingLeft: INDENT_PADDING + INDENT_BORDER,
            minHeight: repliesCollapsed ? 42 : undefined,
            position: 'relative',
          }}
        >
          <View
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              width: INDENT_BORDER,
              height: repliesCollapsed ? 20 : Math.max(replyConnectorEnd, 1),
              backgroundColor: COLORS.primary,
            }}
          />
          <TouchableOpacity
            onPress={() => setRepliesCollapsed((collapsed) => !collapsed)}
            style={{ position: 'absolute', left: -11, top: 8, zIndex: 1 }}
            className="h-6 w-6 items-center justify-center rounded-full border border-nanny-border bg-white"
            accessibilityRole="button"
            accessibilityLabel={repliesCollapsed ? 'Mostrar respuestas' : 'Ocultar respuestas'}
          >
            <Ionicons name={repliesCollapsed ? 'add' : 'remove'} size={16} color={COLORS.primary} />
          </TouchableOpacity>
          {repliesCollapsed ? (
            <Text className="mb-2 ml-2 mt-1 font-figtree text-[12px] text-nanny-muted">
              {totalReplies} {totalReplies === 1 ? 'respuesta oculta' : 'respuestas ocultas'}
            </Text>
          ) : (
            message.replies.map((reply, index) => (
              <View
                key={reply.id}
                onLayout={(event) => {
                  if (index === message.replies.length - 1) {
                    setReplyConnectorEnd(event.nativeEvent.layout.y + 19);
                  }
                }}
                style={{ position: 'relative' }}
              >
                <View
                  style={{
                    position: 'absolute',
                    left: -INDENT_PADDING - INDENT_BORDER,
                    top: 19,
                    width: INDENT_PADDING + INDENT_BORDER,
                    height: 2,
                    backgroundColor: COLORS.primary,
                  }}
                />
                <MessageItem
                  message={reply}
                  depth={depth + 1}
                  replyTargetId={replyTargetId}
                  availableWidth={availableWidth}
                  userId={userId}
                  onReply={onReply}
                  onDelete={onDelete}
                  onAuthorBlocked={onAuthorBlocked}
                  onReport={onReport}
                  onModerate={onModerate}
                />
              </View>
            ))
          )}
        </View>
      )}
    </View>
  );
}
