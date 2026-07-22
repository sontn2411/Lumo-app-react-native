/**
 * PlayerViewControls.tsx
 * Các sub-components hiển thị của PlayerView:
 *   - VolumeIcon    : icon thay đổi theo mức âm lượng
 *   - VolumeSlider  : thanh kéo âm lượng
 *   - SeekBar       : thanh tua video
 *   - SeekIndicator : hiệu ứng double-tap ±10s
 *
 * Tất cả đều React.memo để tránh re-render không cần thiết.
 */
import React, { useEffect } from 'react';
import {
  View,
  Text,
  TouchableWithoutFeedback,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
} from 'react-native-reanimated';
import {
  Volume1,
  Volume2,
  VolumeX,
  SkipBack,
  SkipForward,
} from 'lucide-react-native';

// ─── VolumeIcon ───────────────────────────────────────────────────────────────
// Icon thay đổi theo mức volume: 🔇 / 🔉 / 🔊
export function VolumeIcon({
  volume,
  muted,
}: {
  volume: number;
  muted: boolean;
}) {
  if (muted || volume === 0) return <VolumeX size={18} color="#fff" />;
  if (volume < 0.5) return <Volume1 size={18} color="#fff" />;
  return <Volume2 size={18} color="#fff" />;
}

// ─── VolumeSlider ─────────────────────────────────────────────────────────────
// Thanh kéo âm lượng nhỏ gọn (130px) hiển thị inline trong top bar.
// Tap để đặt giá trị. Tự ẩn sau 2s (được xử lý bởi parent).
export const VOLUME_SLIDER_WIDTH = 130;

export const VolumeSlider = React.memo(function VolumeSlider({
  volume,
  onVolumeChange,
}: {
  volume: number;
  onVolumeChange: (v: number) => void;
}) {
  const trackWidth = VOLUME_SLIDER_WIDTH - 16;

  return (
    <TouchableWithoutFeedback
      onPress={e => {
        const ratio = e.nativeEvent.locationX / trackWidth;
        onVolumeChange(Math.max(0, Math.min(1, ratio)));
      }}
    >
      <View style={{
        width: VOLUME_SLIDER_WIDTH,
        height: 28,
        justifyContent: 'center',
        paddingHorizontal: 8,
      }}>
        {/* Track */}
        <View style={{ height: 4, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 4 }}>
          {/* Fill */}
          <View style={{
            height: '100%',
            width: `${volume * 100}%`,
            backgroundColor: '#7C3AED',
            borderRadius: 4,
          }} />
        </View>
        {/* Thumb */}
        <View style={{
          position: 'absolute',
          width: 12,
          height: 12,
          borderRadius: 6,
          backgroundColor: '#7C3AED',
          left: trackWidth * volume + 8 - 6,
          top: 8,
          elevation: 3,
        }} />
      </View>
    </TouchableWithoutFeedback>
  );
});

// ─── SeekBar ──────────────────────────────────────────────────────────────────
// Thanh tua video. Chỉ re-render khi current/duration/width thay đổi.
// Tap để seek đến vị trí bất kỳ.
export const SeekBar = React.memo(function SeekBar({
  current,
  duration,
  width,
  onSeek,
}: {
  current: number;
  duration: number;
  width: number;
  onSeek: (ratio: number) => void;
}) {
  const progress = duration > 0 ? Math.min(current / duration, 1) : 0;
  const trackWidth = width - 32;

  return (
    <TouchableWithoutFeedback
      onPress={e => {
        const ratio = e.nativeEvent.locationX / trackWidth;
        onSeek(Math.max(0, Math.min(1, ratio)));
      }}
    >
      <View style={{ height: 36, justifyContent: 'center', paddingHorizontal: 16 }}>
        {/* Track */}
        <View style={{ height: 3, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 4 }}>
          {/* Fill */}
          <View style={{
            height: '100%',
            width: `${progress * 100}%`,
            backgroundColor: '#7C3AED',
            borderRadius: 4,
          }} />
        </View>
        {/* Thumb */}
        <View style={{
          position: 'absolute',
          width: 14,
          height: 14,
          borderRadius: 7,
          backgroundColor: '#7C3AED',
          left: trackWidth * progress + 16 - 7,
          top: 11,
          elevation: 4,
        }} />
      </View>
    </TouchableWithoutFeedback>
  );
});

// ─── SeekIndicator ────────────────────────────────────────────────────────────
// Hiệu ứng double-tap ±10s: flash animation ở mép trái/phải màn hình.
// Dùng Reanimated để animation chạy trên UI thread.
export const SeekIndicator = React.memo(function SeekIndicator({
  side,
  visible,
}: {
  side: 'left' | 'right';
  visible: boolean;
}) {
  const opacity = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      opacity.value = withTiming(1, { duration: 80 }, finished => {
        if (finished) {
          opacity.value = withTiming(0, { duration: 200 });
        }
      });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const animStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View
      style={[{
        position: 'absolute',
        top: 0,
        bottom: 0,
        [side]: 0,
        width: '40%',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(124,58,237,0.15)',
      }, animStyle]}
      pointerEvents="none"
    >
      {side === 'left'
        ? <SkipBack size={32} color="#fff" fill="#fff" />
        : <SkipForward size={32} color="#fff" fill="#fff" />
      }
      <Text style={{ color: '#fff', fontSize: 12, marginTop: 4, fontWeight: '600' }}>
        {side === 'left' ? '-10s' : '+10s'}
      </Text>
    </Animated.View>
  );
});
