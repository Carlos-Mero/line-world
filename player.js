'use strict';

const { beats, bpm, sections, waveform, duration } = MV_TIMELINE;
const $ = id => document.getElementById(id);
const audio = $('audio');
const frameMode = new URLSearchParams(location.search).has('render-frame');
if (frameMode) document.documentElement.classList.add('render-frame');
const backdrop = attachMVBackdrop($('stage'), MV_TIMELINE, frameMode);
const player = $('player');
const caption = $('caption');
const lyricList = $('lyrics');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const timeLabel = value => {
  const s = Math.max(0, Math.floor(value));
  return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
};
const cueStamp = value => timeLabel(value) + '.' + Math.floor((value + 0.00001) * 10) % 10;
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));

function lastAt(list, time, start) {
  let lo = 0;
  let hi = list.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (start(list[mid]) <= time) lo = mid + 1;
    else hi = mid;
  }
  return lo - 1;
}

// The picture edits retain their recorded timecodes. Subtitles use the
// consonant attacks, with up to half a beat to read a line during a rest.
function createLyricCues(score) {
  const result = score.map(cue => {
    const hits = cue.hits.map(([pos, t]) => [pos, cue.vocalOnsets?.[pos] ?? t]);
    const start = hits[0][1];
    const i = lastAt(beats, start, t => t);
    const beat = i < 0 || i + 1 >= beats.length ? cue.beat :
      i + 1 + (start - beats[i]) / (beats[i + 1] - beats[i]);
    return {...cue, hits, start, beat};
  });
  for (const [i, cue] of result.entries()) {
    const prev = result[i - 1];
    const legato = prev && score[i - 1].end === score[i].start;
    const freeFrom = legato ? (prev.vocalRelease ?? cue.start) : (prev?.end ?? 0);
    cue.showFrom = Math.min(cue.start, Math.max(cue.start - 30 / bpm, freeFrom));
    const section = sections[cue.section];
    if (prev && prev.section !== cue.section &&
        (sections[prev.section].en === 'Reprise' || ['Chorus', 'Final Chorus'].includes(section.en))) {
      cue.showFrom = Math.max(cue.showFrom, Math.min(cue.start, section.start));
    }
    if (legato) prev.end = cue.showFrom;
  }
  return result;
}
const cues = createLyricCues(MV_TIMELINE.cues);

let preview = true;
let captionsOn = true;
let following = true;
let activeCue = -1;
let activeSection = -1;
let lastCaption = -1;
let lastHit = -1;
let lastSecond = -1;
let lastBeat = -1;
let frameId = 0;
let hideTimer = 0;
let syllables = [];
let introMotion;
const rowButtons = [];
const chapterButtons = [];

// The same song frame has the same dot in the preview and every export.
let dotSeed = 19581018;
function dotRandom() {
  dotSeed = (Math.imul(dotSeed, 1664525) + 1013904223) >>> 0;
  return dotSeed / 4294967296;
}
function sampleDot() {
  const angle = dotRandom() * 2 * Math.PI;
  return {
    x: (50 + 51 * Math.cos(angle)) + '%',
    y: (50 + 43 * Math.sin(angle)) + '%',
    size: (0.92 + 0.16 * dotRandom()) + 'em',
    color: 'hsl(' + Math.floor(dotRandom() * 360) + ' 94% 67%)'
  };
}

const dotsByCue = cues.map(cue => cue.hits.map((hit, i) => {
  const end = cue.hits[i + 1]?.[1] ?? cue.end;
  const count = Math.max(1, Math.round((end - hit[1]) / 0.48));
  return Array.from({length: count}, sampleDot);
}));
// Repeated chorus takes use the same dot artwork for each syllable. The
// original hit times still determine when that singer reaches it.
const chorusDots = new Map();
for (const [i, cue] of cues.entries()) {
  const section = sections[cue.section].en;
  if (section !== 'Chorus' && section !== 'Reprise') continue;
  const key = section + '/' + cue.text;
  if (chorusDots.has(key)) dotsByCue[i] = chorusDots.get(key);
  else chorusDots.set(key, dotsByCue[i]);
}
let lastDot = null;

