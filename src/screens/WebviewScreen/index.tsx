/**
 * WebviewScreen — Trình duyệt nhúng với tính năng quét link m3u8
 *
 * Style strategy:
 *   - className (NativeWind): layout tĩnh, spacing, typography, border cố định
 *   - style={{}}             : giá trị động theo state (opacity, màu sắc biến đổi)
 *   - StyleSheet.create      : chỉ cho Animated.View (bắt buộc useNativeDriver)
 */
import React, { useState, useRef, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StatusBar,
  Modal,
  ScrollView,
  Animated,
  StyleSheet,
} from 'react-native';
import WebView, { WebViewMessageEvent, WebViewNavigation } from 'react-native-webview';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, DrawerActions } from '@react-navigation/native';
import { Menu, ArrowLeft, ArrowRight, RotateCw, Play, X, DownloadCloud } from 'lucide-react-native';

// ─── Hằng số ngoài component ──────────────────────────────────────────────────
const WEB_SOURCE = { uri: 'https://cinava-app.vercel.app/' };
const HIT_SLOP   = { top: 10, bottom: 10, left: 10, right: 10 };

const SCAN_SCRIPT = `
  (function() {
    const found = [];
    function collect(url) {
      if (typeof url === 'string' && url.includes('.m3u8') && !found.includes(url)) {
        found.push(url);
      }
    }
    document.querySelectorAll('video').forEach(v => {
      collect(v.src);
      collect(v.currentSrc);
      v.querySelectorAll('source').forEach(s => collect(s.src));
    });
    document.querySelectorAll('source').forEach(s => collect(s.src));
    document.querySelectorAll('[data-src],[data-url],[data-video-url],[data-hls]').forEach(el => {
      ['data-src','data-url','data-video-url','data-hls'].forEach(attr => {
        collect(el.getAttribute(attr));
      });
    });
    if (found.length > 0) {
      window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'scan_result', urls: found }));
    } else {
      window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'scan_empty' }));
    }
  })();
  true;
`;

// ─── LinkItem ─────────────────────────────────────────────────────────────────
const LinkItem = React.memo(function LinkItem({
  url,
  index,
  onPress,
}: {
  url: string;
  index: number;
  onPress: (url: string) => void;
}) {
  return (
    <TouchableOpacity
      onPress={() => onPress(url)}
      activeOpacity={0.7}
      className="flex-row items-center rounded-xl p-3 mb-3 bg-app-accent/10"
    >
      <View className="w-10 h-10 rounded-full bg-app-accent items-center justify-center mr-3">
        <Play size={20} color="#fff" fill="#fff" />
      </View>
      <View className="flex-1">
        <Text className="text-white font-bold mb-1">Luồng Video {index + 1}</Text>
        <Text className="text-gray-400 text-xs" numberOfLines={2} ellipsizeMode="middle">
          {url}
        </Text>
      </View>
    </TouchableOpacity>
  );
});

