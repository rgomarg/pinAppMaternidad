import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Keyboard, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { forumApi, type HashtagSuggestion, type Tag } from '../../api/forum';
import { normalizeHashtag } from '../../utils/hashtags';
import { COLORS, SHADOWS } from '../../theme';

const SEARCH_DEBOUNCE_MS = 250;
// Alto máximo de la lista de sugerencias: si hay más, se hace scroll dentro de ella
const SUGGESTIONS_MAX_HEIGHT = 260;

type Props = {
  tags: Tag[];
  tagId: number | null;
  // Pulsar la etiqueta activa la deselecciona (lo resuelve la pantalla)
  onSelectTag: (tagId: number | null) => void;
  hashtag: string | null;
  onSelectHashtag: (name: string | null) => void;
};

// Filtros del listado del foro: arriba los temas (etiquetas) en scroll horizontal y justo
// debajo el buscador de hashtags. Las dos cosas se combinan al filtrar
export default function ForumFilterBar({ tags, tagId, onSelectTag, hashtag, onSelectHashtag }: Props) {
  return (
    <View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }}
      >
        <Chip label="Todos" active={!tagId} onPress={() => onSelectTag(null)} />
        {tags.map((tag) => (
          <Chip key={tag.id} label={tag.name} active={tagId === tag.id} onPress={() => onSelectTag(tag.id)} />
        ))}
      </ScrollView>
      <HashtagSearch hashtag={hashtag} onSelect={onSelectHashtag} />
    </View>
  );
}

// Buscador de hashtags. No sugiere nada hasta que se escribe; entonces muestra los hashtags
// que contienen el texto. Para filtrar hay que elegir uno, que queda puesto en la propia barra
function HashtagSearch({ hashtag, onSelect }: { hashtag: string | null; onSelect: (name: string | null) => void }) {
  const [text, setText] = useState('');
  const [editing, setEditing] = useState(false);
  // Las sugerencias solo se ven con el buscador enfocado: al hacer scroll en los hilos pierde
  // el foco y se ocultan; al volver a tocarlo reaparecen con el mismo texto
  const [focused, setFocused] = useState(false);
  const [suggestions, setSuggestions] = useState<HashtagSuggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  // Descarta respuestas que lleguen tarde si el usuario ya ha seguido escribiendo
  const lastRequest = useRef(0);

  const term = normalizeHashtag(text);

  useEffect(() => {
    const requestId = ++lastRequest.current;
    if (!term) {
      setSuggestions([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const timer = setTimeout(() => {
      forumApi
        .searchHashtags(term, 50)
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
  }, [term]);

  const stopEditing = () => {
    setText('');
    setEditing(false);
    Keyboard.dismiss();
  };

  const choose = (name: string) => {
    stopEditing();
    onSelect(name);
  };

  // Hay un hashtag puesto y no se está buscando otro: se muestra en la barra con su ✕
  if (hashtag && !editing) {
    return (
      <View className="mx-5 mt-3 h-11 flex-row items-center rounded-full bg-nanny-selected pl-4 pr-1" style={SHADOWS.card}>
        <TouchableOpacity
          onPress={() => setEditing(true)}
          className="h-full flex-1 flex-row items-center"
          accessibilityRole="button"
          accessibilityLabel={`Filtrando por #${hashtag}. Pulsa para buscar otro hashtag`}
        >
          <Ionicons name="search" size={18} color={COLORS.text} />
          <Text className="ml-2 flex-1 font-figtree-medium text-[16px] text-nanny-text" numberOfLines={1}>
            #{hashtag}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => onSelect(null)}
          className="h-9 w-9 items-center justify-center rounded-full"
          accessibilityRole="button"
          accessibilityLabel={`Quitar el filtro #${hashtag}`}
        >
          <Ionicons name="close" size={20} color={COLORS.text} />
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View className="mx-5 mt-3">
      <View className="h-11 flex-row items-center rounded-full bg-white pl-4 pr-1" style={SHADOWS.card}>
        <Ionicons name="search" size={18} color={COLORS.subtle} />
        <Text className="ml-2 font-figtree-medium text-[16px] text-nanny-muted">#</Text>
        <TextInput
          value={text}
          onChangeText={setText}
          onFocus={() => {
            setEditing(true);
            setFocused(true);
          }}
          onBlur={() => {
            setFocused(false);
            if (!text) setEditing(false);
          }}
          // Se abre ya enfocado si viene de pulsar sobre el hashtag puesto
          autoFocus={editing}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          // Enter elige la primera sugerencia: el filtrado solo se hace con un hashtag existente
          onSubmitEditing={() => suggestions[0] && choose(suggestions[0].name)}
          placeholder="Buscar por hashtag"
          placeholderTextColor={COLORS.subtle}
          className="ml-0.5 flex-1 font-figtree text-[16px] text-nanny-text"
          accessibilityLabel="Buscar por hashtag"
        />
        {editing && (
          <TouchableOpacity
            onPress={stopEditing}
            className="h-9 w-9 items-center justify-center rounded-full"
            accessibilityRole="button"
            accessibilityLabel="Cerrar buscador"
          >
            <Ionicons name="close" size={20} color={COLORS.text} />
          </TouchableOpacity>
        )}
      </View>

      {focused && term !== '' && (
        <View className="mt-2 overflow-hidden rounded-[20px] bg-white" style={SHADOWS.card}>
          {loading && suggestions.length === 0 ? (
            <ActivityIndicator color={COLORS.primary} style={{ paddingVertical: 16 }} />
          ) : suggestions.length === 0 ? (
            <Text className="px-5 py-4 font-figtree text-[14px] text-nanny-muted">
              {failed ? 'No se pudieron cargar los hashtags.' : 'No hay hashtags que coincidan.'}
            </Text>
          ) : (
            <ScrollView
              style={{ maxHeight: SUGGESTIONS_MAX_HEIGHT }}
              nestedScrollEnabled
              keyboardShouldPersistTaps="handled"
            >
              {suggestions.map((suggestion, index) => (
                <TouchableOpacity
                  key={suggestion.id}
                  onPress={() => choose(suggestion.name)}
                  className={`flex-row items-center px-5 py-3 ${index > 0 ? 'border-t border-nanny-border' : ''}`}
                  accessibilityRole="button"
                  accessibilityLabel={`Filtrar por #${suggestion.name}`}
                >
                  <Text className="flex-1 font-figtree-medium text-[15px] text-nanny-text">#{suggestion.name}</Text>
                  <Text className="font-figtree text-[13px] text-nanny-subtle">
                    {suggestion.threadCount} {suggestion.threadCount === 1 ? 'hilo' : 'hilos'}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
        </View>
      )}
    </View>
  );
}

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      className={`rounded-full px-5 py-2 ${active ? 'bg-nanny-selected' : 'bg-white'}`}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
    >
      <Text className="font-figtree text-[16px] text-nanny-text">{label}</Text>
    </TouchableOpacity>
  );
}