function buttonIcon(button, symbol, label, shortcut) {
  button.querySelector('use').setAttribute('href', '#i-' + symbol);
  button.setAttribute('aria-label', label);
  button.title = label + (shortcut ? '（' + shortcut + '）' : '');
}

function seekTo(value) {
  if (!Number.isFinite(value)) return;
  preview = false;
  audio.currentTime = clamp(value, 0, duration);
  render();
}

function togglePlay() {
  if (!audio.paused) {
    audio.pause();
    return;
  }
  if (audio.ended) seekTo(0);
  audio.play().catch(err => {
    if (err.name === 'AbortError') return;
    $('error').hidden = false;
    $('error').textContent = '无法播放音频，请确认 MP3 文件与网页位于同一目录。';
  });
}

function selectLine(index) {
  const i = clamp(index, 0, cues.length - 1);
  seekTo(cues[i].start);
}

function stepLine(delta) {
  const previous = lastAt(cues, audio.currentTime, c => c.start);
  selectLine(previous + delta);
}

function buildIndex() {
  for (const [s, section] of sections.entries()) {
    const heading = document.createElement('div');
    heading.className = 'group-name';
    heading.style.setProperty('--swatch', section.color);
    const en = document.createElement('small');
    en.textContent = section.en;
    heading.append(section.label, en);
    if (cues.some(cue => cue.section === s)) lyricList.append(heading);

    for (const [i, cue] of cues.entries()) {
      if (cue.section !== s) continue;
      const row = document.createElement('button');
      row.className = 'lyric-row';
      const stamp = document.createElement('span');
      stamp.className = 'stamp';
      stamp.textContent = cueStamp(cue.start);
      const words = document.createElement('span');
      words.className = 'lyric-words';
      words.textContent = cue.text;
      row.append(stamp, words);
      row.title = '定位到 ' + cueStamp(cue.start) + ' · 第 ' + cue.beat.toFixed(2) + ' 拍';
      row.addEventListener('click', () => selectLine(i));
      lyricList.append(row);
      rowButtons.push(row);
    }
    const chapter = document.createElement('button');
    chapter.className = 'chapter';
    chapter.textContent = section.short;
    chapter.style.setProperty('--swatch', section.color);
    chapter.title = section.label + ' · ' + timeLabel(section.start);
    chapter.setAttribute('aria-label', chapter.title);
    chapter.addEventListener('click', () => seekTo(section.start));
    $('chapters').append(chapter);
    chapterButtons.push(chapter);
  }
}

function scrollToLine(index) {
  if (index < 0) return;
  const row = rowButtons[index];
  const box = lyricList.getBoundingClientRect();
  const rect = row.getBoundingClientRect();
  if (rect.top >= box.top + 8 && rect.bottom <= box.bottom - 12) return;
  lyricList.scrollTo({ top: lyricList.scrollTop + rect.top - box.top - box.height * 0.3,
    behavior: audio.paused || reduceMotion.matches ? 'instant' : 'smooth' });
}

function setActiveCue(index) {
  if (index === activeCue) return;
  if (activeCue >= 0) {
    rowButtons[activeCue].classList.remove('selected');
    rowButtons[activeCue].removeAttribute('aria-current');
  }
  activeCue = index;
  if (index < 0) return;
  rowButtons[index].classList.add('selected');
  rowButtons[index].setAttribute('aria-current', 'true');
  if (following) scrollToLine(index);
}

