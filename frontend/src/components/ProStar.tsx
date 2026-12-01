import React from 'react';
import { Ionicons } from '@expo/vector-icons';

// Estrella única que identifica todo lo que es del plan PRO (botones, etiquetas, avisos).
// Mismo icono y mismo color en toda la app; solo cambia el tamaño según el sitio.
export const PRO_STAR_COLOR = '#F5B83D';

export default function ProStar({ size = 16 }: { size?: number }) {
  return <Ionicons name="star" size={size} color={PRO_STAR_COLOR} />;
}
