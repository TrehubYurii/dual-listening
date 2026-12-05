// A minimal stand-in for a YouTube watch page: a player element with the methods the
// extension calls, a short audio file and two subtitle tracks. No real YouTube traffic.
export const VIDEO_ID = 'abcdefghijk';
export const WATCH_URL = `https://www.youtube.com/watch?v=${VIDEO_ID}`;
export const MOBILE_WATCH_URL = `https://m.youtube.com/watch?v=${VIDEO_ID}`;
// The mobile site without the list under the player, as while it is still loading.
export const MOBILE_BARE_URL = `https://m.youtube.com/watch?v=${VIDEO_ID}&bare=1`;

const desktopBody = `<div id="movie_player"><video class="html5-main-video" src="/media.wav" loop></video></div><div id="below"></div>`;
// m.youtube.com: the player sits in #player-container-id, the rest of the page in ytm-* elements.
const mobileBody = bare => `<ytm-app><ytm-watch><div id="player-container-id" class="player-container">
<div id="movie_player" class="html5-video-player"><video class="html5-main-video" src="/media.wav" loop style="width:100%"></video></div></div>
${bare ? '' : '<ytm-single-column-watch-next-results-renderer><div class="slim-video-information">Stub video</div></ytm-single-column-watch-next-results-renderer>'}
</ytm-watch></ytm-app>`;

const html = body => `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Stub video - YouTube</title></head><body>
${body}
<script nonce="stub">
const player = document.getElementById('movie_player');
const tracks = [{id: 'en.4', name: 'English (original)', isOriginal: true}, {id: 'uk.3', name: 'Ukrainian'}];
let current = tracks[0];
let captionTrack = null;
// "cued=1" on the watch page: the hidden helper player stays cued, with no media and no
// tracks, until playVideo() is called while the top page handles a click, as Firefox
// for Android does with the embedded player.
const video = player.querySelector('video');
let cued = window !== top && top.location.search.includes('cued=1');
if (cued) video.removeAttribute('src');
// "noembed=1": the owner disabled embedding, so the embedded player shows error 152.
const refused = window !== top && location.pathname.startsWith('/embed/') && top.location.search.includes('noembed=1');
if (refused) {
  video.removeAttribute('src');
  const error = document.createElement('div');
  error.className = 'ytp-error';
  error.textContent = 'Video unavailable. Error code: 152 - 4';
  player.append(error);
}
// "autoplay=1": like a real watch page, the hidden helper starts playing by itself.
if (window !== top && top.location.search.includes('autoplay=1')) video.autoplay = true;
// "ad=1": the hidden helper first plays a 3-second ad, then the video from its start.
if (window !== top && top.location.search.includes('ad=1')) {
  player.classList.add('ad-showing');
  const end = () => {
    if (video.currentTime < 3) return;
    video.removeEventListener('timeupdate', end);
    player.classList.remove('ad-showing');
    video.currentTime = 0;
  };
  video.addEventListener('timeupdate', end);
}
Object.assign(player, {
  getAvailableAudioTracks: () => cued || refused ? [] : tracks, getAudioTrack: () => current, setAudioTrack: track => { current = track; },
  getPlayerState: () => refused ? -1 : cued ? 5 : video.paused ? 2 : 1,
  mute() { video.muted = true; },
  playVideo() {
    if (cued && top.event?.type !== 'click') return;
    if (refused) return;
    if (cued) { cued = false; video.src = '/media.wav'; }
    return video.play();
  },
  getVideoData: () => ({video_id: '${VIDEO_ID}', title: 'Stub video', author: 'Stub channel'}),
  getPlayerResponse: () => ({videoDetails: {videoId: '${VIDEO_ID}'}, playabilityStatus: {status: refused ? 'UNPLAYABLE' : 'OK'}, captions: {playerCaptionsTracklistRenderer: {captionTracks: [
    {baseUrl: '/api/timedtext?v=${VIDEO_ID}&lang=en', languageCode: 'en'},
    {baseUrl: '/api/timedtext?v=${VIDEO_ID}&lang=uk', languageCode: 'uk'}]}}}),
  isMuted: () => false, getVolume: () => 100, setVolume() {},
  // Like the mobile player, it reports a default (unservable) track while captions are off.
  getOption: (module, option) => module === 'captions' && option === 'track'
    ? captionTrack ?? {languageCode: 'en', kind: 'asr', is_servable: false} : null,
  isSubtitlesOn: () => Boolean(captionTrack),
  setOption(module, option, value) {
    if (module !== 'captions' || option !== 'track') return;
    captionTrack = value?.languageCode ? value : null;
    // The real player requests its subtitles with a proof-of-origin token.
    if (captionTrack) fetch('/api/timedtext?v=${VIDEO_ID}&lang=' + captionTrack.languageCode + '&pot=stub-token&c=MWEB&fmt=json3');
  },
  loadModule() {}, unloadModule() {},
  seekTo: time => { video.currentTime = time; },
  pauseVideo: () => video.pause()
});
</script></body></html>`;

