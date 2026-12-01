import React from 'react';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';

/**
 * Ilustraciones de pingüino de las cabeceras (solo decorativas), con estilo de
 * dibujo a mano: trazo fino e irregular con un segundo repaso a lápiz,
 * colores suaves, brillo en los ojos y mejillas.
 * - "peek": un pingüino asomándose con las aletas levantadas.
 * - "family": un pingüino grande y uno pequeño de pie.
 */

const LINE = '#2A2A2E';
const STROKE = 1.5;

type Props = { variant?: 'peek' | 'family'; width?: number };

// Degradados compartidos; cada <Svg> define los suyos con un prefijo propio
export function Gradients({ id }: { id: string }) {
  return (
    <Defs>
      <RadialGradient id={`${id}-body`} cx="38%" cy="28%" rx="75%" ry="75%">
        <Stop offset="0" stopColor="#A6D9F6" />
        <Stop offset="0.7" stopColor="#8CCBF2" />
        <Stop offset="1" stopColor="#78BBE8" />
      </RadialGradient>
      <LinearGradient id={`${id}-flipper`} x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor="#86C6EF" />
        <Stop offset="1" stopColor="#6FB3E3" />
      </LinearGradient>
      <LinearGradient id={`${id}-belly`} x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor="#FFFFFF" />
        <Stop offset="1" stopColor="#F4F8FB" />
      </LinearGradient>
      <LinearGradient id={`${id}-orange`} x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor="#FFC27A" />
        <Stop offset="1" stopColor="#EE9445" />
      </LinearGradient>
    </Defs>
  );
}

/**
 * Un pingüino dibujado en una caja de 100 x 132 (coordenadas locales).
 * `flippersUp` levanta las aletas (saludo); `feet` dibuja patas y sombra.
 */
export function PenguinFigure({
  id,
  x,
  y,
  scale = 1,
  flippersUp = false,
  feet = true,
}: {
  id: string;
  x: number;
  y: number;
  scale?: number;
  flippersUp?: boolean;
  feet?: boolean;
}) {
  // El trazo se compensa para que no engorde ni adelgace al escalar
  const sw = STROKE / scale;
  return (
    <G transform={`translate(${x} ${y}) scale(${scale})`}>
      {feet && <Ellipse cx={50} cy={130} rx={36} ry={4} fill="#000000" opacity={0.08} />}

      {/* Aletas (detrás del cuerpo) */}
      {flippersUp ? (
        <>
          <Path d="M16 62 C4 50 -3 32 2 22 C6 15 14 24 20 38 C23 46 25 54 24 60 Z" fill={`url(#${id}-flipper)`} stroke={LINE} strokeWidth={sw} strokeLinejoin="round" />
          <Path d="M84 62 C96 50 103 32 98 22 C94 15 86 24 80 38 C77 46 75 54 76 60 Z" fill={`url(#${id}-flipper)`} stroke={LINE} strokeWidth={sw} strokeLinejoin="round" />
        </>
      ) : (
        <>
          <Path d="M13 56 C4 68 -1 86 3 97 C6 103 13 96 16 86 C18 78 18 66 17 58 Z" fill={`url(#${id}-flipper)`} stroke={LINE} strokeWidth={sw} strokeLinejoin="round" />
          <Path d="M87 56 C96 68 101 86 97 97 C94 103 87 96 84 86 C82 78 82 66 83 58 Z" fill={`url(#${id}-flipper)`} stroke={LINE} strokeWidth={sw} strokeLinejoin="round" />
        </>
      )}

      {/* Patas palmeadas */}
      {feet && (
        <>
          <Path d="M29 120 C22 124 21 131 26 131.5 C29 132 31 130 33 130.5 C35 131.5 38 132 40 130.5 C44 128 43 122 39 119 Z" fill={`url(#${id}-orange)`} stroke={LINE} strokeWidth={sw * 0.8} strokeLinejoin="round" />
          <Path d="M71 120 C78 124 79 131 74 131.5 C71 132 69 130 67 130.5 C65 131.5 62 132 60 130.5 C56 128 57 122 61 119 Z" fill={`url(#${id}-orange)`} stroke={LINE} strokeWidth={sw * 0.8} strokeLinejoin="round" />
        </>
      )}

      {/* Cuerpo: contorno ligeramente irregular, como trazado a mano */}
      <Path
        d="M50 4 C73 3.5 87 25 90 53 C93 82 93 106 83 119 C73 128 28 128.5 17.5 119.5 C7 107 7.5 83 10 54 C12.5 26 27 4.5 50 4 Z"
        fill={`url(#${id}-body)`}
        stroke={LINE}
        strokeWidth={sw}
        strokeLinejoin="round"
      />
      {/* Repaso a lápiz: segundo trazo suelto y desplazado */}
      <Path
        d="M49 5 C72 5 86.5 26 89.2 53.5 C92 83 91.5 105.5 82 118 M18.5 118.5 C8.5 106 9 82 11 54.5 C13.5 27 28 6 47 5"
        fill="none"
        stroke={LINE}
        strokeWidth={sw * 0.6}
        strokeLinecap="round"
        opacity={0.35}
      />
      {/* Barriga */}
      <Path
        d="M50 29 C65 29.5 75.5 47 76.5 71 C77.5 95 74 111 66 117.5 C58 122 42 122.5 34 117.5 C26 111.5 22.5 95 23.5 71 C24.5 47 35 28.5 50 29 Z"
        fill={`url(#${id}-belly)`}
      />

      {/* Ojos con brillo */}
      <Circle cx={38} cy={26} r={4.3} fill={LINE} />
      <Circle cx={62} cy={26} r={4.3} fill={LINE} />
      <Circle cx={36.7} cy={24.5} r={1.4} fill="#FFFFFF" />
      <Circle cx={60.7} cy={24.5} r={1.4} fill="#FFFFFF" />

      {/* Mejillas */}
      <Ellipse cx={30} cy={36} rx={5} ry={3} fill="#F59A9A" opacity={0.45} />
      <Ellipse cx={70} cy={36} rx={5} ry={3} fill="#F59A9A" opacity={0.45} />

      {/* Pico */}
      <Path
        d="M42.5 32.5 C45 29 55 29 57.5 32.5 C56 37 52.5 38.5 50 38.5 C47.5 38.5 44 37 42.5 32.5 Z"
        fill={`url(#${id}-orange)`}
        stroke={LINE}
        strokeWidth={sw * 0.8}
        strokeLinejoin="round"
      />
      <Path d="M44.5 33.5 C47 35 53 35 55.5 33.5" stroke={LINE} strokeWidth={sw * 0.5} strokeLinecap="round" fill="none" opacity={0.6} />
    </G>
  );
}

export default function Penguin({ variant = 'peek', width = 150 }: Props) {
  if (variant === 'family') {
    return (
      <Svg width={width} height={width * 0.82} viewBox="0 0 170 140">
        <Gradients id="pgFamily" />
        <PenguinFigure id="pgFamily" x={64} y={3} scale={0.98} />
        <PenguinFigure id="pgFamily" x={12} y={65} scale={0.56} />
      </Svg>
    );
  }

  // Asomándose: el cuerpo queda cortado por el borde inferior
  return (
    <Svg width={width} height={width * 0.56} viewBox="0 0 160 90">
      <Gradients id="pgPeek" />
      <PenguinFigure id="pgPeek" x={30} y={8} flippersUp feet={false} />
    </Svg>
  );
}
