import './global.css';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import React, { useEffect } from 'react';
import { Platform, View } from 'react-native';
import { DefaultTheme, NavigationContainer, createNavigationContainerRef } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';

import HomeScreen from './src/screens/HomeScreen';
import CalendarioScreen from './src/screens/CalendarioScreen';
import FamiliaScreen from './src/screens/FamiliaScreen';
import ForoScreen from './src/screens/ForoScreen';
import ChildRegistrationScreen from './src/screens/ChildRegistrationScreen';
import CrearEventoScreen from './src/screens/CrearEventoScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import MejorarPlanScreen from './src/screens/MejorarPlanScreen';
import WelcomeScreen from './src/screens/WelcomeScreen';
import * as Notifications from 'expo-notifications';
import { FamilySelectionProvider, useFamilySelection } from './src/context/FamilySelectionContext';
import { AppSessionProvider, useWelcome } from './src/context/AppSessionContext';
import { SafeAreaProvider, initialWindowMetrics } from 'react-native-safe-area-context';
import { TabletViewport, useViewport } from './src/components/TabletViewport';
import { COLORS, FONTS } from './src/theme';
import { useFonts, Figtree_400Regular, Figtree_500Medium, Figtree_600SemiBold, Figtree_700Bold } from '@expo-google-fonts/figtree';


const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

// Configurar cómo reacciona la app cuando llega una notificación (incluso con la app abierta)
Notifications.setNotificationHandler({
  handleNotification: async () => ({

    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

function TabNavigator() {
  return <MainTabs />;
}

// El administrador no gestiona hijos: se le ocultan Calendario y Familia y solo ve
// su inicio (resumen de moderación) y el foro con las funciones de moderación
function MainTabs() {
  const { isAdmin } = useFamilySelection();
  const { isTablet, insets } = useViewport();
  return (
        <Tab.Navigator
        screenOptions={({ route }) => ({
          headerShown: false, // We hide the default header to use our custom one in HomeScreen
          tabBarIcon: ({ focused, color, size }) => {
            let iconName;

            // Iconos de línea también cuando la pestaña está activa (como en el prototipo)
            if (route.name === 'Datos') {
              iconName = 'analytics-outline';
            } else if (route.name === 'Calendario') {
              iconName = 'calendar-outline';
            } else if (route.name === 'Familia') {
              iconName = 'people-outline';
            } else if (route.name === 'Foro') {
              iconName = 'chatbubbles-outline';
            }

            return <TabIcon name={iconName as any} focused={focused} size={size} color={color} />;
          },
          tabBarActiveTintColor: COLORS.primary,
          tabBarInactiveTintColor: COLORS.tabInactive,
          // Como en el mockup: solo iconos, barra blanca sin sombra
          tabBarShowLabel: false,
          tabBarStyle: {
            backgroundColor: COLORS.surface,
            borderTopWidth: 0,
            // En Android reserva el inset del sistema y deja la barra algo más compacta.
            // En iOS conserva la altura original.
            height: Platform.OS === 'android'
              ? (isTablet ? 44 : 76) + Math.round(insets.bottom)
              : (isTablet ? 44 + Math.round(insets.bottom) : 84),
            paddingTop: isTablet ? 4 : 14,
            elevation: 0,
            shadowOpacity: 0,
          },
          // El contenido de cada pestaña termina recto sobre la barra blanca
          sceneStyle: {
            backgroundColor: COLORS.background,
          },
        })}
        >
          <Tab.Screen
            name="Datos"
            component={HomeScreen}
            options={isAdmin ? { title: 'Inicio', tabBarIcon: adminHomeIcon } : { tabBarLabel: 'Inicio' }}
          />
          {!isAdmin && <Tab.Screen name="Familia" component={FamiliaScreen} />}
          {!isAdmin && <Tab.Screen name="Calendario" component={CalendarioScreen} />}
          <Tab.Screen name="Foro" component={ForoScreen} options={{ tabBarLabel: 'Comunidad' }} />
        </Tab.Navigator>
  );
}

const adminHomeIcon = ({ focused, color, size }: { focused: boolean; color: string; size: number }) => (
  <TabIcon name="shield-checkmark-outline" focused={focused} size={size} color={color} />
);

// Icono de pestaña: oscuro cuando está activa y gris cuando no (solo estético)
function TabIcon({ name, color }: { name: React.ComponentProps<typeof Ionicons>['name']; focused: boolean; size: number; color: string }) {
  const { isTablet } = useViewport();
  return <Ionicons name={name} size={isTablet ? 20 : 28} color={color} />;
}

// Fondo blanco detrás de las esquinas redondeadas del contenido
const NAV_THEME = { ...DefaultTheme, colors: { ...DefaultTheme.colors, background: COLORS.surface } };

const navigationRef = createNavigationContainerRef<any>();

function RootNavigator() {
  const { isTablet } = useViewport();
  const { showWelcome, enterApp } = useWelcome();

  const handleEnterFromWelcome = () => {
    if (navigationRef.isReady()) {
      navigationRef.navigate('MainTabs', { screen: 'Datos' });
    }
    enterApp();
  };

  return (
    <View style={{ flex: 1 }}>
      <NavigationContainer ref={navigationRef} theme={NAV_THEME}>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          {/* Pestañas principales */}
          <Stack.Screen name="MainTabs" component={TabNavigator} />
          {/* Pantalla para añadir un hijo */}
          <Stack.Screen name="RegistroHijo" component={ChildRegistrationScreen} />
          {/* Pantalla para crear evento */}
          <Stack.Screen 
            name="CrearEvento" 
            component={CrearEventoScreen} 
            options={{ presentation: isTablet ? 'card' : 'modal', animation: 'slide_from_bottom' }} // Se abre como modal nativo deslizable
          />
          <Stack.Screen name="MiPerfil" component={ProfileScreen} />
          {/* Mejorar plan a PRO (sin pasarela de pago todavía) */}
          <Stack.Screen name="MejorarPlan" component={MejorarPlanScreen} />
        </Stack.Navigator>
      </NavigationContainer>
      {showWelcome && <WelcomeScreen onEnter={handleEnterFromWelcome} />}
    </View>
  );
}

export default function App() {
  const [fontsLoaded] = useFonts({ Figtree_400Regular, Figtree_500Medium, Figtree_600SemiBold, Figtree_700Bold });

  useEffect(() => {
    async function configureNotifications() {
      // 1. Canal predeterminado para Android con máxima importancia y sonido
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
          name: 'default',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: COLORS.primary,
          sound: 'default',
        }).catch(() => {});
      }
      // 2. Solicitar permisos de notificación al iniciar (compatible con iOS y Android)
      await Notifications.requestPermissionsAsync({
        ios: {
          allowAlert: true,
          allowBadge: true,
          allowSound: true,
        },
      });
    }
    configureNotifications();
  }, []);

  // Hasta que Figtree esté cargada se muestra solo el fondo, para no pintar con la fuente del sistema
  if (!fontsLoaded) {
    return <View style={{ flex: 1, backgroundColor: COLORS.background }} />;
  }

  return (
    // El provider envuelve todo el navegador para que las pantallas del Stack (p. ej. MejorarPlan) accedan al usuario seleccionado
    // Necesario para los gestos de deslizar (react-native-gesture-handler)
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider initialMetrics={initialWindowMetrics}>
        <TabletViewport backgroundColor={COLORS.surface}>
          <AppSessionProvider>
            <FamilySelectionProvider>
              <RootNavigator />
            </FamilySelectionProvider>
          </AppSessionProvider>
        </TabletViewport>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
