(() => {
  'use strict';

  // ---------- Idiomas y textos ----------
  // tl: código que entiende el traductor de YouTube. wiki: sección en el Wiktionary inglés.
  const LANGUAGES = {
    en: { name: 'English', tl: 'en', wiki: 'English' },
    zh: { name: '中文', tl: 'zh-Hans', wiki: 'Chinese' },
    hi: { name: 'हिन्दी', tl: 'hi', wiki: 'Hindi' },
    es: { name: 'Español', tl: 'es', wiki: 'Spanish' },
    fr: { name: 'Français', tl: 'fr', wiki: 'French' },
    ar: { name: 'العربية', tl: 'ar', wiki: 'Arabic' },
    pt: { name: 'Português', tl: 'pt', wiki: 'Portuguese' },
    de: { name: 'Deutsch', tl: 'de', wiki: 'German' },
  };
  const baseLang = code => (code || '').toLowerCase().split('-')[0];
  const langName = code => LANGUAGES[code]?.name || code;
  const browserLang = baseLang(navigator.language);

  const TEXT = {
    en: {
      toggle: 'Multilingual Subtitles on/off (Alt+G)', settings: 'Subtitle settings',
      first: 'Top language', second: 'Bottom language (Alt+E)', auto: 'Video language',
      size: 'Size', sizes: ['Small', 'Normal', 'Large', 'Very large'],
      place: 'Position', bottom: 'Bottom', top: 'Top', dict: 'Dictionary',
      off: 'Off', loading: 'Loading subtitles…', loadingSecond: 'loading',
      none: 'This video has no subtitles', noneIn: 'This video has no subtitles in',
      empty: 'The subtitles are empty', notLoaded: 'The video did not load',
      failed: 'YouTube did not deliver the subtitles', automatic: 'automatic',
      creator: 'from the creator', translated: 'translated', without: 'no',
    },
    es: {
      toggle: 'Encender o apagar Multilingual Subtitles (Alt+G)', settings: 'Ajustes de subtítulos',
      first: 'Idioma de arriba', second: 'Idioma de abajo (Alt+E)', auto: 'El del vídeo',
      size: 'Tamaño', sizes: ['Pequeño', 'Normal', 'Grande', 'Muy grande'],
      place: 'Posición', bottom: 'Abajo', top: 'Arriba', dict: 'Diccionario',
      off: 'Apagado', loading: 'Cargando subtítulos…', loadingSecond: 'cargando',
      none: 'Este vídeo no tiene subtítulos', noneIn: 'Este vídeo no tiene subtítulos en',
      empty: 'Los subtítulos están vacíos', notLoaded: 'El vídeo no ha cargado',
      failed: 'YouTube no ha entregado los subtítulos', automatic: 'automático',
      creator: 'del creador', translated: 'traducido', without: 'sin',
    },
  };
  const t = TEXT[browserLang] || TEXT.en;

  // ---------- Diccionarios ----------
  const WORDREFERENCE = new Set(['esen', 'enes', 'fren', 'enfr', 'deen', 'ende', 'pten', 'enpt',
    'esfr', 'fres', 'espt', 'ptes', 'dees', 'esde', 'zhen', 'enzh', 'aren', 'enar']);

  // Diccionarios útiles para un par de idiomas; el primero es el predeterminado.
  function dictionaries(from, to) {
    const list = {};
    if (from === 'de') list.dictcc = ['dict.cc (EN)', w => `https://www.dict.cc/?s=${w}`];
    const pair = WORDREFERENCE.has(from + to) ? from + to : from + 'en';
    if (WORDREFERENCE.has(pair)) {
      list.wordreference = [`WordReference (${pair.slice(2).toUpperCase()})`, w => `https://www.wordreference.com/${pair}/${w}`];
    }
    list.wiktionary = ['Wiktionary (EN)', w => `https://en.wiktionary.org/wiki/${w}#${LANGUAGES[from]?.wiki || ''}`];
    const target = LANGUAGES[to]?.tl === 'zh-Hans' ? 'zh-CN' : to;
    list.google = ['Google Translate', w => `https://translate.google.com/?sl=${from === 'zh' ? 'zh-CN' : from}&tl=${target}&text=${w}`];
    if (from === 'de') {
      list.pons = ['PONS (ES)', w => `https://es.pons.com/traducci%C3%B3n/alem%C3%A1n-espa%C3%B1ol/${w}`];
      list.duden = ['Duden (DE)', w => `https://www.duden.de/suchen/dudenonline/${w}`];
    }
    return list;
  }

  // ---------- Ajustes ----------
  const KEY = 'multilingual-subtitles';
  const settings = {
    on: true, first: 'auto', second: LANGUAGES[browserLang] ? browserLang : 'en',
    showFirst: true, showSecond: true, size: 24, place: 'bottom', dicts: {},
  };
  try {
    const old = JSON.parse(localStorage.getItem('german-mode')); // versiones 0.x
    if (old) {
      Object.assign(settings, {
        on: old.on, first: 'de', second: 'en', showFirst: old.de, showSecond: old.en,
        size: old.size, place: old.place || 'bottom', dicts: { de: old.dict },
      });
    }
    Object.assign(settings, JSON.parse(localStorage.getItem(KEY)));
  } catch { /* sin ajustes */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* lleno */ } };

  // ---------- Peticiones de subtítulos ----------
  // YouTube suele exigir un token que genera su reproductor. Guardamos la última petición de
  // subtítulos que hace él para cada vídeo y la reutilizamos.
  const requests = new Map();
  function noteUrl(raw) {
    try {
      const url = new URL(raw, location.origin);
      const id = url.searchParams.get('v');
      if (!url.pathname.endsWith('/timedtext') || !id) return;
      const old = requests.get(id);
      if (old?.searchParams.get('pot') && !url.searchParams.get('pot')) return;
      requests.set(id, url);
      // Si ya nos habíamos rendido, ahora sí se puede.
      if (!old && failed && id === videoId) load();
    } catch { /* no es una URL */ }
  }
  // Segunda vía: el propio navegador informa de cada petición, aunque otra extensión
  // haya anulado las intercepciones de abajo.
  try {
    new PerformanceObserver(list => list.getEntries().forEach(entry => {
      if (entry.name.includes('timedtext')) noteUrl(entry.name);
    })).observe({ type: 'resource', buffered: true });
  } catch { /* no disponible */ }
  const nativeFetch = window.fetch;
  window.fetch = function (input) {
    noteUrl(input instanceof Request ? input.url : input);
    return nativeFetch.apply(this, arguments);
  };
  const nativeOpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (method, url) {
    noteUrl(url);
    return nativeOpen.apply(this, arguments);
  };

  // ---------- Descarga y montaje de frases ----------
  const sleep = ms => new Promise(done => setTimeout(done, ms));
  const getPlayer = () => document.getElementById('movie_player');

  const getCaptions = player => player.getPlayerResponse?.()?.captions?.playerCaptionsTracklistRenderer;

  // Mejor pista en un idioma: la del creador antes que la automática.
  const findTrack = (tracks, lang) => tracks.find(x => baseLang(x.languageCode) === lang && x.kind !== 'asr')
    || tracks.find(x => baseLang(x.languageCode) === lang);

  // Idioma del audio que suena; vacío si el vídeo solo tiene una pista.
  const audioLang = player => baseLang(player.getAudioTrack?.()?.getLanguageInfo?.()?.id?.split('.')[0]);

  function firstTrack(player, captions) {
    const tracks = captions?.captionTracks || [];
    if (settings.first !== 'auto') return findTrack(tracks, settings.first);
    // Con doblajes hay varias pistas automáticas: manda el audio que se oye.
    const heard = findTrack(tracks, audioLang(player));
    if (heard) return heard;
    const spoken = tracks.find(x => x.kind === 'asr');
    return spoken ? findTrack(tracks, baseLang(spoken.languageCode))
      : tracks[captions?.audioTracks?.[0]?.defaultCaptionTrackIndex ?? 0] || tracks[0];
  }

  // Espera a que el reproductor pida subtítulos, provocándolo si hace falta. Puede devolver null.
  async function getRequest(player, id, track, stillCurrent) {
    if (requests.has(id)) return requests.get(id);
    const wasOn = player.querySelector('.ytp-subtitles-button')?.getAttribute('aria-pressed') === 'true';
    let touched = false;
    for (let i = 0; i < 40 && stillCurrent() && !requests.has(id); i++) {
      // Durante un anuncio el reproductor no pide los subtítulos del vídeo.
      if (player.classList.contains('ad-showing')) i = -1;
      else if (i % 14 === 0) {
        touched = true;
        player.loadModule?.('captions');
        player.setOption?.('captions', 'track', {});
        player.setOption?.('captions', 'track', { languageCode: track.languageCode, kind: track.kind });
      }
      await sleep(250);
      for (const entry of performance.getEntriesByType('resource')) {
        if (entry.name.includes('/timedtext')) noteUrl(entry.name);
      }
    }
    if (touched && !wasOn && stillCurrent()) player.setOption?.('captions', 'track', {});
    return requests.get(id) || null;
  }

  // Formas de pedir una pista, de la más fiable a la menos.
  function trackUrls(track, request, translateTo) {
    const base = new URL(track.baseUrl, location.origin);
    const urls = [];
    if (request) {
      const signed = new URL(base);
      for (const [name, value] of request.searchParams) {
        if (/^(pot|potc|c|cver|cplayer|cbr|cbrver|cos|cosver|cplatform|xorb|xobt|xovt)$/.test(name)) {
          signed.searchParams.set(name, value);
        }
      }
      const copy = new URL(request);
      for (const name of ['lang', 'kind', 'name', 'variant']) {
        const value = base.searchParams.get(name);
        if (value) copy.searchParams.set(name, value); else copy.searchParams.delete(name);
      }
      urls.push(signed, copy);
    }
    urls.push(base);
    for (const url of urls) {
      url.searchParams.set('fmt', 'json3');
      if (translateTo) url.searchParams.set('tlang', translateTo); else url.searchParams.delete('tlang');
    }
    return urls;
  }

  async function download(track, request, translateTo) {
    const problems = [];
    for (const url of trackUrls(track, request, translateTo)) {
      try {
        const response = await nativeFetch(url, { credentials: 'include' });
        const body = await response.text();
        if (!response.ok) problems.push(response.status);
        else if (!body) problems.push('empty');
        else return parse(JSON.parse(body));
      } catch (error) { problems.push(error.name); }
    }
    const seen = !request ? 'no request' : request.searchParams.get('pot') ? 'token' : 'no token';
    throw new Error(`${t.failed} (${seen}: ${problems.join(', ')})`);
  }

  // El chino y el japonés no separan palabras con espacios: se tratan carácter a carácter.
  const CJK = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\u3000-\u303f\uff00-\uffef]/u;
  const tokenize = text => text.split(/\s+/).filter(Boolean)
    .flatMap(token => CJK.test(token) ? token.match(/[\p{Script=Latin}\d]+|./gu) : [token]);
  const glue = tokens => tokens.reduce((text, token) => {
    const tight = !text || (CJK.test(text.at(-1)) && CJK.test(token[0]));
    return text + (tight ? '' : ' ') + token;
  }, '');
  // Ancho aproximado: un carácter chino ocupa como dos latinos.
  const width = text => { let n = 0; for (const char of text) n += CJK.test(char) ? 2 : 1; return n; };

  function parse(json) {
    const cues = [];
    for (const event of json.events || []) {
      if (!event.segs || event.aAppend) continue;
      const text = event.segs.map(seg => seg.utf8 || '').join('').replace(/\s+/g, ' ').trim();
      if (!text || /^\[[^\]]*\]$/.test(text)) continue;
      cues.push({
        start: event.tStartMs, end: event.tStartMs + (event.dDurationMs || 2000), text,
        // Los automáticos traen la hora de cada palabra.
        segs: event.segs.length > 1 ? event.segs : null,
      });
    }
    cues.sort((a, b) => a.start - b.start);
    // En los automáticos cada línea se solapa con la siguiente.
    cues.forEach((cue, i) => { if (cues[i + 1]) cue.end = Math.min(cue.end, cues[i + 1].start); });
    return cues.filter(cue => cue.end > cue.start);
  }

  // Palabras con su hora de inicio: la real si viene, si no la estimada por su posición en la línea.
  function toWords(cues) {
    const words = [];
    for (const cue of cues) {
      let parts;
      if (cue.segs) {
        parts = cue.segs.flatMap(s => tokenize(s.utf8 || '')
          .map(text => ({ text, start: cue.start + (s.tOffsetMs || 0) })));
      } else {
        const tokens = tokenize(cue.text), total = width(cue.text);
        let done = 0;
        parts = tokens.map(text => {
          const start = cue.start + (cue.end - cue.start) * Math.min(1, done / total);
          done += width(text) + (CJK.test(text) ? 0 : 1);
          return { text, start };
        });
      }
      parts.forEach((word, i) => { word.end = Math.max(word.start, parts[i + 1]?.start ?? cue.end); });
      words.push(...parts);
    }
    return words;
  }

  const makeCue = words => ({
    start: words[0].start, end: words.at(-1).end, words, text: glue(words.map(w => w.text)),
  });

  const SENTENCE_END = /[.!?…。！？؟।]["”“»」』]?$/;
  function toSentences(cues) {
    const sentences = [];
    let words = [];
    const flush = () => { if (words.length) sentences.push(makeCue(words)); words = []; };
    for (const word of toWords(cues)) {
      if (words.length && word.start - words.at(-1).end > 1500) flush();
      // El traductor de YouTube a veces deja la puntuación suelta: "now ?"
      if (words.length && /^[.,!?…;:。！？，、；：؟،।]+$/.test(word.text)) {
        const last = words.at(-1);
        words[words.length - 1] = { ...last, text: last.text + word.text, end: word.end };
      } else words.push(word);
      const text = words.at(-1).text;
      const abbreviation = /^(\d+|\p{Script=Latin}|z\.B|d\.h|u\.a|bzw|ca|usw|Dr|Dra|Mr|Mrs|Ms|Mme|Sr|Sra|Nr|St|e\.g|i\.e|p\.ej)\.$/u.test(text);
      if (SENTENCE_END.test(text) && !abbreviation) flush();
    }
    flush();
    return sentences;
  }

  // Sin puntuación no hay frases que separar.
  const hasSentences = list => list.filter(s => SENTENCE_END.test(s.text)).length > list.length / 2
    && list.reduce((n, s) => n + width(s.text), 0) / list.length < 200;

  // Empareja las frases de los dos idiomas en orden, permitiendo que una equivalga a dos.
  function align(first, second) {
    const BAND = 40, MOVES = [[1, 1], [1, 2], [2, 1], [2, 2], [1, 0], [0, 1]];
    const rows = Array.from({ length: first.length + 1 }, () => new Map());
    rows[0].set(0, { cost: 0 });
    let near = 0;
    for (let i = 0; i <= first.length; i++) {
      const time = first[Math.min(i, first.length - 1)].start;
      while (near < second.length && second[near].start < time) near++;
      const from = i === 0 ? 0 : Math.max(0, near - BAND);
      const to = i === first.length ? second.length : Math.min(second.length, near + BAND);
      for (let j = from; j <= to; j++) {
        const here = rows[i].get(j);
        if (!here) continue;
        for (const [a, b] of MOVES) {
          if (i + a > first.length || j + b > second.length) continue;
          let cost = 5;
          if (a && b) {
            const g = first.slice(i, i + a), e = second.slice(j, j + b);
            const size = list => list.reduce((n, s) => n + width(s.text), 0);
            cost = Math.min(9, (Math.abs(g[0].start - e[0].start) + Math.abs(g.at(-1).end - e.at(-1).end)) / 1000)
              + Math.abs(Math.log(size(g) / size(e))) + 1.5 * (a + b - 2);
          }
          const old = rows[i + a].get(j + b);
          if (!old || here.cost + cost < old.cost) rows[i + a].set(j + b, { cost: here.cost + cost, a, b });
        }
      }
    }
    if (!rows[first.length].has(second.length)) return null;
    const pairs = [];
    let loose = []; // frases del segundo idioma sin pareja: se añaden a la anterior
    for (let i = first.length, j = second.length; i || j;) {
      const { a, b } = rows[i].get(j);
      const texts = second.slice(j - b, j).map(s => s.text);
      if (a) {
        const cue = makeCue(first.slice(i - a, i).flatMap(s => s.words));
        cue.second = glue([...texts, ...loose]);
        loose = [];
        pairs.push(cue);
      } else loose.unshift(...texts);
      i -= a; j -= b;
    }
    if (loose.length) pairs.at(-1).second = glue([...loose, pairs.at(-1).second].filter(Boolean));
    return pairs.reverse();
  }

  // Corta un texto en n partes parecidas, mejor en una coma. Devuelve los índices de corte.
  function cutPoints(words, n) {
    const ends = [];
    let length = 0;
    for (const word of words) ends.push(length += width(word) + 1);
    const cuts = [0];
    for (let k = 1; k < n; k++) {
      let best = null, bestScore = Infinity;
      for (let i = cuts.at(-1) + 1; i < words.length; i++) {
        const score = Math.abs(ends[i - 1] / length - k / n) - (/[,;:，、；：،]$/.test(words[i - 1]) ? 0.12 : 0);
        if (score < bestScore) { best = i; bestScore = score; }
      }
      cuts.push(best ?? words.length);
    }
    return [...cuts, words.length];
  }

  const LONG = 130, SHORT = 90;
  function fitToScreen(sentences) {
    const pieces = sentences.flatMap(cue => {
      const n = Math.min(Math.ceil(width(cue.text) / LONG), cue.words.length);
      if (n < 2) return [cue];
      const second = tokenize(cue.second || '');
      const a = cutPoints(cue.words.map(w => w.text), n), b = cutPoints(second, n);
      return Array.from({ length: n }, (_, k) => cue.words.slice(a[k], a[k + 1]).length && {
        ...makeCue(cue.words.slice(a[k], a[k + 1])), second: glue(second.slice(b[k], b[k + 1])),
      }).filter(Boolean);
    });
    const result = [];
    for (const cue of pieces) {
      const last = result.at(-1);
      if (last && cue.start - last.end < 700 && width(last.text) + width(cue.text) < SHORT) {
        last.text = glue([last.text, cue.text]);
        last.second = glue([last.second, cue.second].filter(Boolean));
        last.end = cue.end;
      } else result.push({ ...cue });
    }
    return result;
  }

  // Los automáticos sin puntuación vienen en trozos muy cortos: se juntan hasta un tamaño legible.
  function mergeShort(cues) {
    const merged = [];
    for (const cue of cues) {
      const last = merged.at(-1);
      if (last && cue.start - last.end < 700 && width(last.text) + width(cue.text) < SHORT) {
        last.text = glue([last.text, cue.text]); last.end = cue.end;
      } else merged.push({ ...cue });
    }
    return merged;
  }

  function addSecond(cues, second) {
    return cues.map(cue => {
      let best = null, bestOverlap = 0;
      const lines = [];
      for (const line of second) {
        const overlap = Math.min(cue.end, line.end) - Math.max(cue.start, line.start);
        if (overlap <= 0) continue;
        if (overlap > bestOverlap) { best = line; bestOverlap = overlap; }
        if (overlap >= 0.5 * Math.min(cue.end - cue.start, line.end - line.start)) lines.push(line.text);
      }
      return { ...cue, second: lines.length ? glue(lines) : best?.text || '' };
    });
  }

  // Une los dos idiomas por frases enteras; sin puntuación, conserva los cortes originales.
  function build(first, second, auto) {
    if (!first.length) return [];
    const a = toSentences(first), b = second?.length ? toSentences(second) : null;
    if (hasSentences(a) && (!b || hasSentences(b))) {
      const pairs = b ? align(a, b) : a;
      if (pairs) return fitToScreen(pairs);
    }
    const lines = auto ? mergeShort(first) : first;
    return second ? addSecond(lines, second) : lines;
  }

  // ---------- Estado del vídeo ----------
  let videoId = null, audio = '', cues = [], status = '', run = 0, shown = null, failed = false, lang = 'en';

  function setStatus(text) { status = text; if (ui) ui.status.textContent = text; }

  async function load() {
    const mine = ++run;
    const current = () => mine === run;
    cues = []; shown = null; failed = false;
    const player = getPlayer();
    if (!settings.on || !videoId || !player) return setStatus(t.off);
    setStatus(t.loading);
    try {
      const id = videoId;
      for (let i = 0; i < 50 && player.getPlayerResponse?.()?.videoDetails?.videoId !== id; i++) {
        await sleep(200);
        if (!current()) return;
      }
      if (player.getPlayerResponse?.()?.videoDetails?.videoId !== id) throw new Error(t.notLoaded);
      const captions = getCaptions(player);
      const track = firstTrack(player, captions);
      if (!track) return setStatus(settings.first === 'auto' ? t.none : `${t.noneIn} ${langName(settings.first)}`);
      lang = baseLang(track.languageCode);
      refresh();

      const request = await getRequest(player, id, track, current);
      if (!current()) return;
      const parsed = await download(track, request);
      if (!current()) return;
      const auto = track.kind === 'asr';
      cues = build(parsed, null, auto);
      if (!cues.length) return setStatus(t.empty);
      const source = `${langName(lang)} ${auto ? t.automatic : t.creator}`;
      const other = settings.second;
      if (other === lang) return setStatus(source);
      setStatus(`${source} · ${t.loadingSecond} ${langName(other)}…`);

      const human = captions.captionTracks.find(x => baseLang(x.languageCode) === other && x.kind !== 'asr');
      try {
        const second = human ? await download(human, request) : await download(track, request, LANGUAGES[other].tl);
        if (!current()) return;
        cues = build(parsed, second, auto);
        shown = null;
        setStatus(`${source} · ${langName(other)} ${human ? t.creator : t.translated}`);
      } catch (error) {
        if (current()) setStatus(`${source} · ${t.without} ${langName(other)}: ${error.message}`);
      }
    } catch (error) {
      if (current()) { failed = true; setStatus(`Error: ${error.message}`); }
    }
  }

  // ---------- Interfaz ----------
  let ui = null;

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  const svgNode = (tag, attributes, text) => {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
    if (text) node.textContent = text;
    return node;
  };

  // El mismo dibujo que icons/icon.svg.
  const BURST = '64,5 75,28 94,19 93,40 121,39 105,58 118,71 99,79 110,102 86,96 80,116 64,100 46,121 42,96 22,99 29,79 3,72 23,58 14,42 35,40 32,16 53,28';
  function buildIcon() {
    const svg = svgNode('svg', { viewBox: '0 0 128 128', 'aria-hidden': 'true' });
    svg.append(
      svgNode('polygon', { class: 'mls-burst', points: BURST }),
      svgNode('text', { class: 'mls-sub', x: 64, y: 78, 'text-anchor': 'middle' }, 'SUB'),
      svgNode('line', { class: 'mls-slash', x1: 18, y1: 110, x2: 110, y2: 18 }),
    );
    return svg;
  }

  function currentDictionary() {
    const list = dictionaries(lang, settings.second === lang ? browserLang : settings.second);
    const chosen = settings.dicts[lang];
    return { list, key: list[chosen] ? chosen : Object.keys(list)[0] };
  }

  function openDictionary(word) {
    getPlayer()?.querySelector('video')?.pause();
    // En francés "l'eau" se busca como "eau".
    const clean = lang === 'fr' ? word.replace(/^(?:[ldjmtsnc]|qu)['’]/i, '') : word;
    const { list, key } = currentDictionary();
    window.open(list[key][1](encodeURIComponent(clean)), 'multilingual-subtitles-dict', 'popup,width=900,height=750');
  }

  function buildUi(player) {
    const subs = el('div', 'mls-subs');
    const first = el('div', 'mls-line mls-first');
    const second = el('div', 'mls-line mls-second');
    first.dir = second.dir = 'auto';
    subs.append(first, second);

    const panel = el('div', 'mls-panel');
    panel.hidden = true;
    const inputs = {};
    const row = (label, name, options, checkName) => {
      const line = el('div', 'mls-row');
      const caption = el('label', '', checkName ? '' : label);
      if (checkName) {
        const box = inputs[checkName] = el('input');
        box.type = 'checkbox';
        box.addEventListener('change', () => change(checkName, box.checked));
        caption.append(box, label);
      }
      const select = inputs[name] = el('select');
      select.setAttribute('aria-label', label);
      fill(select, options);
      select.addEventListener('change', () => change(name, name === 'size' ? Number(select.value) : select.value));
      line.append(caption, select);
      panel.append(line);
    };
    const languages = Object.entries(LANGUAGES).map(([code, { name }]) => [code, name]);
    row(t.first, 'first', [['auto', t.auto], ...languages], 'showFirst');
    row(t.second, 'second', languages, 'showSecond');
    row(t.size, 'size', [18, 24, 30, 38].map((size, i) => [size, t.sizes[i]]));
    row(t.place, 'place', [['bottom', t.bottom], ['top', t.top]]);
    row(t.dict, 'dict', []);
    const statusLine = el('div', 'mls-status', status);
    panel.append(statusLine);

    // Botón SUB: enciende y apaga. La flecha de al lado abre los ajustes.
    const controls = el('div', 'mls-controls');
    const power = el('button', 'mls-power');
    power.title = t.toggle;
    power.setAttribute('aria-label', t.toggle);
    power.append(buildIcon());
    power.addEventListener('click', () => change('on', !settings.on));
    const more = el('button', 'mls-more', '▾');
    more.title = t.settings;
    more.setAttribute('aria-label', t.settings);
    more.addEventListener('click', () => { panel.hidden = !panel.hidden; });
    controls.append(power, more);

    // Que los clics y teclas en lo nuestro no pausen el vídeo ni activen atajos de YouTube.
    for (const node of [subs, panel, controls]) {
      for (const type of ['click', 'dblclick', 'mousedown', 'mouseup', 'pointerdown', 'keydown']) {
        node.addEventListener(type, event => { if (!event.altKey) event.stopPropagation(); });
      }
    }
    first.addEventListener('click', event => {
      const word = event.target.closest('.mls-word');
      if (word && getSelection().isCollapsed) openDictionary(word.textContent);
    });

    player.append(subs, panel);
    ui = { player, subs, first, second, panel, controls, power, inputs, status: statusLine };
    refresh();
  }

  function fill(select, options) {
    select.replaceChildren(...options.map(([value, text]) => {
      const option = el('option', '', text);
      option.value = value;
      return option;
    }));
  }

  function refresh() {
    if (!ui) return;
    const { list, key } = currentDictionary();
    fill(ui.inputs.dict, Object.entries(list).map(([id, [name]]) => [id, name]));
    for (const [name, input] of Object.entries(ui.inputs)) {
      if (input.type === 'checkbox') input.checked = settings[name];
      else input.value = name === 'dict' ? key : settings[name];
    }
    ui.power.setAttribute('aria-pressed', String(settings.on));
    ui.first.lang = lang;
    ui.second.lang = settings.second;
    ui.subs.classList.toggle('mls-top', settings.place === 'top');
    ui.subs.style.setProperty('--mls-size', `${settings.size}px`);
    shown = null;
  }

  function change(name, value) {
    if (name === 'dict') settings.dicts[lang] = value;
    else settings[name] = value;
    save();
    refresh();
    if (['on', 'first', 'second'].includes(name)) load();
    render();
  }

  // Trozos de texto; los que son palabras se pueden pulsar.
  function splitWords(text) {
    if (CJK.test(text) && Intl.Segmenter) {
      return [...new Intl.Segmenter(lang, { granularity: 'word' }).segment(text)]
        .map(part => [part.segment, part.isWordLike]);
    }
    return text.split(/(\p{L}[\p{L}\p{M}\u200c\u200d'’-]*)/u).map((part, i) => [part, i % 2 === 1]);
  }

  function render() {
    if (!ui) return;
    const active = settings.on && cues.length > 0;
    ui.player.classList.toggle('mls-active', active);
    const time = (ui.player.querySelector('video')?.currentTime || 0) * 1000;
    let cue = null;
    if (active) {
      const i = cues.findLastIndex(c => c.start <= time);
      // Se mantiene un momento en los silencios para que no parpadee.
      if (i >= 0 && time < Math.min(cues[i].end + 1000, cues[i + 1]?.start ?? Infinity)) cue = cues[i];
    }
    if (shown && shown.cue === cue) return;
    shown = { cue };
    ui.first.replaceChildren(...(cue && settings.showFirst ? splitWords(cue.text) : [])
      .map(([part, isWord]) => isWord ? el('span', 'mls-word', part) : part));
    // El traductor de YouTube escribe "it 's" y "ca n't".
    ui.second.textContent = settings.showSecond
      ? (cue?.second || '').replace(/ (n't|'(?:s|re|ve|ll|m|d))\b/g, '$1') : '';
  }

  document.addEventListener('keydown', event => {
    if (!event.altKey || event.ctrlKey || event.metaKey || location.pathname !== '/watch') return;
    const name = { KeyG: 'on', KeyE: 'showSecond' }[event.code];
    if (!name) return;
    event.preventDefault();
    event.stopPropagation();
    change(name, !settings[name]);
  }, true);

  // YouTube cambia de vídeo sin recargar la página, así que se comprueba continuamente.
  setInterval(() => {
    const id = location.pathname === '/watch' ? new URLSearchParams(location.search).get('v') : null;
    const player = getPlayer();
    if (player && ui?.player !== player) buildUi(player);
    if (ui && !ui.controls.isConnected) player?.querySelector('.ytp-right-controls')?.prepend(ui.controls);
    if (id !== videoId && (player || !id)) { videoId = id; load(); }
    // Si se cambia la pista de audio, los subtítulos la siguen.
    if (id && player && !player.classList.contains('ad-showing')) {
      const now = audioLang(player);
      if (now !== audio) { audio = now; if (settings.first === 'auto') load(); }
    }
    render();
  }, 100);
})();
