/**
 * playerViewUtils.ts
 * Tiện ích và styles dùng chung cho PlayerView
 */

// ─── Format time helper ───────────────────────────────────────────────────────
export function formatTime(seconds: number): string {
  if (!seconds || isNaN(seconds)) return '0:00';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h > 0) {
    return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  }
  return `${m}:${s.toString().padStart(2, '0')}`;
}

// ─── Static styles (tạo 1 lần, không tạo lại mỗi render) ────────────────────
export const playerStyles = {
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  playBtn: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(124,58,237,0.85)',
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
};