// YouTube serves its pages with a strict CSP and Trusted Types; the stub does too.
const csp = "script-src 'nonce-stub' 'strict-dynamic' 'unsafe-eval'; require-trusted-types-for 'script'; object-src 'none'; base-uri 'self'";

export function wav(seconds = 20, rate = 44100) {
  const samples = seconds * rate;
  const data = Buffer.alloc(44 + samples * 4);
  data.write('RIFF', 0); data.writeUInt32LE(36 + samples * 4, 4); data.write('WAVEfmt ', 8);
  data.writeUInt32LE(16, 16); data.writeUInt16LE(1, 20); data.writeUInt16LE(2, 22);
  data.writeUInt32LE(rate, 24); data.writeUInt32LE(rate * 4, 28); data.writeUInt16LE(4, 32); data.writeUInt16LE(16, 34);
  data.write('data', 36); data.writeUInt32LE(samples * 4, 40);
  for (let i = 0; i < samples; i++) {
    const value = Math.round(Math.sin(2 * Math.PI * 440 * i / rate) * 8000);
    data.writeInt16LE(value, 44 + i * 4);
    data.writeInt16LE(value, 46 + i * 4);
  }
  return data;
}

// Set requirePot to answer subtitle requests without a "pot" token with an empty body,
// as YouTube now does.
export const stubOptions = { requirePot: false };

export function respond(url) {
  const { hostname, pathname, searchParams } = new URL(url);
  const page = hostname === 'm.youtube.com' ? mobileBody(searchParams.has('bare')) : desktopBody;
  // The extension plays the second track in a hidden embedded player of the same video.
  if (pathname === '/watch' || pathname === `/embed/${VIDEO_ID}`) return { status: 200, headers: { 'content-type': 'text/html; charset=utf-8', 'content-security-policy': csp }, body: html(page) };
  if (pathname === '/media.wav') return { status: 200, headers: { 'content-type': 'audio/wav' }, body: wav() };
  if (pathname === '/api/timedtext') {
    if (stubOptions.requirePot && !searchParams.get('pot')) return { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' }, body: '' };
    const uk = searchParams.get('lang') === 'uk' || searchParams.get('tlang') === 'uk';
    const events = [0, 1, 2].map(i => ({ tStartMs: i * 5000, dDurationMs: 5000,
      segs: [{ utf8: uk ? ['Доброго ранку.', 'Як справи?', 'Усе добре.'][i] : ['Good morning.', 'How are you?', 'All is well.'][i] }] }));
    return { status: 200, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ events }) };
  }
  // YouTube's own logging and ad endpoints, which ad blockers filter; the extension probes them.
  if (pathname === '/generate_204' || /^\/(youtubei\/v1\/log_event|pagead\/|api\/stats\/)/.test(pathname)) {
    return { status: 204, headers: {}, body: '' };
  }
  return { status: 404, headers: { 'content-type': 'text/plain' }, body: 'not found' };
}

// Makes the panel's closed shadow root reachable and replaces the folder picker with
// the page's private file system, so saving can be checked without a dialog.
export const testHooks = `
  const attach = Element.prototype.attachShadow;
  Element.prototype.attachShadow = function (init) { return attach.call(this, {...init, mode: 'open'}); };
  window.__folderPicks = 0;
  window.showDirectoryPicker = async () => { window.__folderPicks++; return navigator.storage.getDirectory(); };
`;
