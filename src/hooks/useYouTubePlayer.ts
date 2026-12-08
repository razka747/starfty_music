import { useCallback, useEffect, useRef, useState } from 'react';

declare global {
  interface Window {
    YT?: {
      Player: new (
        el: string | HTMLElement,
        opts: {
          height?: string | number;
          width?: string | number;
          videoId?: string;
          playerVars?: Record<string, string | number>;
          events?: {
            onReady?: (e: { target: YTPlayerInstance }) => void;
            onStateChange?: (e: { data: number; target: YTPlayerInstance }) => void;
            onError?: (e: { data: number; target: YTPlayerInstance }) => void;
          };
        }
      ) => YTPlayerInstance;
      PlayerState?: {
        ENDED: number;
        PLAYING: number;
        PAUSED: number;
        BUFFERING: number;
      };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

interface YTPlayerInstance {
  loadVideoById: (videoId: string) => void;
  cueVideoById: (videoId: string) => void;
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  setVolume: (volume: number) => void;
  mute: () => void;
  unMute: () => void;
  isMuted?: () => boolean;
  getVolume?: () => number;
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState: () => number;
  destroy: () => void;
}

interface UseYouTubePlayerOptions {
  containerId: string;
  videoId: string | null;
  localAudioUrl?: string | null;
  fallbackDuration: number;
  isPlaying: boolean;
  volume: number;
  isMuted: boolean;
  replayToken?: number;
  backgroundKeepAlive?: boolean;
  onEnded: () => void;
  onStateSync: (playing: boolean) => void;
  onPlaybackStarted?: () => void;
  onPlaybackError?: (videoId: string, errorCode: number) => void;
}

export function useYouTubePlayer({
  containerId,
  videoId,
  localAudioUrl = null,
  fallbackDuration,
  isPlaying,
  volume,
  isMuted,
  replayToken = 0,
  backgroundKeepAlive = true,
  onEnded,
  onStateSync,
  onPlaybackStarted,
  onPlaybackError,
}: UseYouTubePlayerOptions) {
  const playerRef = useRef<YTPlayerInstance | null>(null);
  const localAudioRef = useRef<HTMLAudioElement | null>(null);
  const readyRef = useRef(false);
  const loadedVideoRef = useRef<string | null>(null);
  const lastLoadRef = useRef<{ videoId: string; ts: number }>({ videoId: '', ts: 0 });
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(fallbackDuration || 210);
  const [ytAvailable, setYtAvailable] = useState(false);

  const onEndedRef = useRef(onEnded);
  onEndedRef.current = onEnded;
  const onStateSyncRef = useRef(onStateSync);
  onStateSyncRef.current = onStateSync;
  const onPlaybackStartedRef = useRef(onPlaybackStarted);
  onPlaybackStartedRef.current = onPlaybackStarted;
  const onPlaybackErrorRef = useRef(onPlaybackError);
  onPlaybackErrorRef.current = onPlaybackError;
  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;
  const backgroundKeepAliveRef = useRef(backgroundKeepAlive);
  backgroundKeepAliveRef.current = backgroundKeepAlive;
  const volumeRef = useRef(volume);
  volumeRef.current = volume;
  const isMutedRef = useRef(isMuted);
  isMutedRef.current = isMuted;
  const videoIdRef = useRef(videoId);
  videoIdRef.current = videoId;
  const localAudioUrlRef = useRef(localAudioUrl);
  localAudioUrlRef.current = localAudioUrl;

  const applyAudioSettings = useCallback(
    (target: YTPlayerInstance, overrideMuted?: boolean, overrideVolume?: number) => {
      try {
        const vol = overrideVolume ?? volumeRef.current;
        const muted = overrideMuted ?? isMutedRef.current;
        target.setVolume(vol);
        if (muted || vol <= 0) {
          target.mute();
        } else {
          target.unMute();
        }
      } catch {
        // ignore
      }
    },
    []
  );

  const applyLocalAudioSettings = useCallback(
    (audio: HTMLAudioElement, overrideMuted?: boolean, overrideVolume?: number) => {
      const vol = Math.min(1, Math.max(0, (overrideVolume ?? volumeRef.current) / 100));
      const muted = overrideMuted ?? isMutedRef.current;
      audio.volume = vol;
      audio.muted = muted || vol <= 0;
    },
    []
  );

  useEffect(() => {
    setDuration(fallbackDuration || 210);
    setCurrentTime(0);
  }, [videoId, localAudioUrl, fallbackDuration]);

  // Persistent native HTML5 <audio> element for offline/local audio blobs
  useEffect(() => {
    if (typeof Audio === 'undefined') return;
    const audio = new Audio();
    audio.preload = 'auto';
    audio.setAttribute('playsinline', '');
    localAudioRef.current = audio;

    const handleLoadedMetadata = () => {
      if (!localAudioUrlRef.current) return;
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
      }
    };
    const handleTimeUpdate = () => {
      if (!localAudioUrlRef.current) return;
      if (Number.isFinite(audio.currentTime)) {
        setCurrentTime(audio.currentTime);
      }
    };
    const handlePlay = () => {
      if (!localAudioUrlRef.current) return;
      onPlaybackStartedRef.current?.();
      onStateSyncRef.current(true);
    };
    const handlePause = () => {
      if (!localAudioUrlRef.current) return;
      if (audio.ended) return;
      if (
        backgroundKeepAliveRef.current &&
        isPlayingRef.current &&
        typeof document !== 'undefined' &&
        document.visibilityState === 'hidden'
      ) {
        void audio.play().catch(() => {});
        return;
      }
      onStateSyncRef.current(false);
    };
    const handleEnded = () => {
      if (!localAudioUrlRef.current) return;
      onEndedRef.current();
    };

    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('play', handlePlay);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('ended', handleEnded);

    return () => {
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('play', handlePlay);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('ended', handleEnded);
      try {
        audio.pause();
        audio.src = '';
      } catch {
        // ignore
      }
      localAudioRef.current = null;
    };
  }, []);

  // Load YouTube IFrame API script once
  useEffect(() => {
    let cancelled = false;

    const initPlayer = () => {
      if (cancelled || !window.YT?.Player) return;
      const targetEl = document.getElementById(containerId);
      if (!targetEl || playerRef.current) return;

      try {
        const initialId = !localAudioUrlRef.current && videoIdRef.current ? videoIdRef.current : undefined;
        playerRef.current = new window.YT.Player(containerId, {
          height: '100%',
          width: '100%',
          videoId: initialId,
          playerVars: {
            autoplay: 0,
            controls: 0,
            disablekb: 1,
            enablejsapi: 1,
            fs: 0,
            modestbranding: 1,
            playsinline: 1,
            rel: 0,
            origin: window.location.origin,
          },
          events: {
            onReady: (e) => {
              if (cancelled) return;
              readyRef.current = true;
              setYtAvailable(true);
              if (initialId) {
                loadedVideoRef.current = initialId;
              }
              applyAudioSettings(e.target);
              if (!localAudioUrlRef.current && videoIdRef.current && isPlayingRef.current) {
                if (loadedVideoRef.current !== videoIdRef.current) {
                  loadedVideoRef.current = videoIdRef.current;
                  lastLoadRef.current = { videoId: videoIdRef.current, ts: Date.now() };
                  e.target.loadVideoById(videoIdRef.current);
                } else {
                  e.target.playVideo();
                }
              }
            },
            onStateChange: (e) => {
              if (cancelled || localAudioUrlRef.current) return;
              // 0 = ENDED, 1 = PLAYING, 2 = PAUSED
              if (e.data === 0) {
                onEndedRef.current();
              } else if (e.data === 1) {
                const d = e.target.getDuration();
                if (d > 0) setDuration(d);
                applyAudioSettings(e.target);
                onPlaybackStartedRef.current?.();
                onStateSyncRef.current(true);
              } else if (e.data === 2) {
                try {
                  const cur = e.target.getCurrentTime();
                  const dur = e.target.getDuration();
                  if (dur > 0 && dur - cur < 1.2) {
                    return;
                  }
                } catch {
                  // ignore
                }
                if (
                  backgroundKeepAliveRef.current &&
                  isPlayingRef.current &&
                  typeof document !== 'undefined' &&
                  document.visibilityState === 'hidden'
                ) {
                  const attemptResume = () => {
                    if (!isPlayingRef.current || !backgroundKeepAliveRef.current || localAudioUrlRef.current) return;
                    try {
                      applyAudioSettings(e.target);
                      e.target.playVideo();
                    } catch {
                      // ignore
                    }
                  };
                  attemptResume();
                  setTimeout(attemptResume, 150);
                  setTimeout(attemptResume, 450);
                  setTimeout(attemptResume, 900);
                  return;
                }
                onStateSyncRef.current(false);
              }
            },
            onError: (e) => {
              if (cancelled || localAudioUrlRef.current) return;
              onPlaybackErrorRef.current?.(videoIdRef.current || '', e?.data ?? 0);
            },
          },
        });
      } catch {
        setYtAvailable(false);
      }
    };

    if (window.YT?.Player) {
      initPlayer();
    } else {
      const prevCallback = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        prevCallback?.();
        initPlayer();
      };

      if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
        const script = document.createElement('script');
        script.src = 'https://www.youtube.com/iframe_api';
        script.async = true;
        script.onerror = () => setYtAvailable(false);
        document.head.appendChild(script);
      }
    }

    return () => {
      cancelled = true;
      try {
        playerRef.current?.destroy();
      } catch {
        // ignore cleanup error
      }
      playerRef.current = null;
      readyRef.current = false;
      loadedVideoRef.current = null;
    };
  }, [containerId, applyAudioSettings]);

  // Unified sync for local offline audio OR YouTube videoId & play/pause
  useEffect(() => {
    const localAudio = localAudioRef.current;

    if (localAudioUrl) {
      // Pause YouTube player when playing local/offline audio blob
      if (readyRef.current && playerRef.current) {
        try {
          if (playerRef.current.getPlayerState() === 1) {
            playerRef.current.pauseVideo();
          }
        } catch {
          // ignore
        }
      }
      if (!localAudio) return;
      applyLocalAudioSettings(localAudio);
      if (localAudio.src !== localAudioUrl) {
        localAudio.src = localAudioUrl;
        localAudio.load();
      }
      if (isPlaying) {
        void localAudio.play().catch(() => {});
      } else if (!localAudio.paused) {
        localAudio.pause();
      }
      return;
    }

    // Clear local audio when switching back to YouTube stream
    if (localAudio && localAudio.src) {
      try {
        localAudio.pause();
        localAudio.removeAttribute('src');
        localAudio.load();
      } catch {
        // ignore
      }
    }

    if (!readyRef.current || !playerRef.current || !videoId) return;
    try {
      applyAudioSettings(playerRef.current);
      if (loadedVideoRef.current !== videoId) {
        loadedVideoRef.current = videoId;
        if (isPlaying) {
          lastLoadRef.current = { videoId, ts: Date.now() };
          playerRef.current.loadVideoById(videoId);
        } else {
          playerRef.current.cueVideoById(videoId);
        }
        return;
      }

      const state = playerRef.current.getPlayerState();
      const recentlyLoaded =
        lastLoadRef.current.videoId === videoId && Date.now() - lastLoadRef.current.ts < 600;
      if (isPlaying && state !== 1 && state !== 3) {
        if (state === -1 && recentlyLoaded) {
          return;
        }
        if (state === 0) {
          playerRef.current.seekTo(0, true);
        }
        playerRef.current.playVideo();
      } else if (!isPlaying && state === 1) {
        playerRef.current.pauseVideo();
      }
    } catch {
      // ignore if iframe not ready
    }
  }, [videoId, localAudioUrl, isPlaying, applyAudioSettings, applyLocalAudioSettings]);

  // Handle Repeat-One / Replay
  useEffect(() => {
    if (replayToken <= 0 || !videoId) return;
    setCurrentTime(0);
    if (localAudioUrl && localAudioRef.current) {
      applyLocalAudioSettings(localAudioRef.current);
      localAudioRef.current.currentTime = 0;
      void localAudioRef.current.play().catch(() => {});
      return;
    }
    if (!readyRef.current || !playerRef.current) return;
    try {
      applyAudioSettings(playerRef.current);
      const state = playerRef.current.getPlayerState();
      if (loadedVideoRef.current !== videoId || state === -1 || state === 5) {
        loadedVideoRef.current = videoId;
        playerRef.current.loadVideoById(videoId);
      } else {
        playerRef.current.seekTo(0, true);
        playerRef.current.playVideo();
      }
    } catch {
      // ignore
    }
  }, [replayToken, videoId, localAudioUrl, applyAudioSettings, applyLocalAudioSettings]);

  // Sync volume & mute
  useEffect(() => {
    if (localAudioRef.current && localAudioUrl) {
      applyLocalAudioSettings(localAudioRef.current, isMuted, volume);
    }
    if (readyRef.current && playerRef.current) {
      applyAudioSettings(playerRef.current, isMuted, volume);
    }
  }, [volume, isMuted, localAudioUrl, applyAudioSettings, applyLocalAudioSettings]);

  const kickPlayback = useCallback(
    (targetVideoId?: string) => {
      if (localAudioUrlRef.current && localAudioRef.current) {
        applyLocalAudioSettings(localAudioRef.current);
        void localAudioRef.current.play().catch(() => {});
        return;
      }
      if (!readyRef.current || !playerRef.current) return;
      try {
        applyAudioSettings(playerRef.current);
        const vid = targetVideoId || videoIdRef.current;
        if (!vid) return;
        if (loadedVideoRef.current !== vid) {
          loadedVideoRef.current = vid;
          lastLoadRef.current = { videoId: vid, ts: Date.now() };
          playerRef.current.loadVideoById(vid);
          return;
        }
        const state = playerRef.current.getPlayerState();
        if (state !== 1 && state !== 3) {
          if (state === 0) playerRef.current.seekTo(0, true);
          playerRef.current.playVideo();
        }
      } catch {
        // ignore
      }
    },
    [applyAudioSettings, applyLocalAudioSettings]
  );

  // Poll progress every 250ms
  useEffect(() => {
    if (!videoId) return;
    const interval = setInterval(() => {
      if (localAudioUrlRef.current && localAudioRef.current) {
        const audio = localAudioRef.current;
        if (Number.isFinite(audio.currentTime)) setCurrentTime(audio.currentTime);
        if (Number.isFinite(audio.duration) && audio.duration > 0) setDuration(audio.duration);
        return;
      }

      if (readyRef.current && playerRef.current && ytAvailable) {
        try {
          const state = playerRef.current.getPlayerState();
          if (state === 1) {
            if (!isMutedRef.current && volumeRef.current > 0 && playerRef.current.isMuted?.()) {
              applyAudioSettings(playerRef.current);
            }
            const ct = playerRef.current.getCurrentTime();
            const d = playerRef.current.getDuration();
            if (Number.isFinite(ct) && ct >= 0) setCurrentTime(ct);
            if (Number.isFinite(d) && d > 0) setDuration(d);
          }
          return;
        } catch {
          return;
        }
      }

      if (isPlayingRef.current) {
        setCurrentTime((prev) => {
          const next = prev + 0.25;
          if (next >= (fallbackDuration || 210)) {
            onEndedRef.current();
            return 0;
          }
          return next;
        });
      }
    }, 250);

    return () => clearInterval(interval);
  }, [videoId, ytAvailable, fallbackDuration, applyAudioSettings]);

  // Resume playback across mobile screen lock, minimize, or window blur transitions
  useEffect(() => {
    if (!backgroundKeepAlive) return;
    const ensureBackgroundPlayback = () => {
      if (!isPlayingRef.current) return;
      if (localAudioUrlRef.current && localAudioRef.current) {
        if (localAudioRef.current.paused) {
          applyLocalAudioSettings(localAudioRef.current);
          void localAudioRef.current.play().catch(() => {});
        }
        return;
      }
      if (!readyRef.current || !playerRef.current) return;
      try {
        const state = playerRef.current.getPlayerState();
        if (state !== 1 && state !== 3) {
          applyAudioSettings(playerRef.current);
          playerRef.current.playVideo();
        }
      } catch {
        // ignore
      }
    };

    const handleVisibility = () => {
      ensureBackgroundPlayback();
      setTimeout(ensureBackgroundPlayback, 250);
      setTimeout(ensureBackgroundPlayback, 700);
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('blur', handleVisibility);
    window.addEventListener('pagehide', handleVisibility);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('blur', handleVisibility);
      window.removeEventListener('pagehide', handleVisibility);
    };
  }, [backgroundKeepAlive, applyAudioSettings, applyLocalAudioSettings]);

  const seekTo = useCallback((seconds: number) => {
    setCurrentTime(seconds);
    if (localAudioUrlRef.current && localAudioRef.current) {
      try {
        localAudioRef.current.currentTime = seconds;
      } catch {
        // ignore
      }
      return;
    }
    if (readyRef.current && playerRef.current) {
      try {
        playerRef.current.seekTo(seconds, true);
      } catch {
        // ignore
      }
    }
  }, []);

  return {
    currentTime,
    duration,
    seekTo,
    kickPlayback,
    ytAvailable,
  };
}
