import React, { createContext, useContext, useState } from 'react';

// Permite volver a arrancar la interfaz desde cero (sin usuario elegido ni datos en pantalla),
// por ejemplo tras reiniciar la base de datos de la demostración.
const AppSessionContext = createContext<(() => void) | undefined>(undefined);

export function AppSessionProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState(0);
  return (
    <AppSessionContext.Provider value={() => setSession((current) => current + 1)}>
      {/* Al cambiar la key, React desmonta todo lo de dentro y lo monta de nuevo */}
      <React.Fragment key={session}>{children}</React.Fragment>
    </AppSessionContext.Provider>
  );
}

export function useRestartApp() {
  const restart = useContext(AppSessionContext);
  if (!restart) {
    throw new Error('useRestartApp must be used inside AppSessionProvider');
  }
  return restart;
}