function setCaption(index) {
  if (lastCaption === index) return;
  lastCaption = index;
  lastHit = -1;
  lastDot = null;
  syllables = [];
  caption.replaceChildren();
  if (index < 0) return;
  const cue = cues[index];
  const section = sections[cue.section];
  const palette = {
    Chorus: ['#ffcc74', '#b54888', '#ffa3e8'],
    'Final Chorus': ['#ffe58c', '#bd558d', '#95f9f0'],
    Rap: ['#8beedb', '#245ab8', '#ffcd78'],
    Bridge: ['#acceff', '#5c40bb', '#a5f3de'],
    Outro: ['#d5b4ff', '#6e45a6', '#b0f6df']
  }[section.en] || ['#ffa6dc', '#a13391', '#85edee'];
  ['--hot','--halo','--spark'].forEach((prop, i) => caption.style.setProperty(prop, palette[i]));

  introMotion = document.createElement('div');
  introMotion.className = 'caption-inner';
  introMotion.innerHTML = '<div class="cue-ribbon"><span class="ribbon-type"><b></b></span><i class="ribbon-line"></i></div><div class="caption-text"></div><i class="sparkle spark-a"></i><i class="sparkle spark-b"></i><div class="caption-swish"></div>';
  introMotion.querySelector('b').textContent = section.en.toUpperCase();
  const text = introMotion.querySelector('.caption-text');
  const split = cue.text.indexOf('，');
  let clause;
  for (const [i, hit] of cue.hits.entries()) {
    const pos = hit[0];
    if (i === 0 || (split >= 0 && pos > split && cue.hits[i - 1][0] <= split)) {
      clause = document.createElement('span');
      clause.className = 'clause';
      text.append(clause);
    }
    const token = document.createElement('span');
    token.className = 'syllable';
    // The time map uses offsets into the punctuated source. Clean the display
    // text only after locating the token and the original clause break.
    const end = cue.hits[i + 1]?.[0] ?? cue.text.length;
    const display = cue.text.slice(pos, end).replace(/\p{P}/gu, '');
    token.textContent = display.trimEnd();
    clause.append(token);
    if (end < cue.text.length && /\s$/u.test(display)) clause.append(' ');
    syllables.push(token);
  }
  caption.append(introMotion);
}

function paintDot(index, hit, time) {
  const cue = cues[index];
  const start = cue.hits[hit][1];
  const end = cue.hits[hit + 1]?.[1] ?? cue.end;
  const dots = dotsByCue[index][hit];
  const elapsed = clamp((time - start) / (end - start), 0, 1);
  const position = reduceMotion.matches ? 0.5 : elapsed * dots.length;
  const slot = Math.min(Math.floor(position), dots.length - 1);
  const dot = dots[slot];
  const style = syllables[hit].style;
  if (dot !== lastDot) {
    style.setProperty('--dot-x', dot.x);
    style.setProperty('--dot-y', dot.y);
    style.setProperty('--dot-size', dot.size);
    style.setProperty('--dot-color', dot.color);
    lastDot = dot;
  }
  const phase = position - slot;
  // A held note can last several beats. Its first accent should land on
  // the attack even when the first particle has a long lifetime.
  const rise = Math.min(.30, .035 * dots.length / (end - start));
  const initial = slot === 0 ? .55 : 0;
  const strength = reduceMotion.matches ? 1 : phase < rise
    ? initial + (1 - initial) * phase / rise
    : .5 + .5 * Math.cos(Math.PI * (phase - rise) / (1 - rise));
  style.setProperty('--dot-opacity', (0.74 * strength).toFixed(3));
  style.setProperty('--dot-scale', (0.65 + 0.35 * strength).toFixed(3));
}

function paintCaption(index, time, beat) {
  setCaption(captionsOn ? index : -1);
  if (!captionsOn || index < 0) return;
  const cue = cues[index];
  const current = preview ? -1 : lastAt(cue.hits, time, hit => hit[1]);
  if (current !== lastHit) {
    syllables.forEach((span, i) => {
      span.classList.toggle('lit', i < current);
      span.classList.toggle('singing', i === current);
    });
    lastHit = current;
  }
  if (current >= 0) paintDot(index, current, time);
  const moving = !preview && !reduceMotion.matches;
  const entrySpan = Math.min(.15, cue.start - cue.showFrom);
  const entry = moving && entrySpan > 0 ? clamp((time - cue.showFrom) / entrySpan, 0, 1) : 1;
  const tailSpan = cues[index + 1]?.showFrom === cue.end ? 0 :
    Math.min(.09, Math.max(0, cue.end - cue.hits.at(-1)[1] - .10));
  const tail = moving && tailSpan > 0 ? clamp((cue.end - time) / tailSpan, 0, 1) : 1;
  // The media clock drives the motion even after a seek or a pause.
  introMotion.style.transform = 'translate(' + (-0.95 * (1-entry)**2) + 'cqw,' + (0.6 * (1-entry)**2) + 'cqw)';
  introMotion.style.opacity = String(Math.min(.7 + .3 * entry, tail));
  const pulse = moving && beat >= 0 ? Math.max(0, 1 - (time - beats[beat]) / 0.19) : 0;
  caption.style.setProperty('--beat', pulse.toFixed(3));
}

