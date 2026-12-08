export interface MediaSelection {
  readonly identifier: string;
  readonly title: string;
}

interface MediaActions {
  play(): void;
  pause(): void;
  stop(): void;
  seekTo(seconds: number): void;
  seekBy(seconds: number): void;
}

// Audio Session is separate from Media Session and is not in TypeScript's DOM declarations.
interface AudioSessionNavigator extends Navigator {
  readonly audioSession?: { type: string };
}

export class SystemMedia {
  private readonly session = navigator.mediaSession;
  private readonly audioSession = (navigator as AudioSessionNavigator).audioSession;
  private readonly handlers: [MediaSessionAction, MediaSessionActionHandler][];
  private player?: HTMLAudioElement;
  private playerUrl?: string;
  private previousAudioType?: string;
  private transportPlaying = false;

  constructor(private readonly actions: MediaActions) {
    this.handlers = [
      ['play', () => actions.play()],
      ['pause', () => actions.pause()],
      ['stop', () => actions.stop()],
      ['seekto', ({ seekTime }) => { if (seekTime !== undefined) actions.seekTo(seekTime); }],
      ['seekbackward', ({ seekOffset }) => actions.seekBy(-(seekOffset ?? 10))],
      ['seekforward', ({ seekOffset }) => actions.seekBy(seekOffset ?? 10)],
    ];
  }

  start(selection: MediaSelection): void {
    if (this.session) {
      this.session.metadata = new MediaMetadata({
        title: `Psalter ${selection.identifier}`,
        artist: selection.title,
        album: 'NRC Psalter',
        artwork: [192, 512].map(size => ({
          src: new URL(`icons/psalter-plum-${size}.png`, document.baseURI).href,
          sizes: `${size}x${size}`,
          type: 'image/png',
        })),
      });
      for (const [action, handler] of this.handlers) this.setHandler(action, handler);
    }
    this.resume();
  }

  resume(): void {
    if (this.audioSession) {
      this.previousAudioType ??= this.audioSession.type;
      this.setAudioType('playback');
    }
    if (!this.session) return;

    const player = this.player ??= this.createPlayer();
    if (!player.hasAttribute('src')) player.src = this.playerUrl!;
    this.transportPlaying = true;
    // A failure to activate OS controls must still allow normal Web Audio playback.
    void player.play().catch(() => {});
  }

  position(duration: number, position: number, playing: boolean): void {
    if (!this.session || !Number.isFinite(duration) || duration <= 0) return;
    this.session.playbackState = playing ? 'playing' : 'paused';
    this.session.setPositionState?.({ duration, position: Math.min(duration, Math.max(0, position)) });
  }

  pause(): void {
    this.transportPlaying = false;
    this.player?.pause();
    if (this.session) this.session.playbackState = 'paused';
    this.releaseAudioSession();
  }

  stop(): void {
    this.transportPlaying = false;
    if (this.player?.hasAttribute('src')) {
      this.player.pause();
      this.player.removeAttribute('src');
      this.player.load();
    }
    if (this.session) {
      this.session.playbackState = 'none';
      this.session.metadata = null;
      this.session.setPositionState?.();
      for (const [action] of this.handlers) this.setHandler(action, null);
    }
  }

  releaseAudioSession(): void {
    if (this.previousAudioType !== undefined) {
      this.setAudioType(this.previousAudioType);
      this.previousAudioType = undefined;
    }
  }

  private setAudioType(type: string): void {
    try {
      this.audioSession!.type = type;
    } catch {
      // An unavailable audio category must not prevent ordinary playback.
    }
  }

  private setHandler(action: MediaSessionAction, handler: MediaSessionActionHandler | null): void {
    try {
      this.session.setActionHandler(action, handler);
    } catch {
      // Some browsers implement only a subset of media actions.
    }
  }

  private createPlayer(): HTMLAudioElement {
    // Android Chrome treats bare Web Audio as ambient and live MediaStreams as one-shot.
    // A local, silent media element gives the active Web Audio graph a system transport.
    const player = new Audio();
    player.hidden = true;
    player.loop = true;
    player.disableRemotePlayback = true;
    player.addEventListener('pause', () => {
      if (this.transportPlaying && player.paused) this.actions.pause();
    });
    this.playerUrl = URL.createObjectURL(silentTransport());
    document.body.append(player);
    return player;
  }
}

function silentTransport(): Blob {
  const sampleRate = 8000;
  const samples = new Uint8Array(sampleRate * 120).fill(128);
  const header = new DataView(new ArrayBuffer(44));
  header.setUint32(0, 0x52494646); // RIFF
  header.setUint32(4, 36 + samples.length, true);
  header.setUint32(8, 0x57415645); // WAVE
  header.setUint32(12, 0x666d7420); // fmt
  header.setUint32(16, 16, true);
  header.setUint16(20, 1, true); // PCM
  header.setUint16(22, 1, true); // Mono
  header.setUint32(24, sampleRate, true);
  header.setUint32(28, sampleRate, true);
  header.setUint16(32, 1, true);
  header.setUint16(34, 8, true);
  header.setUint32(36, 0x64617461); // data
  header.setUint32(40, samples.length, true);
  return new Blob([header.buffer, samples], { type: 'audio/wav' });
}
