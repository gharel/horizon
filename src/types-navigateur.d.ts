// API des navigateurs Chromium absentes des définitions TypeScript standard.

interface IdleDetector extends EventTarget {
  readonly userState: "active" | "idle" | null;
  readonly screenState: "locked" | "unlocked" | null;
  start(options: { threshold: number; signal?: AbortSignal }): Promise<void>;
}
declare var IdleDetector: {
  prototype: IdleDetector;
  new (): IdleDetector;
  requestPermission(): Promise<"granted" | "denied">;
};

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  readonly userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

interface LaunchParams {
  readonly targetURL?: string;
}
interface LaunchQueue {
  setConsumer(consumer: (params: LaunchParams) => void): void;
}
interface Window {
  launchQueue?: LaunchQueue;
}

// Safari et iOS 16.4 ou plus récent : catégorie audio de la page (« playback » joue même en mode silencieux).
interface AudioSession {
  type: "auto" | "playback" | "transient" | "transient-solo" | "ambient" | "play-and-record";
}
interface Navigator {
  readonly audioSession?: AudioSession;
}
