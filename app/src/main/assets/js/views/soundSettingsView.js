// Dedicated Global Sound Settings Page — Bright Electric Blue Gaming UI

import { ICONS } from '../icons.js';

const PREVIEW_TRACKS = [
  { id: 'arcade', label: 'Hub' },
  { id: 'gunblaster', label: 'Gun' },
  { id: 'megaboss', label: 'Titan Boss' },
  { id: 'timerush', label: 'Rush' },
  { id: 'statewar', label: 'State War' },
  { id: 'candy', label: 'Pop' },
  { id: 'water', label: 'Chill' },
];

export function renderSoundSettings(container, ctx) {
  if (!container) return;
  const { storage, audio, onToast } = ctx;
  const s = storage.data.settings || {};
  const masterOn = s.masterSound !== false;
  const musicOn = s.music !== false;
  const sfxOn = s.sound !== false;
  const vibOn = s.vibration !== false;
  const musicPct = Math.round(Math.max(0, Math.min(1, Number.isFinite(s.musicVolume) ? s.musicVolume : 0.7)) * 100);
  const sfxPct = Math.round(Math.max(0, Math.min(1, Number.isFinite(s.sfxVolume) ? s.sfxVolume : 0.85)) * 100);
  const activeTrack = audio.musicMode || 'arcade';

  container.innerHTML = `
    <div class="gm-snd-hero">
      <div class="gm-snd-hero-icon"><span class="icon">${ICONS.volume || ICONS.bell}</span></div>
      <div style="flex:1;min-width:0;">
        <div class="gm-snd-hero-title">Master Audio Control</div>
        <div class="gm-snd-hero-sub">${masterOn ? 'All sound systems active across 16 games' : 'Master audio is currently muted'}</div>
      </div>
      <button type="button" class="gm-toggle-btn${masterOn ? ' on' : ''}" id="snd-toggle-master" aria-label="Master Sound">${masterOn ? 'ON' : 'OFF'}</button>
    </div>

    <div class="gm-card gm-snd-card">
      <div class="gm-snd-section-title">Channels &amp; Haptics</div>
      <div class="gm-setting-row">
        <div>
          <div class="gm-snd-row-title">Background Music</div>
          <div class="gm-snd-row-sub">Unique soundtrack for every game &amp; boss battle</div>
        </div>
        <button type="button" class="gm-toggle-btn${musicOn ? ' on' : ''}" data-snd-toggle="music">${musicOn ? 'ON' : 'OFF'}</button>
      </div>
      <div class="gm-setting-row">
        <div>
          <div class="gm-snd-row-title">Sound Effects (SFX)</div>
          <div class="gm-snd-row-sub">Clicks, shots, hits, combos, coins &amp; celebrations</div>
        </div>
        <button type="button" class="gm-toggle-btn${sfxOn ? ' on' : ''}" data-snd-toggle="sound">${sfxOn ? 'ON' : 'OFF'}</button>
      </div>
      <div class="gm-setting-row">
        <div>
          <div class="gm-snd-row-title">Vibration Haptics</div>
          <div class="gm-snd-row-sub">Tactile feedback on hits, wins &amp; rewards</div>
        </div>
        <button type="button" class="gm-toggle-btn${vibOn ? ' on' : ''}" data-snd-toggle="vibration">${vibOn ? 'ON' : 'OFF'}</button>
      </div>
    </div>

    <div class="gm-card gm-snd-card">
      <div class="gm-snd-section-title">Volume Levels</div>
      <div class="gm-snd-slider-block">
        <div class="gm-snd-slider-head">
          <span class="gm-snd-row-title">Music Volume</span>
          <span class="gm-snd-pct" id="snd-music-pct">${musicPct}%</span>
        </div>
        <input id="snd-music-slider" type="range" min="0" max="100" step="5" value="${musicPct}" class="gm-snd-slider" aria-label="Background Music Volume" />
      </div>
      <div class="gm-snd-slider-block">
        <div class="gm-snd-slider-head">
          <span class="gm-snd-row-title">SFX Volume</span>
          <span class="gm-snd-pct" id="snd-sfx-pct">${sfxPct}%</span>
        </div>
        <input id="snd-sfx-slider" type="range" min="0" max="100" step="5" value="${sfxPct}" class="gm-snd-slider" aria-label="Sound Effects Volume" />
      </div>
    </div>

    <div class="gm-card gm-snd-card">
      <div class="gm-snd-section-title">Preview Game Soundtrack</div>
      <div class="gm-snd-track-row">
        ${PREVIEW_TRACKS.map((t) => `
          <button type="button" class="gm-snd-track-chip${activeTrack === t.id ? ' active' : ''}" data-snd-track="${t.id}">${t.label}</button>
        `).join('')}
      </div>
      <div class="gm-snd-actions">
        <button type="button" class="gm-primary-btn" id="snd-btn-test" style="flex:1;">
          <span class="icon">${ICONS.play}</span><span>Test Sound</span>
        </button>
        <button type="button" class="gm-secondary-btn" id="snd-btn-reset" style="flex:1;">
          <span>Restore Defaults</span>
        </button>
      </div>
    </div>
  `;

  container.querySelector('#snd-toggle-master')?.addEventListener('click', () => {
    const next = !(storage.data.settings.masterSound !== false);
    storage.updateSetting('masterSound', next);
    audio.unlock();
    audio.syncMusic();
    if (next) audio.playTap();
    renderSoundSettings(container, ctx);
  });

  container.querySelectorAll('[data-snd-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.getAttribute('data-snd-toggle');
      const next = !storage.data.settings[key];
      storage.updateSetting(key, next);
      audio.unlock();
      audio.syncMusic();
      if (next && key !== 'vibration') audio.playTap();
      if (next && key === 'vibration') audio.vibrate(20);
      renderSoundSettings(container, ctx);
    });
  });

  const musicSlider = container.querySelector('#snd-music-slider');
  const musicPctEl = container.querySelector('#snd-music-pct');
  musicSlider?.addEventListener('input', () => {
    const val = Number(musicSlider.value) || 0;
    if (musicPctEl) musicPctEl.textContent = `${val}%`;
    storage.updateSetting('musicVolume', val / 100);
    audio.unlock();
    audio.syncMusic();
  });

  const sfxSlider = container.querySelector('#snd-sfx-slider');
  const sfxPctEl = container.querySelector('#snd-sfx-pct');
  sfxSlider?.addEventListener('input', () => {
    const val = Number(sfxSlider.value) || 0;
    if (sfxPctEl) sfxPctEl.textContent = `${val}%`;
    storage.updateSetting('sfxVolume', val / 100);
    audio.unlock();
    audio.syncVolumes();
  });
  sfxSlider?.addEventListener('change', () => {
    audio.playTap();
  });

  container.querySelectorAll('[data-snd-track]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const track = btn.getAttribute('data-snd-track') || 'arcade';
      audio.unlock();
      if (!storage.data.settings.music) {
        storage.updateSetting('music', true);
      }
      if (storage.data.settings.masterSound === false) {
        storage.updateSetting('masterSound', true);
      }
      audio.setMusicMode(track);
      audio.syncMusic();
      audio.playCardSelect();
      renderSoundSettings(container, ctx);
    });
  });

  container.querySelector('#snd-btn-test')?.addEventListener('click', () => {
    audio.playTestSound();
    onToast?.('Audio & haptics test played!');
  });

  container.querySelector('#snd-btn-reset')?.addEventListener('click', () => {
    storage.resetSoundSettings();
    audio.setMusicMode('arcade');
    audio.unlock();
    audio.syncMusic();
    audio.playDailyReward();
    onToast?.('Sound settings restored to defaults');
    renderSoundSettings(container, ctx);
  });
}
