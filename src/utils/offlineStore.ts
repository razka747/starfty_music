import type { LyricsResult, OfflineTrackEntry, Track } from '../types/music';
import { formatSecondsToDuration, getImageSrc } from './playerState.ts';

const DB_NAME = 'starfty-offline-v1';
const DB_VERSION = 1;
const STORE_TRACKS = 'offline_tracks';
const STORE_AUDIO = 'offline_audio';
const ART_CACHE_NAME = 'starfty-offline-art-v1';
const FALLBACK_STORAGE_KEY = 'starfty_offline_tracks_v1';

interface StoredAudioRecord {
  videoId: string;
  blob: Blob;
  mimeType: string;
  fileName: string;
  sizeBytes: number;
  updatedAt: number;
}

export function formatStorageBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function buildLocalAudioTrackFromMeta(params: {
  id: string;
  fileName: string;
  durationSeconds?: number;
  sizeBytes: number;
}): Track {
  const cleanBase = params.fileName
    .replace(/\.[^.]+$/, '')
    .replace(/[_]+/g, ' ')
    .trim();
  const dashIdx = cleanBase.indexOf(' - ');
  const artist =
    dashIdx > 0 ? cleanBase.slice(0, dashIdx).trim() : 'Audio Lokal Offline';
  const title =
    dashIdx > 0
      ? cleanBase.slice(dashIdx + 3).trim() || cleanBase
      : cleanBase || 'Lagu Offline';
  const durationSec =
    params.durationSeconds && Number.isFinite(params.durationSeconds) && params.durationSeconds > 0
      ? Math.round(params.durationSeconds)
      : 180;

  return {
    videoId: params.id,
    title,
    artist,
    album: 'Playlist Offline',
    duration: formatSecondsToDuration(durationSec),
    durationSeconds: durationSec,
    thumbnail: '',
    hasOfflineAudio: true,
    offlineAudioSizeBytes: params.sizeBytes,
    offlineFileName: params.fileName,
  };
}

function readFallbackTracks(): OfflineTrackEntry[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(FALLBACK_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as OfflineTrackEntry[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeFallbackTracks(entries: OfflineTrackEntry[]): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(FALLBACK_STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // ignore storage quota errors
  }
}

function openOfflineDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_TRACKS)) {
          db.createObjectStore(STORE_TRACKS, { keyPath: 'videoId' });
        }
        if (!db.objectStoreNames.contains(STORE_AUDIO)) {
          db.createObjectStore(STORE_AUDIO, { keyPath: 'videoId' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function cacheTrackArtwork(track: Track): Promise<void> {
  if (typeof caches === 'undefined' || !track.thumbnail) return;
  const imgUrl = getImageSrc(track.thumbnail);
  if (!imgUrl) return;
  try {
    const cache = await caches.open(ART_CACHE_NAME);
    const existing = await cache.match(imgUrl);
    if (!existing) {
      await cache.add(imgUrl);
    }
  } catch {
    // ignore offline artwork caching errors
  }
}

export async function listOfflineEntries(): Promise<OfflineTrackEntry[]> {
  const db = await openOfflineDb();
  if (!db) {
    return readFallbackTracks().sort((a, b) => b.addedAt - a.addedAt);
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_TRACKS, 'readonly');
      const req = tx.objectStore(STORE_TRACKS).getAll();
      req.onsuccess = () => {
        const rows = (req.result as OfflineTrackEntry[]) || [];
        rows.sort((a, b) => b.addedAt - a.addedAt);
        writeFallbackTracks(rows);
        resolve(rows);
      };
      req.onerror = () => resolve(readFallbackTracks());
    } catch {
      resolve(readFallbackTracks());
    }
  });
}

