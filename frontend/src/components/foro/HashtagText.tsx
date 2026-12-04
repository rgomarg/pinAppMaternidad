import React from 'react';
import { Text, type TextProps } from 'react-native';
import { splitHashtags } from '../../utils/hashtags';

type Props = TextProps & {
  children: string;
  // Hashtags guardados en el hilo: solo esos se resaltan (los que pasan del máximo no cuentan)
  hashtags?: string[];
  // Si se pasa, cada hashtag se puede pulsar (p. ej. para filtrar el listado)
  onPressHashtag?: (name: string) => void;
};

// Texto del hilo con los #hashtags resaltados y, opcionalmente, pulsables
export default function HashtagText({ children, hashtags, onPressHashtag, ...textProps }: Props) {
  const known = hashtags ? new Set(hashtags) : null;
  return (
    <Text {...textProps}>
      {splitHashtags(children).map((segment, index) =>
        segment.hashtag && (!known || known.has(segment.hashtag)) ? (
          <Text
            key={index}
            className="font-figtree-semibold text-nanny-primary-dark"
            onPress={onPressHashtag ? () => onPressHashtag(segment.hashtag!) : undefined}
            accessibilityRole={onPressHashtag ? 'link' : undefined}
            accessibilityLabel={onPressHashtag ? `Ver hilos con #${segment.hashtag}` : undefined}
          >
            {segment.text}
          </Text>
        ) : (
          segment.text
        ),
      )}
    </Text>
  );
}