function drawStage(time) {
  backdrop.draw(time);
  const before = lastAt(cues, time, c => c.showFrom);
  const index = before >= 0 && time < cues[before].end ? before : -1;
  const beat = lastAt(beats, time, b => b);
  paintCaption(index, time, beat);
  return {index: index >= 0 && time >= cues[index].start ? index : -1, beat};
}

function render() {
  if (frameMode) return;
  const time = audio.currentTime;
  const {index, beat} = drawStage(time);
  setActiveCue(preview ? 0 : index);
  if (beat !== lastBeat) {
    $('beat-readout').textContent = 'BEAT ' + (beat < 0 ? '—' : String(beat + 1).padStart(3, '0'));
    lastBeat = beat;
  }
  const s = Math.max(0, lastAt(sections, time, x => x.start));
  if (s !== activeSection) {
    if (activeSection >= 0) chapterButtons[activeSection].removeAttribute('aria-current');
    chapterButtons[s].setAttribute('aria-current','true');
    activeSection = s;
  }
  const pct = clamp(time / duration * 100, 0, 100) + '%';
  $('played').style.width = pct;
  $('wave-head').style.left = pct;
  const second = Math.floor(time);
  for (const range of [$('seek'), $('wave-seek')]) {
    range.value = time;
    if (second !== lastSecond) range.setAttribute('aria-valuetext', timeLabel(time));
  }
  if (second !== lastSecond) {
    $('elapsed').textContent = timeLabel(time);
    $('arr-time').firstChild.textContent = timeLabel(time) + ' ';
    lastSecond = second;
  }
}

function tick() {
  render();
  if (!audio.paused && !audio.ended) frameId = requestAnimationFrame(tick);
}

function drawWave() {
  const canvas = $('wave');
  const {ctx,w,h} = canvasContext(canvas);
  const count = Math.max(1, Math.floor(w / 3.3));
  const gap = 2;
  for (let s = 0; s < sections.length; s++) {
    const start = sections[s].start / duration * w;
    const end = (sections[s+1]?.start ?? duration) / duration * w;
    ctx.fillStyle = sections[s].color + '23';
    ctx.fillRect(start+1, 0, Math.max(0,end-start-gap), h);
  }
  for (let i = 0; i < count; i++) {
    const sec = i / count * duration;
    const s = lastAt(sections, sec, x => x.start);
    const next = sections[s+1]?.start ?? duration;
    if ((next-sec)/duration*w < gap) continue;
    const value = waveform[Math.floor(i / count * waveform.length)];
    const height = Math.max(2, value / 100 * (h-8));
    ctx.fillStyle = sections[s].color;
    ctx.fillRect(i*w/count, (h-height)/2, Math.max(1,w/count-1.2), height);
  }
}

function canvasContext(canvas) {
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(2.5, devicePixelRatio || 1);
  canvas.width = Math.max(1, Math.round(rect.width*dpr));
  canvas.height = Math.max(1, Math.round(rect.height*dpr));
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr,0,0,dpr,0,0);
  return {ctx,w:rect.width,h:rect.height};
}

