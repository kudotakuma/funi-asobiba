/* Android の橋（window.Voice）が無い所（iPad の Safari など）で、同じ形の口を作る。使うのは端末に入っている声だけ */
'use strict';
if (!window.Voice && window.speechSynthesis) (() => {
  const Y = window.speechSynthesis, WOMAN = /samantha|karen|moira|tessa|kate|serena|susan|allison|ava|zoe|nicky|martha|catherine|victoria/i, MAN = /daniel|aaron|arthur|gordon|rishi|oliver|tom\b|alex|nathan|evan/i, ODD = /bad news|good news|bells|boing|bubbles|cellos|jester|organ|superstar|trinoids|whisper|wobble|zarvox|albert|fred|junior|kathy|ralph|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley|bahh|[^\x20-\x7e]/i;
  let list = [], seen = false, cur = null; const tell = (id, k) => { if (window.onVoice) window.onVoice(id, k); };
  /* 通信の要る声（localService が false）は使わない。アメリカの声を先に */
  function load() { const a = Y.getVoices(); if (!a.length) return; seen = true; const en = a.filter(v => /^en/i.test(v.lang) && v.localService !== false), ok = en.filter(v => !ODD.test(v.name)), rank = v => (/US/i.test(v.lang) ? 0 : /GB|AU/i.test(v.lang) ? 1 : 2) + (WOMAN.test(v.name) || MAN.test(v.name) ? 0 : 3); list = (ok.length ? ok : en).sort((x, y) => rank(x) - rank(y)).slice(0, 8); tell('', 'voices'); }
  if (Y.addEventListener) Y.addEventListener('voiceschanged', load); else Y.onvoiceschanged = load; load(); for (const t of [300, 1200, 3000]) setTimeout(() => { if (!seen) load(); if (t === 3000) seen = true; }, t);
  /* 音は、最初に指が触れた時に開く（iPad の決まり） */
  const wake = () => { removeEventListener('pointerup', wake, true); try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; Y.speak(u); } catch (e) { /* 声が無くても遊べる */ } }; addEventListener('pointerup', wake, true);
  window.Voice = {
    web: true, count: () => list.length || (seen ? 0 : -1), names: () => 'web|' + list.map(v => v.name.replace(/\s+/g, '_') + (WOMAN.test(v.name) ? '-female' : MAN.test(v.name) ? '-male' : '')).join(' '),
    say(id, text, who, rate, pitch) { if (!list.length) return false; const u = new SpeechSynthesisUtterance(text), v = list[Math.min(who, list.length - 1)]; u.voice = v; u.lang = v.lang; u.rate = rate; u.pitch = pitch; const me = cur = { id, u }; u.onstart = () => tell(id, 'start'); u.onend = () => tell(id, 'done'); u.onerror = () => { if (cur === me) tell(id, 'error'); }; if (Y.paused) Y.resume(); Y.speak(u); return true; },
    hush() { cur = null; if (Y.speaking || Y.pending) Y.cancel(); }, settings() { alert('iPad の「設定」→「アクセシビリティ」→「読み上げコンテンツ」→「声」→「英語」で、声を足せます。'); }, save: () => false
  };
})();