// ─── WebviewScreen ────────────────────────────────────────────────────────────
export default function WebviewScreen() {
  const insets     = useSafeAreaInsets();
  const navigation = useNavigation();
  const webviewRef = useRef<any>(null);

  const [canGoBack,    setCanGoBack]    = useState(false);
  const [canGoForward, setCanGoForward] = useState(false);
  const [foundLinks,   setFoundLinks]   = useState<string[]>([]);
  const [showModal,    setShowModal]    = useState(false);
  const [scanning,     setScanning]     = useState(false);

  // ── Toast ─────────────────────────────────────────────────────────────────
  const toastOpacity = useRef(new Animated.Value(0)).current;
  const toastTimer   = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [toastMsg, setToastMsg] = useState({ text: '', success: true });

  const showToast = useCallback((text: string, success: boolean) => {
    clearTimeout(toastTimer.current);
    setToastMsg({ text, success });
    Animated.sequence([
      Animated.timing(toastOpacity, { toValue: 1, duration: 200, useNativeDriver: true }),
      Animated.delay(2000),
      Animated.timing(toastOpacity, { toValue: 0, duration: 300, useNativeDriver: true }),
    ]).start();
  }, [toastOpacity]);

  // ── Handlers ─────────────────────────────────────────────────────────────
  const handleMessage = useCallback((event: WebViewMessageEvent) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === 'scan_result') {
        const urls = data.urls as string[];
        setFoundLinks(prev => {
          const newLinks = urls.filter(u => !prev.includes(u));
          return [...newLinks, ...prev];
        });
        setShowModal(true);
        showToast(`Tìm thấy ${urls.length} link m3u8!`, true);
      } else if (data.type === 'scan_empty') {
        showToast('Không tìm thấy link m3u8 nào', false);
      }
    } catch { /* ignore */ }
    setScanning(false);
  }, [showToast]);

  const handleNavStateChange = useCallback((navState: WebViewNavigation) => {
    setCanGoBack(navState.canGoBack);
    setCanGoForward(navState.canGoForward);
  }, []);

  const handleScan = useCallback(() => {
    setFoundLinks([]);
    setScanning(true);
    webviewRef.current?.injectJavaScript(SCAN_SCRIPT);
  }, []);

  const handlePlayLink = useCallback((url: string) => {
    setShowModal(false);
    (navigation as any).navigate('VideoPlayer', {
      uri: url, title: 'Bắt từ trang web', duration: 0, startTime: 0,
    });
  }, [navigation]);

  const handleGoBack     = useCallback(() => webviewRef.current?.goBack(), []);
  const handleGoForward  = useCallback(() => webviewRef.current?.goForward(), []);
  const handleReload     = useCallback(() => webviewRef.current?.reload(), []);
  const handleOpenDrawer = useCallback(() => navigation.dispatch(DrawerActions.openDrawer()), [navigation]);
  const handleOpenModal  = useCallback(() => setShowModal(true), []);
  const handleCloseModal = useCallback(() => setShowModal(false), []);

  // ── Dynamic styles (không thể dùng Tailwind vì giá trị là runtime) ────────
  const toastBg = useMemo(
    () => toastMsg.success ? 'rgba(16,185,129,0.92)' : 'rgba(239,68,68,0.92)',
    [toastMsg.success],
  );
  const scanBg = scanning ? 'rgba(124,58,237,0.25)' : 'rgba(124,58,237,0.15)';
  const scanColor = scanning ? '#C4B5FD' : '#A78BFA';

  return (
    <View className="flex-1 bg-app-bg">
      <StatusBar barStyle="light-content" backgroundColor="#0F0B1E" />

      {/* Header */}
      <View
        className="flex-row items-center justify-between px-4 pb-3 border-b border-app-border"
        style={{ paddingTop: insets.top + 8 }}
      >
        {/* Left */}
        <View className="flex-row items-center gap-3">
          <TouchableOpacity
            onPress={handleOpenDrawer}
            className="w-10 h-10 rounded-xl bg-white/[0.06] items-center justify-center"
          >
            <Menu size={20} color="#fff" />
          </TouchableOpacity>
          <Text className="text-white text-lg font-bold">Google</Text>
        </View>

        {/* Right */}
        <View className="flex-row items-center gap-4 mr-1">
          {/* Scan button — màu nền động nên phải dùng style */}
          <TouchableOpacity
            onPress={handleScan}
            disabled={scanning}
            className="flex-row items-center rounded-xl px-3 py-1.5 gap-1.5"
            style={{ backgroundColor: scanBg }}
          >
            <DownloadCloud size={16} color={scanColor} />
            <Text style={{ color: scanColor, fontSize: 12, fontWeight: '600' }}>
              {scanning ? 'Đang quét...' : 'Quét m3u8'}
            </Text>
          </TouchableOpacity>

          {/* Back — opacity động */}
          <TouchableOpacity
            onPress={handleGoBack}
            disabled={!canGoBack}
            style={{ opacity: canGoBack ? 1 : 0.3 }}
            hitSlop={HIT_SLOP}
          >
            <ArrowLeft size={20} color="#fff" />
          </TouchableOpacity>

          {/* Forward — opacity động */}
          <TouchableOpacity
            onPress={handleGoForward}
            disabled={!canGoForward}
            style={{ opacity: canGoForward ? 1 : 0.3 }}
            hitSlop={HIT_SLOP}
          >
            <ArrowRight size={20} color="#fff" />
          </TouchableOpacity>

          <TouchableOpacity onPress={handleReload} hitSlop={HIT_SLOP}>
            <RotateCw size={18} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>

      {/* WebView */}
      <View className="flex-1">
        <WebView
          ref={webviewRef}
          source={WEB_SOURCE}
          style={{ flex: 1, backgroundColor: '#1A1530' }}
          onMessage={handleMessage}
          onNavigationStateChange={handleNavStateChange}
          startInLoadingState
          allowsInlineMediaPlayback
        />
      </View>

      {/* FAB */}
      {foundLinks.length > 0 && !showModal && (
        <TouchableOpacity
          onPress={handleOpenModal}
          className="absolute bottom-6 right-6 bg-app-accent flex-row items-center px-4 py-3 rounded-3xl elevation-5"
          style={{ elevation: 5, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.3, shadowRadius: 4 }}
        >
          <DownloadCloud size={20} color="#fff" />
          <Text className="text-white font-bold ml-2">
            Bắt được {foundLinks.length} video
          </Text>
        </TouchableOpacity>
      )}

      {/* Modal */}
      <Modal visible={showModal} transparent animationType="slide" onRequestClose={handleCloseModal}>
        <View className="flex-1 justify-end bg-black/60">
          <View className="bg-app-surface rounded-t-2xl p-5" style={{ maxHeight: '70%' }}>
            <View className="flex-row justify-between items-center mb-4">
              <Text className="text-white text-lg font-bold">Luồng video m3u8 phát hiện</Text>
              <TouchableOpacity onPress={handleCloseModal} className="p-1 bg-white/10 rounded-xl">
                <X size={20} color="#fff" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {foundLinks.map((url, idx) => (
                <LinkItem key={url} url={url} index={idx} onPress={handlePlayLink} />
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Toast — Animated.View bắt buộc dùng StyleSheet cho useNativeDriver */}
      <Animated.View
        pointerEvents="none"
        style={[styles.toast, { opacity: toastOpacity, backgroundColor: toastBg }]}
      >
        <Text className="text-white font-bold text-sm">
          {toastMsg.success ? '✓  ' : '✕  '}{toastMsg.text}
        </Text>
      </Animated.View>
    </View>
  );
}

// StyleSheet chỉ dùng cho Animated.View (cần useNativeDriver)
const styles = StyleSheet.create({
  toast: {
    position: 'absolute', bottom: 32, left: 24, right: 24,
    borderRadius: 14, paddingVertical: 12, paddingHorizontal: 18,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    elevation: 10,
  },
});