// A projected torus mesh echoes the geometry in the song, outside the MV frame.
function drawWire() {
  const {ctx,w,h} = canvasContext($('wire'));
  if (w < 2) return;
  const scale = Math.min(w/4.1,h/2.35);
  const cx = w*.57, cy = h*.53;
  const project = (u,v) => {
    const r = 1.1 + .38*Math.cos(v);
    const x = r*Math.cos(u), y = r*Math.sin(u);
    const z = .43*Math.sin(v) + .15*Math.sin(2*u+.3);
    const a = y*.57-z*.82, depth = y*.82+z*.57;
    return [cx+scale*(.92*x+.4*a), cy+scale*(-.4*x+.92*a),depth];
  };
  // Paint far faces first so the near wall naturally hides the back of the mesh.
  const faces = [], nu = 54, nv = 18;
  for(let i=0;i<nu;i++) for(let j=0;j<nv;j++){
    const u=i*2*Math.PI/nu, v=j*2*Math.PI/nv;
    const polygon=[project(u,v),project(u+2*Math.PI/nu,v),project(u+2*Math.PI/nu,v+2*Math.PI/nv),project(u,v+2*Math.PI/nv)];
    faces.push({polygon,z:polygon.reduce((n,p)=>n+p[2],0)/4,u,v});
  }
  const orbit = (front) => {
    ctx.save(); ctx.translate(cx,cy);ctx.rotate(-.26);
    ctx.strokeStyle=front?'#c2abdf':'#cbc1e1';ctx.lineWidth=.85;
    ctx.beginPath();ctx.ellipse(0,0,scale*1.98,scale*.44,0,front?0:Math.PI,front?Math.PI:2*Math.PI);ctx.stroke();
    ctx.restore();
  };
  orbit(false);
  for (const {polygon,z,u,v} of faces.sort((a,b)=>a.z-b.z)) {
    const light = 89 + 6*Math.cos(v-.9) - 2*z;
    const hue = 257 + 10*Math.cos(u+.8);
    ctx.beginPath();ctx.moveTo(...polygon[0].slice(0,2));
    for (const point of polygon.slice(1)) ctx.lineTo(point[0],point[1]);
    ctx.closePath();ctx.fillStyle='hsl('+hue+' 69% '+light+'%)';ctx.fill();
    ctx.strokeStyle='hsla('+hue+' 49% '+(67-7*z)+'% / .8)';ctx.lineWidth=.62;ctx.stroke();
  }
  orbit(true);
  function star(x,y,r,color){
    ctx.beginPath();ctx.moveTo(x,y-r);ctx.quadraticCurveTo(x+1,y-1,x+r*.8,y);
    ctx.quadraticCurveTo(x+1,y+1,x,y+r);ctx.quadraticCurveTo(x-1,y+1,x-r*.8,y);
    ctx.quadraticCurveTo(x-1,y-1,x,y-r);ctx.fillStyle=color;ctx.fill();
  }
  star(cx-scale*1.47,cy-scale*.63,7.5,'#9c76df');
  star(cx+scale*1.45,cy+scale*.54,6,'#b79ae6');
  ctx.beginPath();ctx.arc(cx+scale*1.72,cy-scale*.66,3.2,0,2*Math.PI);ctx.fillStyle='#e4a5d8';ctx.fill();
}

function isFull() {
  return document.fullscreenElement === player || player.classList.contains('fullscreen-fallback');
}
function wakeControls() {
  clearTimeout(hideTimer);
  player.classList.remove('quiet');
  if (isFull() && !audio.paused) hideTimer = setTimeout(() => player.classList.add('quiet'), 1700);
}
function syncFull() {
  buttonIcon($('full'), 'expand', isFull() ? '退出全屏' : '全屏放映', 'F');
  wakeControls();
}
async function toggleFull() {
  if (document.fullscreenElement === player) await document.exitFullscreen();
  else if (player.classList.contains('fullscreen-fallback')) player.classList.remove('fullscreen-fallback');
  else {
    try { await player.requestFullscreen(); }
    catch { player.classList.add('fullscreen-fallback'); }
  }
  syncFull();
}

