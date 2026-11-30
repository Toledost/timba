import React, { useEffect, useState } from 'react';
import { Tabs, useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useConfigStore, usePlayersStore, useSessionStore, useHistoryStore } from '../src/store';
import { ConfirmDialog } from '../src/components/ConfirmDialog';
import { Icon } from '../src/components/ui/Icon';
import { Colors } from '../src/theme';

// El splash queda visible hasta que se cargan los datos: así no parpadea
// "No hay partida activa" antes de mostrar la partida en curso.
SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const router = useRouter();
  const [isReady, setIsReady] = useState(false);
  const [showRecoveryModal, setShowRecoveryModal] = useState(false);

  useEffect(() => {
    Promise.all([
      useConfigStore.getState().loadConfig(),
      usePlayersStore.getState().loadPlayers(),
      useSessionStore.getState().loadSession(),
      useHistoryStore.getState().loadHistory(),
    ]).finally(() => {
      setIsReady(true);
      SplashScreen.hideAsync().catch(() => {});
      const { session } = useSessionStore.getState();
      if (session && !session.isActive) setShowRecoveryModal(true);
    });
  }, []);

  if (!isReady) return null;

  return (
    <>
      <StatusBar style="light" backgroundColor={Colors.background} />
      <ConfirmDialog
        visible={showRecoveryModal}
        title="Partida sin cerrar"
        message="Hay una partida activa que no fue guardada. ¿Qué querés hacer?"
        confirmLabel="Ir a cerrar la partida"
        cancelLabel="Continuar jugando"
        tone="primary"
        onConfirm={() => { setShowRecoveryModal(false); router.push('/history?openChips=1'); }}
        onCancel={() => setShowRecoveryModal(false)}
      />
      <Tabs
        screenOptions={{
          headerStyle: { backgroundColor: Colors.background },
          headerTintColor: Colors.text,
          headerTitleStyle: { fontWeight: '700', fontSize: 18 },
          tabBarStyle: {
            backgroundColor: Colors.surface,
            borderTopColor: Colors.border,
            borderTopWidth: 1,
            height: 60,
            paddingBottom: 8,
          },
          tabBarActiveTintColor: Colors.accent,
          tabBarInactiveTintColor: Colors.textSecondary,
          tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: 'Mesa',
            tabBarIcon: ({ color, size }) => <Icon name="cards-playing-spade" size={size} color={color} />,
          }}
        />
        <Tabs.Screen
          name="players"
          options={{
            title: 'Jugadores',
            tabBarIcon: ({ color, size }) => <Icon name="account-group" size={size} color={color} />,
          }}
        />
        <Tabs.Screen
          name="history"
          options={{
            title: 'Historial',
            tabBarIcon: ({ color, size }) => <Icon name="history" size={size} color={color} />,
          }}
        />
        <Tabs.Screen
          name="settings"
          options={{
            title: 'Config',
            tabBarIcon: ({ color, size }) => <Icon name="cog" size={size} color={color} />,
          }}
        />
      </Tabs>
    </>
  );
}
