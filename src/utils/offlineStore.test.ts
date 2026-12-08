import test from 'node:test';
import assert from 'node:assert/strict';
import { buildLocalAudioTrackFromMeta, formatStorageBytes } from './offlineStore.ts';

test('formatStorageBytes formats KB and MB cleanly', () => {
  assert.equal(formatStorageBytes(0), '0 KB');
  assert.equal(formatStorageBytes(12_800), '13 KB');
  assert.equal(formatStorageBytes(4_500_000), '4.3 MB');
});

test('buildLocalAudioTrackFromMeta parses artist and title from filename', () => {
  const parsed = buildLocalAudioTrackFromMeta({
    id: 'local-1',
    fileName: 'Hindia - Secukupnya.mp3',
    durationSeconds: 209,
    sizeBytes: 3_400_000,
  });
  assert.equal(parsed.videoId, 'local-1');
  assert.equal(parsed.artist, 'Hindia');
  assert.equal(parsed.title, 'Secukupnya');
  assert.equal(parsed.duration, '3:29');
  assert.equal(parsed.hasOfflineAudio, true);
  assert.equal(parsed.offlineAudioSizeBytes, 3_400_000);

  const simple = buildLocalAudioTrackFromMeta({
    id: 'local-2',
    fileName: 'midnight_drive.m4a',
    sizeBytes: 1_200_000,
  });
  assert.equal(simple.artist, 'Audio Lokal Offline');
  assert.equal(simple.title, 'midnight drive');
});
