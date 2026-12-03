import React, { createContext, useContext, useMemo, useState } from 'react';
import {
  Dimensions,
  Modal,
  type ModalProps,
  View,
  useWindowDimensions,
} from 'react-native';
import {
  type EdgeInsets,
  SafeAreaFrameContext,
  SafeAreaInsetsContext,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

type ViewportInfo = {
  isTablet: boolean;
  scale: number;
  width: number;
  height: number;
  insets: EdgeInsets;
};

const ZERO_INSETS: EdgeInsets = { top: 0, right: 0, bottom: 0, left: 0 };

const ViewportContext = createContext<ViewportInfo>({
  isTablet: false,
  scale: 1,
  width: Dimensions.get('window').width,
  height: Dimensions.get('window').height,
  insets: ZERO_INSETS,
});

export function useViewport() {
  return useContext(ViewportContext);
}

// Calcula el factor de escala para que en tablets la app se vea proporcionada
// sin resultar ni diminuta ni excesivamente ampliada.
function computeTabletMetrics(windowWidth: number, windowHeight: number, rawInsets: EdgeInsets): ViewportInfo {
  const screen = Dimensions.get('screen');
  const shortestSide = Math.min(screen.width, screen.height);
  const isTablet = windowWidth >= 600 && shortestSide >= 600;

  if (!isTablet) {
    return {
      isTablet: false,
      scale: 1,
      width: windowWidth,
      height: windowHeight,
      insets: rawInsets,
    };
  }

  // Usa screen.height para que la escala no cambie al abrir el teclado en Android
  const scale = Math.max(1, Math.min(windowWidth / 540, screen.height / 820, 1.35));
  return {
    isTablet: true,
    scale,
    width: windowWidth / scale,
    height: windowHeight / scale,
    insets: {
      top: rawInsets.top / scale,
      right: rawInsets.right / scale,
      bottom: rawInsets.bottom / scale,
      left: rawInsets.left / scale,
    },
  };
}

function ScaledCanvas({
  children,
  scale,
  width,
  height,
  insets,
  backgroundColor,
}: {
  children: React.ReactNode;
  scale: number;
  width: number;
  height: number;
  insets: EdgeInsets;
  backgroundColor?: string;
}) {
  const frame = useMemo(() => ({ x: 0, y: 0, width, height }), [width, height]);

  return (
    <View
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        backgroundColor,
      }}
    >
      <View style={{ width, height, transform: [{ scale }] }}>
        <SafeAreaInsetsContext.Provider value={insets}>
          <SafeAreaFrameContext.Provider value={frame}>
            {children}
          </SafeAreaFrameContext.Provider>
        </SafeAreaInsetsContext.Provider>
      </View>
    </View>
  );
}

export function TabletViewport({
  children,
  backgroundColor,
}: {
  children: React.ReactNode;
  backgroundColor?: string;
}) {
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const rawInsets = useSafeAreaInsets();
  const metrics = useMemo(
    () => computeTabletMetrics(windowWidth, windowHeight, rawInsets),
    [windowWidth, windowHeight, rawInsets],
  );

  if (!metrics.isTablet) {
    return <ViewportContext.Provider value={metrics}>{children}</ViewportContext.Provider>;
  }

  return (
    <ViewportContext.Provider value={metrics}>
      <ScaledCanvas
        scale={metrics.scale}
        width={metrics.width}
        height={metrics.height}
        insets={metrics.insets}
        backgroundColor={backgroundColor}
      >
        {children}
      </ScaledCanvas>
    </ViewportContext.Provider>
  );
}

/**
 * Reemplazo directo de Modal que conserva la escala de tablet dentro de la ventana modal.
 */
export function ScaledModal({ children, ...props }: ModalProps) {
  const { isTablet, scale, insets } = useViewport();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const [modalSize, setModalSize] = useState<{ width: number; height: number } | null>(null);

  if (!isTablet) {
    return <Modal {...props}>{children}</Modal>;
  }

  const hostWidth = modalSize?.width ?? windowWidth;
  const hostHeight = modalSize?.height ?? windowHeight;

  return (
    <Modal {...props}>
      <View
        style={{ flex: 1 }}
        onLayout={(e) => {
          const { width, height } = e.nativeEvent.layout;
          if (width > 0 && height > 0) {
            setModalSize((prev) =>
              prev && prev.width === width && prev.height === height ? prev : { width, height },
            );
          }
        }}
      >
        <ScaledCanvas scale={scale} width={hostWidth / scale} height={hostHeight / scale} insets={insets}>
          {children}
        </ScaledCanvas>
      </View>
    </Modal>
  );
}
