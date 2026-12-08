import { ArrowLeft, Bookmark, BookmarkCheck, CheckCircle2, Clock, Download, Heart, Play, Shuffle, Trash2 } from 'lucide-react';
import type { PlaylistDetail, QuickAccessItem, Track } from '../types/music';
import { getImageSrc } from '../utils/playerState';
import { AlbumArt } from './AlbumArt';
import { TrackRow } from './TrackRow';

interface DetailViewProps {
  detail: PlaylistDetail | null;
  loading: boolean;
  error: string | null;
  isLikedCollection?: boolean;
  isUserPlaylist?: boolean;
  isSavedInLibrary?: boolean;
  currentVideoId?: string;
  isPlaying: boolean;
  likedIds: Set<string>;
  offlineIds?: Set<string>;
  allOfflineSaved?: boolean;
  onBack?: () => void;
  onPlayAll: (tracks: Track[], shuffle?: boolean, source?: QuickAccessItem) => void;
  onPlayTrack: (track: Track, list: Track[], source?: QuickAccessItem) => void;
  onToggleLike: (track: Track) => void;
  onToggleOffline?: (track: Track) => void;
  onSaveAllOffline?: () => void;
  onAddToQueue: (track: Track) => void;
  onAddToPlaylist: (track: Track) => void;
  onOpenArtist: (artistId: string) => void;
  onToggleSaveCollection?: () => void;
  onDeleteUserPlaylist?: () => void;
  onRemoveTrackFromUserPlaylist?: (videoId: string) => void;
}

