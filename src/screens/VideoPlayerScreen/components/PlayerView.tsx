/**
 * PlayerView — Main video player component
 *
 * Kiến trúc:
 *   PlayerView.tsx        ← file này: logic, state, handlers
 *   PlayerViewControls.tsx ← sub-components UI (SeekBar, VolumeSlider, ...)
 *   playerViewUtils.ts    ← formatTime, playerStyles
 *
 * Performance notes:
 *   - currentTimeRef / durationRef: track thời gian không trigger re-render
 *   - pausedRef / endedRef: để scheduleHide stable (không phụ thuộc state)
 *   - Reanimated withTiming: controls fade chạy trên UI thread
 *   - progressUpdateInterval={500}: giảm 50% số lần gọi onProgress
 */
import React, {
  useRef,
  useState,
  useCallback,
  useEffect,
} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  ActivityIndicator,
  useWindowDimensions,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  runOnJS,
} from 'react-native-reanimated';
import Video, { VideoRef, OnProgressData, OnLoadData } from 'react-native-video';
import Orientation from 'react-native-orientation-locker';
import {
  ArrowLeft,
  Play,
  Pause,
  RotateCcw,
  RotateCw,
  Maximize2,
  Minimize2,
} from 'lucide-react-native';

// ─── Local imports ─────────────────────────────────────────────────────────────
import {
  VolumeIcon,
  VolumeSlider,
  SeekBar,
  SeekIndicator,
} from './PlayerViewControls';
import { formatTime, playerStyles } from './playerViewUtils';

// ─── Props ────────────────────────────────────────────────────────────────────
export interface PlayerViewProps {
  uri: string;
  title: string;
  playerWidth: number;
  isFullscreen?: boolean;
  startTime?: number;                    // resume từ vị trí đã xem
  onBack?: () => void;
  onVideoEnd?: () => void;
  onToggleFullscreen?: () => void;
  onTimeUpdate?: (currentTime: number) => void; // thông báo progress cho parent
}

// Re-export để VideoListItem vẫn dùng được
export { formatTime };

