import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';

type AppSessionContextValue = {
  restart: () => void;
  showWelcome: boolean;
  enterApp: () => void;
  openWelcome: () => void;
};

// Permite volver a arrancar la interfaz desde cero (sin usuario elegido ni datos en pantalla),
// por ejemplo tras reiniciar la base de datos de la demostración, y alternar con la pantalla de bienvenida.
const AppSessionContext = createContext<AppSessionContextValue | undefined>(undefined);

export function AppSessionProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState(0);
  const [showWelcome, setShowWelcome] = useState(true);

  const restart = useCallback(() => {
    setShowWelcome(true);
    setSession((current) => current + 1);
  }, []);

  const enterApp = useCallback(() => setShowWelcome(false), []);
  const openWelcome = useCallback(() => setShowWelcome(true), []);

  const value = useMemo(
    () => ({ restart, showWelcome, enterApp, openWelcome }),
    [restart, showWelcome, enterApp, openWelcome],
  );

  return (
    <AppSessionContext.Provider value={value}>
      {/* Al cambiar la key, React desmonta todo lo de dentro y lo monta de nuevo */}
      <React.Fragment key={session}>{children}</React.Fragment>
    </AppSessionContext.Provider>
  );
}

export function useRestartApp() {
  const ctx = useContext(AppSessionContext);
  if (!ctx) {
    throw new Error('useRestartApp must be used inside AppSessionProvider');
  }
  return ctx.restart;
}

export function useWelcome() {
  const ctx = useContext(AppSessionContext);
  if (!ctx) {
    throw new Error('useWelcome must be used inside AppSessionProvider');
  }
  return {
    showWelcome: ctx.showWelcome,
    enterApp: ctx.enterApp,
    openWelcome: ctx.openWelcome,
  };
}