export async function saveTrackOffline(
  track: Track,
  options: { lyrics?: LyricsResult | null; audioBlob?: Blob; fileName?: string } = {}
): Promise<OfflineTrackEntry> {
  const audioBlob = options.audioBlob;
  const existingEntries = await listOfflineEntries();
  const existing = existingEntries.find((e) => e.videoId === track.videoId);

  const hasAudioBlob = Boolean(audioBlob || existing?.hasAudioBlob);
  const audioSizeBytes = audioBlob ? audioBlob.size : existing?.audioSizeBytes ?? 0;
  const fileName = options.fileName ?? existing?.fileName ?? track.offlineFileName;
  const mimeType = audioBlob?.type || existing?.mimeType;

  const entry: OfflineTrackEntry = {
    videoId: track.videoId,
    track: {
      ...track,
      hasOfflineAudio: hasAudioBlob,
      offlineAudioSizeBytes: audioSizeBytes,
      offlineFileName: fileName,
    },
    lyrics: options.lyrics ?? existing?.lyrics ?? null,
    addedAt: existing?.addedAt ?? Date.now(),
    hasAudioBlob,
    audioSizeBytes,
    mimeType,
    fileName,
  };

  const db = await openOfflineDb();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const stores = audioBlob ? [STORE_TRACKS, STORE_AUDIO] : [STORE_TRACKS];
        const tx = db.transaction(stores, 'readwrite');
        tx.objectStore(STORE_TRACKS).put(entry);
        if (audioBlob) {
          const audioRecord: StoredAudioRecord = {
            videoId: track.videoId,
            blob: audioBlob,
            mimeType: audioBlob.type || 'audio/mpeg',
            fileName: fileName || `${track.title}.mp3`,
            sizeBytes: audioBlob.size,
            updatedAt: Date.now(),
          };
          tx.objectStore(STORE_AUDIO).put(audioRecord);
        }
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }

  const nextFallback = [
    entry,
    ...readFallbackTracks().filter((e) => e.videoId !== entry.videoId),
  ];
  writeFallbackTracks(nextFallback);
  void cacheTrackArtwork(track);

  return entry;
}

export async function saveManyTracksOffline(tracks: Track[]): Promise<OfflineTrackEntry[]> {
  for (const track of tracks) {
    await saveTrackOffline(track);
  }
  return listOfflineEntries();
}

export async function removeTrackOffline(videoId: string): Promise<void> {
  const db = await openOfflineDb();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction([STORE_TRACKS, STORE_AUDIO], 'readwrite');
        tx.objectStore(STORE_TRACKS).delete(videoId);
        tx.objectStore(STORE_AUDIO).delete(videoId);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }
  writeFallbackTracks(readFallbackTracks().filter((e) => e.videoId !== videoId));
}

export async function clearAllOfflineTracks(): Promise<void> {
  const db = await openOfflineDb();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction([STORE_TRACKS, STORE_AUDIO], 'readwrite');
        tx.objectStore(STORE_TRACKS).clear();
        tx.objectStore(STORE_AUDIO).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }
  writeFallbackTracks([]);
}

export async function getOfflineAudioBlob(videoId: string): Promise<Blob | null> {
  const db = await openOfflineDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_AUDIO, 'readonly');
      const req = tx.objectStore(STORE_AUDIO).get(videoId);
      req.onsuccess = () => {
        const record = req.result as StoredAudioRecord | undefined;
        resolve(record?.blob ?? null);
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function getOfflineLyrics(videoId: string): Promise<LyricsResult | null> {
  const entries = await listOfflineEntries();
  return entries.find((e) => e.videoId === videoId)?.lyrics ?? null;
}

export async function probeAudioFileDuration(file: File): Promise<number> {
  if (typeof Audio === 'undefined' || typeof URL === 'undefined' || !URL.createObjectURL) {
    return 180;
  }
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const audio = new Audio();
    const cleanup = (dur: number) => {
      try {
        URL.revokeObjectURL(objectUrl);
      } catch {
        // ignore
      }
      resolve(dur);
    };
    const timer = setTimeout(() => cleanup(180), 2500);
    audio.preload = 'metadata';
    audio.onloadedmetadata = () => {
      clearTimeout(timer);
      const dur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 180;
      cleanup(dur);
    };
    audio.onerror = () => {
      clearTimeout(timer);
      cleanup(180);
    };
    audio.src = objectUrl;
  });
}

export async function importLocalAudioFilesToOffline(
  files: FileList | File[],
  attachToTrack?: Track
): Promise<OfflineTrackEntry[]> {
  const list = Array.from(files);
  const created: OfflineTrackEntry[] = [];

  for (const file of list) {
    const durationSeconds = await probeAudioFileDuration(file);
    if (attachToTrack && list.length === 1) {
      const saved = await saveTrackOffline(
        {
          ...attachToTrack,
          durationSeconds: attachToTrack.durationSeconds || Math.round(durationSeconds),
        },
        {
          audioBlob: file,
          fileName: file.name,
        }
      );
      created.push(saved);
    } else {
      const id = `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const track = buildLocalAudioTrackFromMeta({
        id,
        fileName: file.name,
        durationSeconds,
        sizeBytes: file.size,
      });
      const saved = await saveTrackOffline(track, {
        audioBlob: file,
        fileName: file.name,
      });
      created.push(saved);
    }
  }

  return created;
}