// ─── PlayerView ───────────────────────────────────────────────────────────────
export default function PlayerView({
  uri,
  title,
  playerWidth,
  isFullscreen = false,
  startTime = 0,
  onBack,
  onVideoEnd,
  onToggleFullscreen,
  onTimeUpdate,
}: PlayerViewProps) {

  // ── Refs ────────────────────────────────────────────────────────────────────
  const videoRef        = useRef<VideoRef>(null);
  const hideTimer       = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const volumeHideTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const lastTapLeft     = useRef(0);
  const lastTapRight    = useRef(0);
  const lastUIUpdate    = useRef(0);

  // Refs cho high-frequency values (không trigger re-render)
  const currentTimeRef = useRef(0);
  const durationRef    = useRef(0);
  const pausedRef      = useRef(false);
  const endedRef       = useRef(false);

  // ── Kích thước (reactive khi xoay màn hình) ─────────────────────────────────
  const { width: screenW, height: screenH } = useWindowDimensions();
  const containerWidth  = isFullscreen ? screenW : playerWidth;
  const containerHeight = isFullscreen ? screenH : Math.round(playerWidth * (9 / 16));

  // ── State ────────────────────────────────────────────────────────────────────
  const [seekPosition, setSeekPosition]       = useState(0);
  const [totalDuration, setTotalDuration]     = useState(0);
  const [paused, setPausedState]              = useState(false);
  const [volume, setVolume]                   = useState(1.0);
  const [muted, setMuted]                     = useState(false);
  const [showVolumeSlider, setShowVolumeSlider] = useState(false);
  const [buffering, setBuffering]             = useState(true);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [ended, setEndedState]                = useState(false);
  const [seekLeft, setSeekLeft]               = useState(false);
  const [seekRight, setSeekRight]             = useState(false);
  const [isLandscape, setIsLandscape]         = useState(false);

  // Wrappers đồng bộ state → ref
  const setPaused = useCallback((v: boolean | ((p: boolean) => boolean)) => {
    setPausedState(p => {
      const next = typeof v === 'function' ? v(p) : v;
      pausedRef.current = next;
      return next;
    });
  }, []);

  const setEnded = useCallback((v: boolean) => {
    endedRef.current = v;
    setEndedState(v);
  }, []);

  // ── Reanimated — controls opacity (UI thread) ────────────────────────────────
  const controlsOpacity  = useSharedValue(1);
  const controlsAnimStyle = useAnimatedStyle(() => ({
    opacity: controlsOpacity.value,
  }));

  // ── Effects ──────────────────────────────────────────────────────────────────

  // Reset khi đổi video
  useEffect(() => {
    setPaused(false);
    setEnded(false);
    setBuffering(true);
    currentTimeRef.current = 0;
    durationRef.current    = 0;
    setSeekPosition(0);
    setTotalDuration(0);
    controlsOpacity.value = withTiming(1, { duration: 200 });
    setControlsVisible(true);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uri]);

  // Cleanup khi unmount
  useEffect(() => {
    return () => {
      clearTimeout(hideTimer.current);
      clearTimeout(volumeHideTimer.current);
      Orientation.unlockAllOrientations();
    };
  }, []);

  // ── Controls visibility ───────────────────────────────────────────────────────

  const hideControls = useCallback(() => {
    controlsOpacity.value = withTiming(0, { duration: 300 }, finished => {
      if (finished) runOnJS(setControlsVisible)(false);
    });
  }, [controlsOpacity]);

  const showControls = useCallback(() => {
    setControlsVisible(true);
    controlsOpacity.value = withTiming(1, { duration: 200 });
  }, [controlsOpacity]);

  // Stable callback — không phụ thuộc paused/ended state (dùng refs)
  const scheduleHide = useCallback(() => {
    clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => {
      if (!pausedRef.current && !endedRef.current) hideControls();
    }, 3000);
  }, [hideControls]);

  const toggleControls = useCallback(() => {
    if (controlsVisible) {
      clearTimeout(hideTimer.current);
      hideControls();
    } else {
      showControls();
      scheduleHide();
    }
  }, [controlsVisible, hideControls, showControls, scheduleHide]);

  // ── Volume ────────────────────────────────────────────────────────────────────

  const scheduleVolumeHide = useCallback(() => {
    clearTimeout(volumeHideTimer.current);
    volumeHideTimer.current = setTimeout(() => setShowVolumeSlider(false), 2000);
  }, []);

  const handleVolumePress = useCallback(() => {
    setShowVolumeSlider(prev => {
      if (prev) { clearTimeout(volumeHideTimer.current); return false; }
      scheduleVolumeHide();
      return true;
    });
    scheduleHide();
  }, [scheduleVolumeHide, scheduleHide]);

  const handleVolumeChange = useCallback((v: number) => {
    setVolume(v);
    if (v > 0) setMuted(false); // auto-unmute khi kéo lên
    scheduleVolumeHide();
    scheduleHide();
  }, [scheduleVolumeHide, scheduleHide]);

  const handleMuteToggle = useCallback(() => {
    setMuted(m => !m);
    scheduleHide();
  }, [scheduleHide]);

  // ── Playback ──────────────────────────────────────────────────────────────────

  // throttled: cập nhật UI mỗi 500ms thay vì mỗi onProgress event
  const handleProgress = useCallback((data: OnProgressData) => {
    currentTimeRef.current = data.currentTime;
    const now = Date.now();
    if (now - lastUIUpdate.current > 500) {
      lastUIUpdate.current = now;
      setSeekPosition(data.currentTime);
      onTimeUpdate?.(data.currentTime); // thông báo cho parent
    }
  }, [onTimeUpdate]);

  const handleLoad = useCallback((data: OnLoadData) => {
    durationRef.current = data.duration;
    setTotalDuration(data.duration);
    setBuffering(false);
    // Seek đến vị trí đã xem lần trước nếu có
    if (startTime > 0) {
      videoRef.current?.seek(startTime);
      currentTimeRef.current = startTime;
      setSeekPosition(startTime);
    }
    scheduleHide();
  }, [startTime, scheduleHide]);

  const handleEnd = useCallback(() => {
    setEnded(true);
    showControls();
    clearTimeout(hideTimer.current);
    onVideoEnd?.();
  }, [setEnded, showControls, onVideoEnd]);

  const togglePlay = useCallback(() => {
    if (endedRef.current) {
      videoRef.current?.seek(0);
      setEnded(false);
      setPaused(false);
    } else {
      setPaused(p => !p);
    }
    scheduleHide();
  }, [setEnded, setPaused, scheduleHide]);

  const handleSeek = useCallback((ratio: number) => {
    const seekTo = ratio * durationRef.current;
    videoRef.current?.seek(seekTo);
    currentTimeRef.current = seekTo;
    setSeekPosition(seekTo);
    setEnded(false);
    scheduleHide();
  }, [setEnded, scheduleHide]);

  // ── Double-tap ±10s ───────────────────────────────────────────────────────────

  const handleTapLeft = useCallback(() => {
    const now = Date.now();
    if (now - lastTapLeft.current < 300) {
      const seekTo = Math.max(0, currentTimeRef.current - 10);
      videoRef.current?.seek(seekTo);
      currentTimeRef.current = seekTo;
      setSeekPosition(seekTo);
      setSeekLeft(p => !p);
      scheduleHide();
    } else {
      toggleControls();
    }
    lastTapLeft.current = now;
  }, [toggleControls, scheduleHide]);

  const handleTapRight = useCallback(() => {
    const now = Date.now();
    if (now - lastTapRight.current < 300) {
      const seekTo = Math.min(durationRef.current, currentTimeRef.current + 10);
      videoRef.current?.seek(seekTo);
      currentTimeRef.current = seekTo;
      setSeekPosition(seekTo);
      setSeekRight(p => !p);
      scheduleHide();
    } else {
      toggleControls();
    }
    lastTapRight.current = now;
  }, [toggleControls, scheduleHide]);

  // ── Orientation & Fullscreen ──────────────────────────────────────────────────

  const toggleFullscreen = useCallback(() => {
    onToggleFullscreen?.();
    scheduleHide();
  }, [onToggleFullscreen, scheduleHide]);

  const toggleOrientation = useCallback(() => {
    if (isLandscape) {
      Orientation.lockToPortrait();
      setIsLandscape(false);
    } else {
      Orientation.lockToLandscape();
      setIsLandscape(true);
    }
    scheduleHide();
  }, [isLandscape, scheduleHide]);

  // ── Render ────────────────────────────────────────────────────────────────────
  return (
    <View style={{ width: containerWidth, height: containerHeight, backgroundColor: '#000' }}>

      {/* ── Video core ──────────────────────────────────────────────────────── */}
      <Video
        ref={videoRef}
        source={{ uri }}
        style={{ width: containerWidth, height: containerHeight }}
        resizeMode="contain"
        paused={paused}
        muted={muted}
        volume={volume}
        onProgress={handleProgress}
        onLoad={handleLoad}
        onEnd={handleEnd}
        onBuffer={({ isBuffering }) => setBuffering(isBuffering)}
        progressUpdateInterval={500}
      />

      {/* ── Buffering spinner ────────────────────────────────────────────────── */}
      {buffering && (
        <View style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator size="large" color="#7C3AED" />
        </View>
      )}

      {/* ── Double-tap zones (left / right) ─────────────────────────────────── */}
      <View style={{ position: 'absolute', inset: 0, flexDirection: 'row' }}>
        <TouchableWithoutFeedback onPress={handleTapLeft}>
          <View style={{ flex: 1 }} />
        </TouchableWithoutFeedback>
        <TouchableWithoutFeedback onPress={handleTapRight}>
          <View style={{ flex: 1 }} />
        </TouchableWithoutFeedback>
      </View>

      {/* ── Seek indicators ─────────────────────────────────────────────────── */}
      <SeekIndicator side="left"  visible={seekLeft}  />
      <SeekIndicator side="right" visible={seekRight} />

      {/* ── Controls overlay (Reanimated — fade trên UI thread) ─────────────── */}
      <Animated.View
        style={[{ position: 'absolute', inset: 0 }, controlsAnimStyle]}
        pointerEvents={controlsVisible ? 'box-none' : 'none'}
      >
        {/* Gradient top / bottom */}
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 80,
          backgroundColor: 'rgba(0,0,0,0.55)' }} />
        <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 90,
          backgroundColor: 'rgba(0,0,0,0.65)' }} />

        {/* ── Top bar ─────────────────────────────────────────────────────── */}
        <View style={{ flexDirection: 'row', alignItems: 'center', padding: 12 }}>
          <TouchableOpacity onPress={onBack} style={playerStyles.iconBtn}>
            <ArrowLeft size={18} color="#fff" />
          </TouchableOpacity>

          <Text
            style={{ color: '#fff', fontSize: 14, fontWeight: '600', flex: 1 }}
            numberOfLines={1}
          >
            {title}
          </Text>

          {/* Volume: slider + button */}
          <View style={{ flexDirection: 'row', alignItems: 'center', marginRight: 6 }}>
            {showVolumeSlider && (
              <VolumeSlider volume={volume} onVolumeChange={handleVolumeChange} />
            )}
            <TouchableOpacity
              onPress={handleVolumePress}
              onLongPress={handleMuteToggle}
              style={playerStyles.iconBtn}
            >
              <VolumeIcon volume={volume} muted={muted} />
            </TouchableOpacity>
          </View>

          {/* Rotate */}
          <TouchableOpacity
            onPress={toggleOrientation}
            style={[playerStyles.iconBtn, {
              marginRight: 6,
              backgroundColor: isLandscape
                ? 'rgba(124,58,237,0.4)'
                : 'rgba(255,255,255,0.12)',
            }]}
          >
            <RotateCw size={18} color="#fff" />
          </TouchableOpacity>

          {/* Fullscreen */}
          <TouchableOpacity onPress={toggleFullscreen} style={playerStyles.iconBtn}>
            {isFullscreen
              ? <Minimize2 size={18} color="#fff" />
              : <Maximize2 size={18} color="#fff" />
            }
          </TouchableOpacity>
        </View>

        {/* ── Center: play / pause / replay ───────────────────────────────── */}
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <TouchableOpacity onPress={togglePlay} style={playerStyles.playBtn}>
            {ended
              ? <RotateCcw size={26} color="#fff" />
              : paused
                ? <Play   size={26} color="#fff" fill="#fff" />
                : <Pause  size={26} color="#fff" fill="#fff" />
            }
          </TouchableOpacity>
        </View>

        {/* ── Bottom: time + seekbar ───────────────────────────────────────── */}
        <View>
          <View style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            paddingHorizontal: 20,
            marginBottom: 2,
          }}>
            <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 12 }}>
              {formatTime(seekPosition)}
            </Text>
            <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 12 }}>
              {formatTime(totalDuration)}
            </Text>
          </View>
          <SeekBar
            current={seekPosition}
            duration={totalDuration}
            width={containerWidth}
            onSeek={handleSeek}
          />
        </View>
      </Animated.View>

    </View>
  );
}
