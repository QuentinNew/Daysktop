import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SettingsService } from '../settings/settings.service';
import { Song } from './song.model';
import { SongPlayback } from './song-playback';

class FakeAudio extends EventTarget {
  paused = true;
  volume = 1;
  currentTime = 0;
  src = '';
  play = vi.fn(async () => {
    this.paused = false;
  });
  pause = vi.fn(() => {
    this.paused = true;
  });
}

const SONG = { id: 1, hasAudio: true, audioPath: '1-intro.mp3', startTime: 0 } as Song;

describe('SongPlayback', () => {
  let audio: FakeAudio;
  let playback: SongPlayback;
  let http: HttpTestingController;

  function open(musicAutoplay: boolean): Promise<void> {
    TestBed.inject(SettingsService).load().subscribe();
    http.expectOne('/api/settings').flush({ language: null, musicAutoplay });
    playback = TestBed.inject(SongPlayback);
    return playback.load(SONG);
  }

  function expectSaved(musicAutoplay: boolean): void {
    const { request } = http.expectOne({ method: 'PATCH', url: '/api/settings' });
    expect(request.body).toEqual({ musicAutoplay });
  }

  beforeEach(() => {
    audio = new FakeAudio();
    vi.stubGlobal('Audio', function () {
      return audio;
    });
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    vi.unstubAllGlobals();
  });

  it('plays on load when autoplay is on, and saves a pause', async () => {
    await open(true);
    expect(audio.paused).toBe(false);

    await playback.toggle();
    expect(audio.paused).toBe(true);
    expectSaved(false);
  });

  it('stays paused on load when autoplay is off, and saves a play', async () => {
    await open(false);
    expect(audio.play).not.toHaveBeenCalled();

    await playback.toggle();
    expect(audio.paused).toBe(false);
    expectSaved(true);
  });

  it('saves nothing when the song picker pauses the music or the browser blocks it', async () => {
    audio.play.mockRejectedValueOnce(new Error('NotAllowedError'));
    await open(true);
    expect(audio.paused).toBe(true);

    playback.suspend();
    await playback.resume();
    expect(TestBed.inject(SettingsService).musicAutoplay).toBe(true);
  });
});