export function DetailView({
  detail,
  loading,
  error,
  isLikedCollection = false,
  isUserPlaylist = false,
  isSavedInLibrary = false,
  currentVideoId,
  isPlaying,
  likedIds,
  offlineIds,
  allOfflineSaved = false,
  onBack,
  onPlayAll,
  onPlayTrack,
  onToggleLike,
  onToggleOffline,
  onSaveAllOffline,
  onAddToQueue,
  onAddToPlaylist,
  onOpenArtist,
  onToggleSaveCollection,
  onDeleteUserPlaylist,
  onRemoveTrackFromUserPlaylist,
}: DetailViewProps) {
  const backButton = onBack ? (
    <button
      type="button"
      onClick={onBack}
      aria-label="Kembali"
      className="inline-flex items-center gap-2 min-h-[40px] px-3.5 py-2 rounded-full bg-white/[0.08] hover:bg-white/[0.14] ring-1 ring-inset ring-white/[0.1] text-xs font-semibold text-[#F0F6FF] backdrop-blur-md transition-colors active:scale-95"
    >
      <ArrowLeft className="w-4 h-4 text-[#38BDF8]" />
      <span>Kembali</span>
    </button>
  ) : null;

  if (loading) {
    return (
      <div className="p-4 @sm:p-6 space-y-6">
        {backButton && <div>{backButton}</div>}
        <div className="flex flex-col @lg:flex-row @lg:items-end gap-5 @lg:gap-6">
          <div className="w-32 h-32 @sm:w-40 @sm:h-40 @2xl:w-44 @2xl:h-44 rounded-2xl bg-white/[0.05] animate-pulse shrink-0" />
          <div className="space-y-3 flex-1">
            <div className="h-4 w-24 rounded bg-white/[0.05] animate-pulse" />
            <div className="h-9 w-72 rounded bg-white/[0.05] animate-pulse" />
            <div className="h-4 w-48 rounded bg-white/[0.05] animate-pulse" />
          </div>
        </div>
        <div className="space-y-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-12 rounded-xl bg-white/[0.05] animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !detail) {
    return (
      <div className="p-4 sm:p-6 space-y-6">
        {backButton && <div>{backButton}</div>}
        <div className="py-10 text-center">
          <p className="text-sm text-[#8FA8C8]">{error || 'Collection not found.'}</p>
        </div>
      </div>
    );
  }

  const backdropSrc = !isLikedCollection && detail.thumbnail ? getImageSrc(detail.thumbnail) : '';

  const collectionQuickItem: QuickAccessItem | undefined = isLikedCollection
    ? undefined
    : isUserPlaylist
    ? {
        id: `user:${detail.id}`,
        title: detail.title,
        subtitle: `Playlist · ${detail.trackCount} ${detail.trackCount === 1 ? 'song' : 'songs'}`,
        thumbnail: detail.thumbnail,
        kind: 'user-playlist',
        userPlaylistId: detail.id,
      }
    : {
        id: `ytm:${detail.id}`,
        title: detail.title,
        subtitle: detail.creator || detail.subtitle || 'Album',
        thumbnail: detail.thumbnail,
        kind: 'ytm-playlist',
        browseId: detail.id,
      };

  return (
    <div className="pb-10">
      {/* Header Banner with Ambient Artwork Glow */}
      <div className="relative overflow-hidden bg-gradient-to-b from-[#1A3566]/70 via-[#0E1E3B]/50 to-transparent px-4 sm:px-6 pt-4 sm:pt-6 pb-6">
        {backdropSrc && (
          <img
            src={backdropSrc}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-20 scale-115 blur-2xl pointer-events-none"
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-transparent via-[#0B1428]/55 to-[#0B1324]"
        />

        {backButton && <div className="relative z-10 mb-4">{backButton}</div>}

        <div className="relative z-10 flex flex-col @lg:flex-row @lg:items-end gap-4 @lg:gap-6">
          {isLikedCollection ? (
            <div className="w-32 h-32 @sm:w-40 @sm:h-40 @2xl:w-48 @2xl:h-48 rounded-2xl shrink-0 bg-gradient-to-br from-[#2563EB] via-[#38BDF8] to-[#BAE6FD] flex items-center justify-center shadow-[0_24px_56px_rgba(56,189,248,0.3)] ring-1 ring-white/25">
              <Heart className="w-12 h-12 @sm:w-16 @sm:h-16 text-[#040812] fill-[#040812]" />
            </div>
          ) : (
            <AlbumArt
              src={detail.thumbnail}
              alt={detail.title}
              className="w-32 h-32 @sm:w-40 @sm:h-40 @2xl:w-48 @2xl:h-48 shadow-[0_24px_56px_rgba(2,6,23,0.75)] ring-1 ring-white/[0.12]"
              rounded="xl"
              variant="lunar"
            />
          )}

          <div className="min-w-0 flex-1 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#93C5FD]">
              {isLikedCollection ? 'Playlist' : detail.id.startsWith('MPRE') ? 'Album' : 'Playlist'}
            </p>
            <h1 className="font-display font-extrabold text-2xl @sm:text-3xl @2xl:text-5xl text-[#F0F6FF] tracking-tight break-words">
              {detail.title}
            </h1>
            {detail.description && (
              <p className="text-sm text-[#8FA8C8] line-clamp-2 max-w-2xl">{detail.description}</p>
            )}
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#BAE6FD] pt-1 font-mono-tabular">
              <span className="font-semibold text-[#F0F6FF] truncate max-w-full">{detail.creator}</span>
              <span aria-hidden="true">·</span>
              <span>
                {detail.trackCount} {detail.trackCount === 1 ? 'song' : 'songs'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{detail.totalDuration}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Action Bar */}
      <div className="px-4 sm:px-6 py-4 flex items-center gap-2.5 sm:gap-3 flex-wrap">
        <button
          type="button"
          disabled={detail.tracks.length === 0}
          onClick={() => onPlayAll(detail.tracks, false, collectionQuickItem)}
          aria-label={`Play ${detail.title}`}
          className="px-6 py-3 rounded-full bg-[#38BDF8] hover:bg-[#7DD3FC] text-[#040812] font-display font-bold text-sm flex items-center gap-2 disabled:opacity-40 transition-all shadow-[0_8px_24px_rgba(56,189,248,0.3)] active:scale-95"
        >
          <Play className="w-4 h-4 fill-current" />
          <span>Play</span>
        </button>

        <button
          type="button"
          disabled={detail.tracks.length === 0}
          onClick={() => onPlayAll(detail.tracks, true, collectionQuickItem)}
          aria-label={`Shuffle ${detail.title}`}
          className="px-4 py-3 rounded-full bg-white/[0.06] hover:bg-white/[0.12] ring-1 ring-inset ring-white/[0.08] text-[#F0F6FF] text-xs font-semibold flex items-center gap-2 disabled:opacity-40 transition-colors"
        >
          <Shuffle className="w-4 h-4 text-[#38BDF8]" />
          <span>Shuffle</span>
        </button>

        {!isLikedCollection && !isUserPlaylist && onToggleSaveCollection && (
          <button
            type="button"
            onClick={onToggleSaveCollection}
            aria-label={isSavedInLibrary ? 'Remove from Your Library' : 'Save to Your Library'}
            className={`px-4 py-3 rounded-full text-xs font-semibold flex items-center gap-2 transition-colors ${
              isSavedInLibrary
                ? 'bg-[#38BDF8]/15 ring-1 ring-[#38BDF8]/45 text-[#38BDF8]'
                : 'bg-white/[0.06] ring-1 ring-white/[0.08] text-[#9FB8D9] hover:text-[#F0F6FF] hover:bg-white/[0.12]'
            }`}
          >
            {isSavedInLibrary ? (
              <BookmarkCheck className="w-4 h-4" />
            ) : (
              <Bookmark className="w-4 h-4" />
            )}
            <span>{isSavedInLibrary ? 'Saved' : 'Save to Library'}</span>
          </button>
        )}

        {detail.tracks.length > 0 && onSaveAllOffline && (
          <button
            type="button"
            onClick={onSaveAllOffline}
            aria-label={
              allOfflineSaved
                ? 'Semua lagu sudah tersimpan di Playlist Offline'
                : `Simpan semua lagu ${detail.title} ke Playlist Offline`
            }
            className={`px-4 py-3 rounded-full text-xs font-semibold flex items-center gap-2 transition-colors ${
              allOfflineSaved
                ? 'bg-[#38BDF8]/15 ring-1 ring-[#38BDF8]/45 text-[#38BDF8]'
                : 'bg-white/[0.06] ring-1 ring-white/[0.08] text-[#9FB8D9] hover:text-[#F0F6FF] hover:bg-white/[0.12]'
            }`}
          >
            {allOfflineSaved ? (
              <CheckCircle2 className="w-4 h-4" />
            ) : (
              <Download className="w-4 h-4 text-[#38BDF8]" />
            )}
            <span>{allOfflineSaved ? 'Tersimpan Offline' : 'Simpan Offline'}</span>
          </button>
        )}

        {isUserPlaylist && onDeleteUserPlaylist && (
          <button
            type="button"
            onClick={onDeleteUserPlaylist}
            aria-label={`Delete playlist ${detail.title}`}
            className="px-4 py-3 rounded-full bg-white/[0.06] hover:bg-rose-500/15 ring-1 ring-white/[0.08] hover:ring-rose-400/40 text-xs font-semibold text-[#8FA8C8] hover:text-rose-300 flex items-center gap-2 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
            <span>Delete playlist</span>
          </button>
        )}
      </div>

      {/* Track Table Header */}
      <div className="px-4 sm:px-6">
        {detail.tracks.length === 0 ? (
          <div className="py-12 text-center border-t border-white/[0.07] space-y-2">
            <p className="text-sm font-medium text-[#F0F6FF]">This playlist has no tracks yet</p>
            <p className="text-xs text-[#8FA8C8]">
              Search any song on Starfty and click &ldquo;+ Playlist&rdquo; or the heart button to add tracks here.
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-[24px_minmax(0,1fr)_auto] @2xl:grid-cols-[28px_minmax(0,1.6fr)_minmax(0,1fr)_auto] items-center gap-2 @sm:gap-3 px-2 @sm:px-3 py-2 border-b border-white/[0.07] text-xs font-medium text-[#8FA8C8] mb-2">
              <span className="text-center">#</span>
              <span>Title</span>
              <span className="hidden @2xl:block">Album</span>
              <span className="flex items-center justify-end pr-1" title="Duration">
                <Clock className="w-3.5 h-3.5" />
              </span>
            </div>

            <div className="space-y-0.5">
              {detail.tracks.map((track, idx) => (
                <TrackRow
                  key={`${track.videoId}-${idx}`}
                  track={track}
                  index={idx}
                  isCurrent={track.videoId === currentVideoId}
                  isPlaying={isPlaying}
                  isLiked={likedIds.has(track.videoId)}
                  isOffline={offlineIds?.has(track.videoId)}
                  onPlay={() => onPlayTrack(track, detail.tracks, collectionQuickItem)}
                  onToggleLike={() => onToggleLike(track)}
                  onToggleOffline={onToggleOffline ? () => onToggleOffline(track) : undefined}
                  onAddToQueue={() => onAddToQueue(track)}
                  onAddToPlaylist={() => onAddToPlaylist(track)}
                  onOpenArtist={track.artistId ? () => onOpenArtist(track.artistId!) : undefined}
                  onRemoveFromPlaylist={
                    isUserPlaylist && onRemoveTrackFromUserPlaylist
                      ? () => onRemoveTrackFromUserPlaylist(track.videoId)
                      : undefined
                  }
                />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
