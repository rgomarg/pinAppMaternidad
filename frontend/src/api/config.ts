// URL del backend.
// - Desplegado (EAS Update / APK): se toma de EXPO_PUBLIC_API_URL, una variable del entorno
//   "preview" de EAS (expo.dev). Expo la incrusta al generar el bundle. Ver DESPLIEGUE.md.
// - En local (npx expo start): la variable no existe, así que se usa la IP del portátil.

//CAMBIAR IP PARA PODER HACER LLAMADAS AL PORTATIL.
const LOCAL_IP = '192.168.2.69'; // Cámbiala si tu IP cambia

const PORT = 3000;

export const API_URL = process.env.EXPO_PUBLIC_API_URL || `http://${LOCAL_IP}:${PORT}`;
