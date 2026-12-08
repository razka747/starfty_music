import { useRef } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  FileAudio,
  FolderPlus,
  HardDriveDownload,
  Play,
  Shuffle,
  Trash2,
  Wifi,
  WifiOff,
} from 'lucide-react';
import type { OfflineTrackEntry, Track } from '../types/music';
import { formatStorageBytes } from '../utils/offlineStore';
import { formatSecondsToDuration } from '../utils/playerState';
import { AlbumArt } from './AlbumArt';

interface OfflinePlaylistViewProps {
  entries: OfflineTrackEntry[];
  isOnline: boolean;
  currentVideoId?: string;
  isPlaying: boolean;
  onBack?: () => void;
  onPlayAll: (tracks: Track[], shuffle?: boolean) => void;
  onPlayTrack: (track: Track, list: Track[]) => void;
  onImportLocalFiles: (files: FileList, attachToTrack?: Track) => Promise<void>;
  onRemoveOffline: (videoId: string) => void;
  onClearOffline: () => void;
  onOpenArtist: (artistId?: string, artistName?: string) => void;
}

export function OfflinePlaylistView({
  entries,
  isOnline,
  currentVideoId,
  isPlaying,
  onBack,
  onPlayAll,
  onPlayTrack,
  onImportLocalFiles,
  onRemoveOffline,
  onClearOffline,
  onOpenArtist,
}: OfflinePlaylistViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const attachInputRef = useRef<HTMLInputElement>(null);
  const attachTargetRef = useRef<Track | undefined>(undefined);

  const tracks = entries.map((e) => e.track);
  const totalSec = tracks.reduce((acc, t) => acc + (t.durationSeconds || 180), 0);
  const totalBytes = entries.reduce((acc, e) => acc + (e.audioSizeBytes || 0), 0);
  const localAudioCount = entries.filter((e) => e.hasAudioBlob).length;

  return (
    <div className="pb-12">
      {/* Hidden file inputs */}
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            void onImportLocalFiles(e.target.files);
            e.target.value = '';
          }
        }}
      />
      <input
        ref={attachInputRef}
        type="file"
        accept="audio/*"
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0 && attachTargetRef.current) {
            void onImportLocalFiles(e.target.files, attachTargetRef.current);
            attachTargetRef.current = undefined;
            e.target.value = '';
          }
        }}
      />

      {/* Lunar Blue Offline Playlist Header */}
      <div className="relative overflow-hidden bg-gradient-to-b from-[#16386D]/85 via-[#0E2042]/60 to-transparent px-4 sm:px-6 pt-4 sm:pt-6 pb-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 left-10 w-80 h-52 rounded-full bg-[#38BDF8]/18 blur-[90px]"
        />
        {onBack && (
          <div className="relative z-10 mb-4">
            <button
              type="button"
              onClick={onBack}
              aria-label="Kembali"
              className="inline-flex items-center gap-2 min-h-[40px] px-3.5 py-2 rounded-full bg-white/[0.08] hover:bg-white/[0.14] ring-1 ring-inset ring-white/[0.1] text-xs font-semibold text-[#F0F6FF] backdrop-blur-md transition-colors active:scale-95"
            >
              <ArrowLeft className="w-4 h-4 text-[#38BDF8]" />
              <span>Kembali</span>
            </button>
          </div>
        )}
        <div className="relative z-10 flex flex-col @lg:flex-row @lg:items-end gap-4 @lg:gap-6">
          <div className="w-32 h-32 @sm:w-40 @sm:h-40 @2xl:w-48 @2xl:h-48 rounded-2xl shrink-0 bg-gradient-to-br from-[#0EA5E9] via-[#2563EB] to-[#93C5FD] flex items-center justify-center shadow-[0_24px_56px_rgba(56,189,248,0.3)] ring-1 ring-white/25">
            <HardDriveDownload className="w-12 h-12 @sm:w-16 @sm:h-16 text-[#040812]" />
          </div>

          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#93C5FD]">
                Playlist Offline
              </p>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                  isOnline
                    ? 'bg-[#38BDF8]/15 text-[#7DD3FC] border border-[#38BDF8]/30'
                    : 'bg-amber-400/15 text-amber-200 border border-amber-400/35'
                }`}
              >
                {isOnline ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
                <span>{isOnline ? 'Online · Siap Sinkron' : 'Mode Offline Aktif'}</span>
              </span>
            </div>

            <h1 className="font-display font-extrabold text-2xl @sm:text-3xl @2xl:text-5xl text-[#F0F6FF] tracking-tight break-words">
              Playlist Offline
            </h1>
            <p className="text-xs sm:text-sm text-[#8FA8C8] max-w-2xl">
              Simpan lagu favorit atau tambahkan file audio lokal (MP3, M4A, WAV) agar playlist, lirik, dan musik tetap bisa diputar langsung di perangkat ini bahkan tanpa internet.
            </p>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#BAE6FD] pt-1 font-mono-tabular">
              <span>
                {entries.length} {entries.length === 1 ? 'lagu' : 'lagu'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{localAudioCount} audio lokal</span>
              <span aria-hidden="true">·</span>
              <span>{formatSecondsToDuration(totalSec)}</span>
              {totalBytes > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{formatStorageBytes(totalBytes)} tersimpan</span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Action Bar */}
      <div className="px-4 sm:px-6 py-4 flex items-center gap-2.5 sm:gap-3 flex-wrap">
        <button
          type="button"
          disabled={tracks.length === 0}
          onClick={() => onPlayAll(tracks, false)}
          className="px-6 py-3 rounded-full bg-[#38BDF8] hover:bg-[#7DD3FC] text-[#040812] font-display font-bold text-sm flex items-center gap-2 disabled:opacity-40 transition-all shadow-[0_8px_24px_rgba(56,189,248,0.3)] active:scale-95"
        >
          <Play className="w-4 h-4 fill-current" />
          <span>Putar Offline</span>
        </button>

        <button
          type="button"
          disabled={tracks.length === 0}
          onClick={() => onPlayAll(tracks, true)}
          className="px-4 py-3 rounded-full bg-white/[0.06] hover:bg-white/[0.12] ring-1 ring-inset ring-white/[0.08] text-[#F0F6FF] text-xs font-semibold flex items-center gap-2 disabled:opacity-40 transition-colors"
        >
          <Shuffle className="w-4 h-4 text-[#38BDF8]" />
          <span>Acak</span>
        </button>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="px-4 py-3 rounded-full bg-[#38BDF8]/15 hover:bg-[#38BDF8]/25 ring-1 ring-inset ring-[#38BDF8]/35 text-[#E0F2FE] text-xs font-semibold flex items-center gap-2 transition-colors"
        >
          <FolderPlus className="w-4 h-4 text-[#38BDF8]" />
          <span>Tambah File Audio (MP3/M4A)</span>
        </button>

        {entries.length > 0 && (
          <button
            type="button"
            onClick={onClearOffline}
            className="px-4 py-3 rounded-full bg-white/[0.05] hover:bg-rose-500/15 ring-1 ring-white/[0.08] hover:ring-rose-400/40 text-xs font-semibold text-[#8FA8C8] hover:text-rose-300 flex items-center gap-2 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
            <span>Bersihkan</span>
          </button>
        )}
      </div>

      {/* Offline Track List */}
      <div className="px-4 sm:px-6">
        {entries.length === 0 ? (
          <div className="rounded-2xl bg-white/[0.03] border border-white/[0.07] p-8 text-center space-y-3">
            <p className="text-sm font-semibold text-[#F0F6FF]">
              Playlist Offline masih kosong
            </p>
            <p className="text-xs text-[#8FA8C8] max-w-md mx-auto leading-relaxed">
              Ketuk ikon simpan offline di lagu mana saja pada Beranda, Pencarian, atau Playlist, atau impor file audio MP3/M4A/WAV dari perangkat Anda untuk diputar tanpa kuota.
            </p>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#38BDF8] hover:bg-[#7DD3FC] text-[#040812] text-xs font-bold transition-colors"
            >
              <FolderPlus className="w-4 h-4" />
              <span>Pilih File Audio dari Perangkat</span>
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-[24px_minmax(0,1fr)_auto] @2xl:grid-cols-[28px_minmax(0,1.6fr)_minmax(0,1fr)_auto] items-center gap-2 @sm:gap-3 px-2 @sm:px-3 py-2 border-b border-white/[0.07] text-xs font-medium text-[#8FA8C8] mb-2">
              <span className="text-center">#</span>
              <span>Judul</span>
              <span className="hidden @2xl:block">Status Offline</span>
              <span className="flex items-center justify-end pr-1" title="Duration">
                <Clock className="w-3.5 h-3.5" />
              </span>
            </div>

            <div className="space-y-0.5">
              {entries.map((entry, idx) => {
                const track = entry.track;
                const isCurrent = track.videoId === currentVideoId;
                return (
                  <div
                    key={entry.videoId}
                    className={`group grid items-center gap-2 @sm:gap-3 px-2 @sm:px-3 py-2 rounded-xl transition-colors duration-150 grid-cols-[24px_minmax(0,1fr)_auto] @2xl:grid-cols-[28px_minmax(0,1.6fr)_minmax(0,1fr)_auto] ${
                      isCurrent
                        ? 'bg-[#38BDF8]/12 ring-1 ring-inset ring-[#38BDF8]/25'
                        : 'hover:bg-white/[0.055]'
                    }`}
                  >
                    <div className="flex items-center justify-center w-6 sm:w-7">
                      <span
                        className={`text-xs font-mono-tabular group-hover:hidden ${
                          isCurrent ? 'text-[#38BDF8] font-semibold' : 'text-[#8FA8C8]'
                        }`}
                      >
                        {isCurrent && isPlaying ? '▶' : idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => onPlayTrack(track, tracks)}
                        aria-label={`Play ${track.title}`}
                        className="hidden group-hover:flex w-7 h-7 items-center justify-center rounded-full text-[#F0F6FF] hover:text-[#38BDF8]"
                      >
                        <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-3 min-w-0">
                      <AlbumArt
                        src={track.thumbnail}
                        alt={track.title}
                        fallbackVideoId={track.videoId}
                        className="w-10 h-10"
                        rounded="md"
                        variant="lunar"
                      />
                      <div className="min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() => onPlayTrack(track, tracks)}
                          className={`block text-left text-sm font-medium truncate max-w-full hover:underline ${
                            isCurrent ? 'text-[#38BDF8]' : 'text-[#F0F6FF]'
                          }`}
                        >
                          {track.title}
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenArtist(track.artistId, track.artist)}
                          className="block text-left text-xs text-[#8FA8C8] hover:text-[#F0F6FF] hover:underline truncate max-w-full"
                        >
                          {track.artist}
                        </button>
                      </div>
                    </div>

                    <div className="hidden @2xl:flex items-center min-w-0">
                      {entry.hasAudioBlob ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-400/12 border border-emerald-400/25 text-[11px] font-medium text-emerald-200">
                          <CheckCircle2 className="w-3 h-3 shrink-0" />
                          <span>Audio Offline ({formatStorageBytes(entry.audioSizeBytes)})</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            attachTargetRef.current = track;
                            attachInputRef.current?.click();
                          }}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/[0.05] hover:bg-[#38BDF8]/15 border border-white/[0.08] hover:border-[#38BDF8]/35 text-[11px] font-medium text-[#93C5FD] transition-colors"
                        >
                          <FileAudio className="w-3 h-3 shrink-0" />
                          <span>Lampirkan MP3/Audio</span>
                        </button>
                      )}
                    </div>

                    <div className="flex items-center justify-end gap-1 sm:gap-1.5 shrink-0">
                      {!entry.hasAudioBlob && (
                        <button
                          type="button"
                          onClick={() => {
                            attachTargetRef.current = track;
                            attachInputRef.current?.click();
                          }}
                          title="Lampirkan file audio offline"
                          aria-label={`Attach offline audio for ${track.title}`}
                          className="@2xl:hidden w-7 h-7 rounded-full flex items-center justify-center text-[#93C5FD] hover:bg-white/[0.08]"
                        >
                          <FileAudio className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onRemoveOffline(entry.videoId)}
                        aria-label={`Remove ${track.title} from offline playlist`}
                        title="Hapus dari Playlist Offline"
                        className="w-7 h-7 rounded-full flex items-center justify-center text-[#8FA8C8] hover:text-rose-400 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-xs font-mono-tabular text-[#8FA8C8] w-10 text-right shrink-0">
                        {track.duration}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
