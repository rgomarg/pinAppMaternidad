import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { forumApi, type HashtagSuggestion, type Tag } from '../../api/forum';
import { COLORS, SHADOWS } from '../../theme';

const SEARCH_DEBOUNCE_MS = 250;

type Props = {
  tags: Tag[];
  tagId: number | null;
  // Pulsar la etiqueta activa la deselecciona (lo resuelve la pantalla)
  onSelectTag: (tagId: number | null) => void;
  hashtag: string | null;
  onSelectHashtag: (name: string | null) => void;
};

// Filtros del listado del foro: etiquetas en scroll horizontal y, fija a la derecha, una lupa
// que sustituye la fila por un buscador de hashtags con autocompletado. Al salir del buscador
// vuelven los filtros; el hashtag elegido queda como un chip activo al principio de la fila
export default function ForumFilterBar({ tags, tagId, onSelectTag, hashtag, onSelectHashtag }: Props) {
  const [searching, setSearching] = useState(false);

  if (searching) {
    return (
      <HashtagSearch
        onClose={() => setSearching(false)}
        onSelect={(name) => {
          setSearching(false);
          onSelectHashtag(name);
        }}
      />
    );
  }

  const clearAll = () => {
    onSelectTag(null);
    onSelectHashtag(null);
  };

  return (
    <View className="flex-row items-center">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ flex: 1 }}
        contentContainerStyle={{ gap: 8, paddingLeft: 20, paddingRight: 8 }}
      >
        <Chip label="Todos" active={!tagId && !hashtag} onPress={clearAll} />
        {hashtag && (
          <Chip
            label={`#${hashtag}`}
            active
            onPress={() => onSelectHashtag(null)}
            icon="close"
            accessibilityLabel={`Quitar el filtro #${hashtag}`}
          />
        )}
        {tags.map((tag) => (
          <Chip key={tag.id} label={tag.name} active={tagId === tag.id} onPress={() => onSelectTag(tag.id)} />
        ))}
      </ScrollView>
      <TouchableOpacity
        onPress={() => setSearching(true)}
        className="ml-1 mr-5 h-10 w-10 items-center justify-center rounded-full bg-white"
        style={SHADOWS.card}
        accessibilityRole="button"
        accessibilityLabel="Buscar hashtags"
      >
        <Ionicons name="search" size={19} color={COLORS.text} />
      </TouchableOpacity>
    </View>
  );
}

function HashtagSearch({ onClose, onSelect }: { onClose: () => void; onSelect: (name: string) => void }) {
  const [text, setText] = useState('');
  const [suggestions, setSuggestions] = useState<HashtagSuggestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  // Descarta respuestas que lleguen tarde si el usuario ya ha seguido escribiendo
  const lastRequest = useRef(0);

  useEffect(() => {
    const requestId = ++lastRequest.current;
    setLoading(true);
    const timer = setTimeout(() => {
      forumApi
        .searchHashtags(text)
        .then((result) => {
          if (requestId !== lastRequest.current) return;
          setSuggestions(result);
          setFailed(false);
        })
        .catch(() => {
          if (requestId !== lastRequest.current) return;
          setSuggestions([]);
          setFailed(true);
        })
        .finally(() => {
          if (requestId === lastRequest.current) setLoading(false);
        });
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [text]);

  return (
    <View className="px-5">
      <View className="h-11 flex-row items-center rounded-full bg-white pl-4 pr-1" style={SHADOWS.card}>
        <Ionicons name="search" size={18} color={COLORS.subtle} />
        <Text className="ml-2 font-figtree-medium text-[16px] text-nanny-muted">#</Text>
        <TextInput
          value={text}
          onChangeText={setText}
          autoFocus
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          // Enter elige la primera sugerencia: el filtrado solo se hace con un hashtag existente
          onSubmitEditing={() => suggestions[0] && onSelect(suggestions[0].name)}
          placeholder="Buscar hashtag"
          placeholderTextColor={COLORS.subtle}
          className="ml-0.5 flex-1 font-figtree text-[16px] text-nanny-text"
          accessibilityLabel="Buscar hashtag"
        />
        <TouchableOpacity
          onPress={onClose}
          className="h-9 w-9 items-center justify-center rounded-full"
          accessibilityRole="button"
          accessibilityLabel="Cerrar buscador"
        >
          <Ionicons name="close" size={20} color={COLORS.text} />
        </TouchableOpacity>
      </View>

      <View className="mt-2 overflow-hidden rounded-[20px] bg-white" style={SHADOWS.card}>
        {loading && suggestions.length === 0 ? (
          <ActivityIndicator color={COLORS.primary} style={{ paddingVertical: 16 }} />
        ) : suggestions.length === 0 ? (
          <Text className="px-5 py-4 font-figtree text-[14px] text-nanny-muted">
            {failed ? 'No se pudieron cargar los hashtags.' : 'No hay hashtags que coincidan.'}
          </Text>
        ) : (
          suggestions.map((suggestion, index) => (
            <TouchableOpacity
              key={suggestion.id}
              onPress={() => onSelect(suggestion.name)}
              className={`flex-row items-center px-5 py-3 ${index > 0 ? 'border-t border-nanny-border' : ''}`}
              accessibilityRole="button"
              accessibilityLabel={`Filtrar por #${suggestion.name}`}
            >
              <Text className="flex-1 font-figtree-medium text-[15px] text-nanny-text">#{suggestion.name}</Text>
              <Text className="font-figtree text-[13px] text-nanny-subtle">
                {suggestion.threadCount} {suggestion.threadCount === 1 ? 'hilo' : 'hilos'}
              </Text>
            </TouchableOpacity>
          ))
        )}
      </View>
    </View>
  );
}

function Chip({
  label,
  active,
  onPress,
  icon,
  accessibilityLabel,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
  accessibilityLabel?: string;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      className={`flex-row items-center rounded-full px-5 py-2 ${active ? 'bg-nanny-selected' : 'bg-white'}`}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      accessibilityLabel={accessibilityLabel}
    >
      <Text className="font-figtree text-[16px] text-nanny-text">{label}</Text>
      {icon && <Ionicons name={icon} size={16} color={COLORS.text} style={{ marginLeft: 6 }} />}
    </TouchableOpacity>
  );
}
