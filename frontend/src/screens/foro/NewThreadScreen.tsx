import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { forumApi, type Tag } from '../../api/forum';
import { useFamilySelection } from '../../context/FamilySelectionContext';
import TagChips from '../../components/foro/TagChips';
import ScreenBackground from '../../components/ScreenBackground';
import { extractHashtags, MAX_HASHTAGS_PER_THREAD } from '../../utils/hashtags';

// Mismos límites que CreateThreadDto en el backend
const MAX_TITLE = 150;
const MAX_CONTENT = 5000;

export default function NewThreadScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const { selectedUserId } = useFamilySelection();

  const [tags, setTags] = useState<Tag[]>([]);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tagIds, setTagIds] = useState<number[]>([]);
  const [saving, setSaving] = useState(false);
  // Los errores se muestran tras el primer intento de publicar, no mientras se escribe
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    forumApi.getTags().then(setTags).catch(() => setTags([]));
  }, []);

  const toggleTag = (id: number) =>
    setTagIds((current) => (current.includes(id) ? current.filter((tagId) => tagId !== id) : [...current, id]));

  const errors = {
    title: title.trim() ? null : 'El título es obligatorio',
    content: content.trim() ? null : 'El mensaje es obligatorio',
    tags: tagIds.length > 0 ? null : 'Debes seleccionar al menos una etiqueta',
  };
  const isValid = !errors.title && !errors.content && !errors.tags;
  // Vista previa de los hashtags que se guardarán (los escribe el usuario en el mensaje con #)
  const hashtags = extractHashtags(content);

  const publish = async () => {
    setSubmitted(true);
    if (!selectedUserId || !isValid || saving) return;
    setSaving(true);
    try {
      const thread = await forumApi.createThread({
        title: title.trim(),
        content: content.trim(),
        ownerId: selectedUserId,
        tagIds,
      });
      // replace: al volver desde el hilo nuevo se llega al listado, no al formulario
      navigation.replace('ThreadDetail', { threadId: thread.id });
    } catch (e) {
      Alert.alert('No se pudo publicar', e instanceof Error ? e.message : 'Inténtalo de nuevo.');
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1, paddingTop: insets.top }}
      className="bg-nanny-bg"
    >
      <ScreenBackground />
      <View className="flex-row items-center justify-between px-6 pb-3 pt-5">
        <TouchableOpacity onPress={() => navigation.goBack()} accessibilityRole="button">
          <Text className="font-figtree text-[16px] text-nanny-text">Cancelar</Text>
        </TouchableOpacity>
        <Text className="font-figtree-medium text-[22px] text-nanny-text">Nuevo hilo</Text>
        <TouchableOpacity onPress={publish} disabled={saving} accessibilityRole="button">
          {saving ? (
            <ActivityIndicator color="#46424A" />
          ) : (
            <Text className={`font-figtree-medium text-[16px] ${submitted && !isValid ? 'text-nanny-subtle' : 'text-nanny-text'}`}>
              Publicar
            </Text>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ padding: 24 }} keyboardShouldPersistTaps="handled">
        <Text className="mb-3 font-figtree-medium text-[17px] text-nanny-text">Título *</Text>
        <TextInput
          value={title}
          onChangeText={setTitle}
          maxLength={MAX_TITLE}
          placeholder="¿Sobre qué quieres preguntar?"
          placeholderTextColor="#9E9EA3"
          className="mb-1 rounded-full bg-white px-6 py-4 font-figtree text-[16px] text-nanny-text shadow-sm"
        />
        <View className="mb-5 flex-row">
          <FieldError message={submitted ? errors.title : null} />
          <Text className="font-figtree text-caption text-nanny-muted">
            {title.length}/{MAX_TITLE}
          </Text>
        </View>

        <Text className="mb-3 font-figtree-medium text-[17px] text-nanny-text">Mensaje *</Text>
        <TextInput
          value={content}
          onChangeText={setContent}
          maxLength={MAX_CONTENT}
          placeholder="Cuenta tu situación con el detalle que quieras. Puedes añadir #hashtags"
          placeholderTextColor="#9E9EA3"
          multiline
          textAlignVertical="top"
          style={{ minHeight: 160 }}
          className="mb-1 rounded-[24px] bg-white px-5 py-4 font-figtree text-[16px] text-nanny-text shadow-sm"
        />
        <View className="mb-5">
          <View className="flex-row">
            <FieldError message={submitted ? errors.content : null} />
          </View>
          {hashtags.length > 0 ? (
            <View className="mt-1 flex-row flex-wrap items-center gap-2">
              <Text className="font-figtree text-caption text-nanny-muted">Hashtags:</Text>
              {hashtags.map((name) => (
                <View key={name} className="rounded-full bg-nanny-soft px-2.5 py-0.5">
                  <Text className="font-figtree text-[12px] text-nanny-primary-dark">#{name}</Text>
                </View>
              ))}
            </View>
          ) : (
            <Text className="font-figtree text-caption text-nanny-subtle">
              Escribe #palabra en el mensaje para que otras familias encuentren tu hilo (máx. {MAX_HASHTAGS_PER_THREAD}).
            </Text>
          )}
        </View>

        <Text className="mb-3 font-figtree-medium text-[17px] text-nanny-text">Etiquetas *</Text>
        <TagChips tags={tags} selected={tagIds} onToggle={toggleTag} />
        <View className="mt-1 flex-row">
          <FieldError message={submitted ? errors.tags : null} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function FieldError({ message }: { message: string | null }) {
  return <Text className="font-figtree flex-1 text-caption text-red-500">{message ?? ''}</Text>;
}