buildIndex();
$('tempo').textContent = bpm;
$('duration').textContent = timeLabel(duration);
$('play').onclick = togglePlay;
$('stage').onclick = togglePlay;
$('prev').onclick = () => stepLine(-1);
$('next').onclick = () => stepLine(1);
$('seek').oninput = e => seekTo(Number(e.target.value));
$('wave-seek').oninput = e => seekTo(Number(e.target.value));
$('follow').onclick = () => {
  following = !following;
  $('follow').setAttribute('aria-pressed', following);
  if (following) scrollToLine(activeCue);
};
$('cc').onclick = () => {
  captionsOn = !captionsOn;
  $('cc').setAttribute('aria-pressed', captionsOn);
  $('cc').classList.toggle('on', captionsOn);
  render();
};
$('mute').onclick = () => { audio.muted = !audio.muted; };
audio.addEventListener('volumechange', () => {
  buttonIcon($('mute'), audio.muted ? 'mute' : 'volume', audio.muted ? '取消静音' : '静音', 'M');
});
$('full').onclick = toggleFull;
document.addEventListener('fullscreenchange', syncFull);
for (const event of ['pointermove','pointerdown','focusin']) player.addEventListener(event, wakeControls);
for (const event of ['seeking','seeked','timeupdate','loadedmetadata','ended']) audio.addEventListener(event, render);
audio.addEventListener('play', () => {
  preview = false;
  buttonIcon($('play'), 'pause', '暂停', '空格');
  cancelAnimationFrame(frameId); tick(); wakeControls();
});
audio.addEventListener('pause', () => {
  buttonIcon($('play'), 'play', '播放', '空格');
  cancelAnimationFrame(frameId); render(); wakeControls();
});
audio.addEventListener('error', () => {
  $('error').textContent = '音频加载失败，请检查同目录下的《从一条线到一个世界.mp3》。';
  $('error').hidden = false;
});
document.addEventListener('keydown', e => {
  if (e.altKey || e.metaKey || e.ctrlKey || e.target.matches('input,textarea,select')) return;
  const key=e.key.toLowerCase();
  if (key === ' ' && !e.target.closest('button')) { e.preventDefault(); togglePlay(); }
  else if (key === 'enter' && e.target === $('stage')) { e.preventDefault(); togglePlay(); }
  else if (key === 'f') toggleFull();
  else if (key === 'm') $('mute').click();
  else if (key === 'c') $('cc').click();
  else if (key === 'escape' && player.classList.contains('fullscreen-fallback')) toggleFull();
  else if (key === 'arrowleft' || key === 'arrowright') {
    e.preventDefault(); seekTo(audio.currentTime + (key==='arrowright' ? 5 : -5));
  }
});
if (frameMode) {
  preview = false;
  window.mvExport = {
    async prepare() {
      const faces = await document.fonts.load('64px "Frame Caption"', '当');
      if (!faces.length) throw new Error('霞鹜文楷未加载');
      drawStage(0);
      const [chorus] = chorusPassages(MV_TIMELINE);
      const secondVerse = secondVerseRange(MV_TIMELINE);
      const rap = rapRange(MV_TIMELINE);
      const bridge = bridgeRange(MV_TIMELINE);
      const finale = finaleRange(MV_TIMELINE);
      const outro = outroRange(MV_TIMELINE);
      // A sung pickup can precede the picture cut. Adjacent export ranges
      // share that earlier boundary so the first syllable is included in full.
      const boundaries = new Map(sections.map((s, i) => {
        const first = cues.find(c => c.section === i);
        return [s.start, Math.min(s.start, first?.start ?? s.start)];
      }));
      const ranges = {full:[0,duration], intro:[0,sections[1].start], opening:[0,sections[2].start],
        chorus:[chorus.start,chorus.end], verse2:[secondVerse.start,secondVerse.end], rap:[rap.start,rap.end],
        bridge:[bridge.start,bridge.end], finale:[finale.start,finale.end], outro:[outro.leadIn,outro.end],
        credits:[outro.end,duration]};
      const meta = {device:backdrop.device, audio:audio.getAttribute('src')};
      for (const [name, [a, b]] of Object.entries(ranges)) {
        const start = boundaries.get(a) ?? a;
        meta[name + 'Start'] = start;
        meta[name] = (boundaries.get(b) ?? b) - start;
      }
      return meta;
    },
    frame: time => { drawStage(time); }
  };
} else {
  function followTimeLink() {
    const startAt = /^#t=(\d+(?:\.\d+)?)$/.exec(location.hash);
    if (startAt && audio.readyState >= 1) seekTo(Number(startAt[1]));
  }
  window.addEventListener('hashchange', followTimeLink);
  audio.addEventListener('loadedmetadata', followTimeLink, {once:true});
  followTimeLink();
  new ResizeObserver(drawWave).observe($('wave'));
  new ResizeObserver(drawWire).observe($('wire'));
  render();
}
