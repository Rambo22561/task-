export type ReminderSoundId = 'chime' | 'classic_ring' | 'gentle_bell' | 'pulse_alert';

export const REMINDER_SOUNDS: Array<{ id: ReminderSoundId; label: string; description: string }> = [
  { id: 'chime', label: 'Warm Chime', description: 'Short ascending three-tone chime' },
  { id: 'classic_ring', label: 'Classic Ring', description: 'Ringtone-style alert pattern' },
  { id: 'gentle_bell', label: 'Gentle Bell', description: 'Soft single bell notification' },
  { id: 'pulse_alert', label: 'Urgent Pulse', description: 'Crisp double pulse for urgent tasks' },
];

export interface ReminderSettings {
  sound: ReminderSoundId;
  vibrationEnabled: boolean;
  repeatIfIgnored: boolean;
  repeatIntervalSeconds: number;
}

export const DEFAULT_REMINDER_SETTINGS: ReminderSettings = {
  sound: 'chime',
  vibrationEnabled: true,
  repeatIfIgnored: true,
  repeatIntervalSeconds: 60,
};

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  ctx: AudioContext,
  frequency: number,
  startOffset: number,
  duration: number,
  volume = 0.16,
  type: OscillatorType = 'sine',
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, ctx.currentTime + startOffset);
  gain.gain.setValueAtTime(0.0001, ctx.currentTime + startOffset);
  gain.gain.exponentialRampToValueAtTime(volume, ctx.currentTime + startOffset + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + startOffset + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ctx.currentTime + startOffset);
  osc.stop(ctx.currentTime + startOffset + duration + 0.02);
}

export function playReminderSound(sound: ReminderSoundId): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    if (sound === 'chime') {
      playTone(ctx, 523.25, 0, 0.25, 0.14, 'sine');
      playTone(ctx, 659.25, 0.16, 0.28, 0.14, 'sine');
      playTone(ctx, 783.99, 0.34, 0.4, 0.15, 'sine');
    } else if (sound === 'classic_ring') {
      playTone(ctx, 880, 0, 0.14, 0.15, 'triangle');
      playTone(ctx, 660, 0.16, 0.14, 0.15, 'triangle');
      playTone(ctx, 880, 0.34, 0.14, 0.15, 'triangle');
      playTone(ctx, 660, 0.5, 0.18, 0.15, 'triangle');
    } else if (sound === 'gentle_bell') {
      playTone(ctx, 587.33, 0, 0.65, 0.16, 'sine');
      playTone(ctx, 1174.66, 0, 0.4, 0.05, 'sine');
    } else {
      playTone(ctx, 920, 0, 0.12, 0.16, 'square');
      playTone(ctx, 920, 0.18, 0.12, 0.16, 'square');
      playTone(ctx, 920, 0.42, 0.14, 0.16, 'square');
    }
  } catch {
    // Ignore autoplay restrictions gracefully
  }
}

export function triggerVibration(enabled: boolean): void {
  if (!enabled || typeof navigator === 'undefined' || !('vibrate' in navigator)) return;
  try {
    navigator.vibrate([180, 90, 180]);
  } catch {
    // Ignore unsupported vibration
  }
}

export function getNotificationPermission(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return Notification.requestPermission();
}

export function showBrowserNotification(title: string, body: string, tag?: string): void {
  if (getNotificationPermission() !== 'granted') return;
  try {
    new Notification(title, {
      body,
      tag,
      icon: '/icon.svg',
    });
  } catch {
    // Fallback handled by in-app alert banner
  }
}
