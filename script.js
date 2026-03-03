  const RU_VOWELS = new Set('аеёиоуыьъэюя');
  const BE_VOWELS = new Set('аеёіоуыьъэюяў');
  let currentLang = 'ru';
  let lastResult = [];

  function getVowels() { return currentLang === 'be' ? BE_VOWELS : RU_VOWELS; }
  function isVowel(ch) { return getVowels().has(ch.toLowerCase()); }

  function setLang(lang) {
    currentLang = lang;
    document.getElementById('lang-ru').classList.toggle('active', lang === 'ru');
    document.getElementById('lang-be').classList.toggle('active', lang === 'be');
    document.getElementById('input').placeholder =
      lang === 'be' ? 'Увядзіце словы або тэкст...' : 'Введите слова или текст...';
    if (lastResult.length) renderResult(lastResult);
  }

  function splitWordToSyllables(word) {
    if (!word) return [word];
    const lower = word.toLowerCase();
    const vowelPositions = [];
    for (let i = 0; i < lower.length; i++) {
      if (isVowel(lower[i])) vowelPositions.push(i);
    }
    if (vowelPositions.length <= 1) return [word];
    const cuts = [];
    for (let v = 0; v < vowelPositions.length - 1; v++) {
      const v1 = vowelPositions[v];
      const v2 = vowelPositions[v + 1];
      const between = lower.slice(v1 + 1, v2);
      if (between.length === 0) {
        cuts.push(v1 + 1);
      } else if (between.length === 1) {
        const ch = between[0];
        if (ch === 'й' || ch === 'ь' || ch === 'ъ' || ch === 'ў') cuts.push(v1 + 2);
        else cuts.push(v1 + 1);
      } else {
        const softIdx = between.split('').findIndex(c => c === 'ь' || c === 'ъ');
        cuts.push(softIdx !== -1 ? v1 + 1 + softIdx + 1 : v1 + 2);
      }
    }
    const result = [];
    let prev = 0;
    for (const cut of cuts) { result.push(word.slice(prev, cut)); prev = cut; }
    result.push(word.slice(prev));
    return result;
  }

  function tokenize(text) {
    const tokens = [];
    const regex = /([а-яёА-ЯЁіІўЎa-zA-Z]+)|([^а-яёА-ЯЁіІўЎa-zA-Z]+)/g;
    let m;
    while ((m = regex.exec(text)) !== null) {
      if (m[1]) tokens.push({ type: 'word', value: m[1] });
      else tokens.push({ type: 'other', value: m[2] });
    }
    return tokens;
  }

  function process() {
    const raw = document.getElementById('input').value.trim();
    if (!raw) return;
    const results = tokenize(raw)
      .filter(t => t.type === 'word')
      .map(t => ({ original: t.value, syllables: splitWordToSyllables(t.value) }));
    lastResult = results;
    renderResult(results);
    const totalSyl = results.reduce((s, r) => s + r.syllables.length, 0);
    document.getElementById('stats').innerHTML =
      `<span class="stat">Слов: <strong>${results.length}</strong></span>
       <span class="stat">Слогов: <strong>${totalSyl}</strong></span>`;
    const maxSyl = Math.max(...results.map(r => r.syllables.length));
    const longest = results.find(r => r.syllables.length === maxSyl);
    document.getElementById('result-area').style.display = '';
  }

  function renderResult(results) {
    const el = document.getElementById('result-content');
    el.innerHTML = `<div class="words-view">${
      results.map(r => `<span class="word-chip">${
        r.syllables.map((s, i) =>
          i < r.syllables.length - 1
            ? `<span class="syllable">${esc(s)}</span><span class="sep">-</span>`
            : `<span class="syllable">${esc(s)}</span>`
        ).join('')
      }</span>`).join('')
    }</div>`;
  }

  function esc(s) { return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
  function copyText() {
    navigator.clipboard.writeText(lastResult.map(r => r.syllables.join('-')).join(' '))
      .then(() => notify('Скопировано'));
  }
  function clearAll() {
    document.getElementById('input').value = '';
    document.getElementById('result-area').style.display = 'none';
    lastResult = [];
  }
  function notify(msg) {
    const el = document.getElementById('notif');
    el.textContent = msg;
    el.classList.add('show');
    setTimeout(() => el.classList.remove('show'), 1800);
  }
  document.getElementById('input').addEventListener('keydown', e => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); process(); }
  });