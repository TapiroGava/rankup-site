// RankUp landing page. No libraries, no cookies. Two things leave the browser (privacy.html): anonymous visit counts and, if sent, the e-mail.
'use strict';

/** The app's App Store address. Empty = "Coming soon"; once filled in, every status becomes a download link. */
const APP_STORE_URL = '';

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const number = (value) => value.toLocaleString('en-US');
const press = (buttons, chosen) => buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === chosen)));

// ---- The game's own rules (GymRank/Domain/Rules: LevelCurve, RankRules, GRLevelBand) and the example athlete's XP.

const RANKS = [
  ['Iron', 'iron_1', 1], ['Bronze', 'bronze_1', 4], ['Silver', 'silver_1', 7], ['Gold', 'gold_1', 10],
  ['Platinum', 'platinum_1', 16], ['Diamond', 'diamond_1', 22], ['Master', 'master', 30], ['Legend', 'legend', 40],
];
const BANDS = [1, 5, 10, 15, 20];
const BAND_TEXT = ['#53D1FA', '#9B94F6', '#FBD85A', '#DE84EE', '#FF5A52'];
const RAMP = [['#7FDBFB', '#27C7F9'], ['#AAA5FA', '#8C84F3'], ['#FBDF6F', '#FBD246'], ['#EE99F8', '#CF70E4'], ['#F02D2C', '#C41E1E']];
const MAX_XP = 262400;
const MUSCLES = {
  upperBack: ['Upper back', 26300], lats: ['Lats', 29400], chest: ['Chest', 31200], lowerBack: ['Lower back', 16700],
  obliques: ['Obliques', 15900], abs: ['Abs', 27800], glutes: ['Glutes', 23500], sideDelts: ['Side delts', 19800],
  frontDelts: ['Front delts', 22400], rearDelts: ['Rear delts', 12900], biceps: ['Biceps', 24100], triceps: ['Triceps', 21600],
  forearms: ['Forearms', 11300], quads: ['Quadriceps', 34600], hamstrings: ['Hamstrings', 18900], calves: ['Calves', 10400],
};
const band = (level) => BANDS.findLastIndex((from) => level >= from);
const muscleLevel = (muscle, athleteXP) => 1 + Math.floor(Math.sqrt((MUSCLES[muscle][1] * athleteXP) / MAX_XP / 40));

// ---- The character: the app's traced points, smoothed the same way (Catmull-Rom, AnatomyGeometry.smoothPath).

const state = { level: 36, side: 'front', character: 'colossus', picked: 'biceps' };
const characters = {};

function smooth(flat) {
  const n = flat.length / 2;
  const at = (i) => { const k = ((i % n) + n) % n; return [flat[2 * k], flat[2 * k + 1]]; };
  const f = (v) => v.toFixed(2);
  let d = `M${flat[0]} ${flat[1]}`;
  for (let i = 0; i < n; i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${c[0]} ${c[1]}`;
  }
  return `${d}Z`;
}

const gradient = (id, [top, bottom]) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient>`;
const DEFS = `<defs><filter id="blur" x="-20%" y="-10%" width="140%" height="120%"><feGaussianBlur stdDeviation="4"/></filter>${
  gradient('body', ['#F8F8FC', '#E4E4EF'])}${gradient('hair', ['#D0CFE1', '#BDBCD0'])}${RAMP.map((c, i) => gradient(`b${i}`, c)).join('')}</defs>`;

async function drawCharacter() {
  const { character, side } = state;
  characters[character] ??= fetch(`assets/character_${character}.json`).then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))));
  let shapes;
  try { shapes = (await characters[character])[side]; } catch { delete characters[character]; return; }
  if (character !== state.character || side !== state.side) return;
  const paths = (kinds) => shapes.filter((s) => kinds.includes(s.k)).map((s) => smooth(s.p)).join('');
  const body = paths(['silhouette', 'hole']);
  const muscles = Object.keys(MUSCLES).filter((m) => shapes.some((s) => s.k === m)).map((m) =>
    `<g class="m" data-m="${m}">${shapes.filter((s) => s.k === m).map((s) => `<path d="${smooth(s.p)}"/>`).join('')}</g>`).join('');
  $('#figure').innerHTML = `${DEFS}<path d="${body}" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width="4" filter="url(#blur)"/>
    <path d="${body}" fill="url(#body)" fill-rule="evenodd" stroke="#fff" stroke-width=".8"/>
    <path d="${paths(['neutral'])}" fill="#C9C8DD"/><path d="${paths(['hair'])}" fill="url(#hair)"/>${muscles}`;
  // Feet stay on the platform (y 440); the picture starts just above the head, whatever the character's height.
  const top = $('#figure path[fill-rule]').getBBox().y - 6;
  $('#figure').setAttribute('viewBox', `-6 ${top} 212 ${446 - top}`);
  paint();
}

function paint() {
  const xp = 100 * (state.level - 1) ** 2;
  const rank = RANKS.findLastIndex(([, , from]) => state.level >= from);
  const next = RANKS[rank + 1];
  $('#level').value = state.level;
  $('#level').style.setProperty('--fill', `${((state.level - 1) / 51) * 100}%`);
  $('#level').setAttribute('aria-valuetext', `Level ${state.level}, ${RANKS[rank][0]}`);
  $('#levelText').textContent = `Level ${state.level}`;
  $('#rankText').textContent = RANKS[rank][0];
  $('#xpText').textContent = `${number(xp)} XP`;
  const picture = `assets/img/rank_${RANKS[rank][1]}.webp`;
  if ($('#rankPicture').getAttribute('src') !== picture) $('#rankPicture').src = picture;
  $('#nextRank').textContent = next ? next[0] : 'Top rank';
  $('#nextLevel').textContent = next ? `Level ${next[2]}` : 'Reached';
  const show = (element, muscle) => {
    const level = muscleLevel(muscle, xp);
    element.textContent = level;
    element.style.color = BAND_TEXT[band(level)];
  };
  $$('[data-muscle]').forEach((b) => show(b, b.dataset.muscle));
  $('#pickedName').textContent = MUSCLES[state.picked][0];
  show($('#pickedLevel'), state.picked);
  $$('#figure .m').forEach((g) => {
    g.setAttribute('fill', `url(#b${band(muscleLevel(g.dataset.m, xp))})`);
    g.classList.toggle('picked', g.dataset.m === state.picked);
  });
}

let growing = 0;
/** Once, on arrival: the athlete grows from level 1 to where the slider starts. */
function grow(target) {
  if (calm) return;
  const start = performance.now();
  const step = (now) => {
    const t = Math.min(1, (now - start) / 1800);
    state.level = Math.max(1, Math.round(target * (1 - (1 - t) ** 2)));
    paint();
    if (t < 1) growing = requestAnimationFrame(step);
  };
  growing = requestAnimationFrame(step);
}

$('#level').addEventListener('input', (event) => { cancelAnimationFrame(growing); state.level = Number(event.target.value); paint(); });
$('#figure').addEventListener('click', (event) => {
  const muscle = event.target.closest('.m');
  if (muscle) { state.picked = muscle.dataset.m; paint(); }
});
for (const key of ['side', 'character']) {
  const buttons = $$(`button[data-${key}]`);
  buttons.forEach((button) => button.addEventListener('click', () => { state[key] = button.dataset[key]; press(buttons, button); drawCharacter(); }));
}
paint();
drawCharacter().then(() => grow(state.level));

// ---- Lists. Every name, reward and rarity is the app's own.

const RARITY = { Common: '#A9B1BD', Uncommon: '#5ED38A', Rare: '#4DA6FF', Epic: '#A583FA', Legendary: '#F4C96B', Mythic: '#FF5C8A' };
const picture = (name, side, alt = '') => `<img src="assets/img/${name}.webp" width="${side}" height="${side}" loading="lazy" alt="${alt}">`;
const list = (selector, rows, row) => { $(selector).innerHTML = rows.map(row).join(''); };

list('#ranks', RANKS, ([name, file, level]) => `<li>${picture(`rank_${file}`, 128)}${name}<small>Level ${level}</small></li>`);

list('#exercises', [
  ['bench_press', 'Bench Press', '5 × 5', '85 kg'], ['incline_dumbbell_press', 'Incline Dumbbell Press', '3 × 10', '30 kg'],
  ['cable_fly', 'Cable Fly', '3 × 12', '15 kg'], ['dip', 'Dip', '3 × 15', 'Bodyweight'],
], ([file, name, sets, load]) => `<li>${picture(`exercise_${file}`, 60)}<b>${name}</b><span>${sets}<small>${load}</small></span></li>`);

list('#questList', [
  ['quest_pagoda_sunset', 'On plan', 'Reach your weekly target: 3 sessions.', 150, 75],
  ['quest_starbase_greenhouse', 'Hybrid week', 'Practice 2 different sports this week.', 40, 15],
  ['quest_violet_meadow', 'Recovery discipline', 'Train this week and keep 2 full rest days.', 40, 15],
], ([file, name, text, xp, rp]) => `<article class="quest">${picture(file, 84)}<h3>${name}</h3>
  <div>+${xp} XP<span>${picture('rp', 20, 'Reward Points')}+${rp}</span></div><p>${text}</p></article>`);

list('#badges', [
  ['firstBlood', 'First Blood', 'Common', 'Complete your first workout.'], ['tenK', '10K Finisher', 'Uncommon', 'Run 10 km in one go.'],
  ['committed', 'Committed', 'Rare', 'Complete 50 workouts.'], ['marathoner', 'Marathoner', 'Epic', 'Run 42.2 km in one go.'],
  ['livingLegend', 'Living Legend', 'Legendary', 'Complete 500 workouts.'], ['titanBuild', 'Titan Build', 'Mythic', 'Bring every muscle to level 15.'],
], ([file, name, rarity, text]) => `<li style="--c:${RARITY[rarity]}">${picture(`badge_${file}`, 160)}<b>${name}</b><strong>${rarity}</strong>${text}</li>`);

list('#tiles', [
  ['Dragon', 'Emblem', 'Mythic', 'emblem', picture('emblem_dragon', 160)],
  ['Genesis', 'Card frame', 'Mythic', 'card_frame', picture('cardframe_genesis', 160)],
  ['Unbroken', 'Title', 'Legendary', 'title', `${picture('title_unbroken', 160)}<em>UNBROKEN</em>`, 'wide'],
  ['Eclipse', 'Banner', 'Legendary', 'emblem', picture('banner_eclipse', 160), 'fill'],
  ['Singularity', 'Rank effect', 'Mythic', 'rank_effect', picture('rankfx_singularity_halo', 160).replace('<img', '<img class="halo"') + picture('rank_legend', 100)],
  ['Laurel', 'Avatar skin', 'Rare', 'avatar_skin', picture('avatar_laurel', 160)],
], ([name, kind, rarity, backdrop, art, look = '']) => `<li class="tile" style="--c:${RARITY[rarity]}">
  <div class="thumb ${look}" style="--bg:url(assets/img/thumbbg_${backdrop}.webp)">${art}</div><b>${name}</b><small>${kind}</small><strong>${rarity}</strong></li>`);

// ---- Themes: the app's palettes (GRThemeStyles.swift) and their backdrops.

const THEMES = [
  ['Default', 'default', '#080F10', '#242A28', '#BAFC48', '#CCFB7A'], ['Ember', 'ember', '#0E0C0C', '#2A272C', '#FD9123', '#FDB965'],
  ['Glacier', 'glacier', '#040E16', '#222B36', '#46D0FF', '#87E0FF'], ['Amethyst', 'amethyst', '#0F0B18', '#2E2E3C', '#CDA4FF', '#DEC4FF'],
  ['Ascension', 's01', '#071011', '#273239', '#6FE0D2', '#A1EBE2'], ['Titans', 's02', '#080B14', '#2D323C', '#C0D9FF', '#D6E6FF'],
  ['Olympus', 's03', '#0A100B', '#273133', '#66CA80', '#9CDDAC'], ['Eternal', 's04', '#110A0F', '#312C37', '#F689BE', '#F9B2D5'],
];
list('#themes', THEMES, ([name, , base, , accent], i) => `<button data-theme="${i}" aria-pressed="${i === 0}" style="--a:${accent};--b:${base}"><i></i>${name}</button>`);
const themeButtons = $$('#themes button');
let wantedTheme = 0;
themeButtons.forEach((button, i) => button.addEventListener('click', async () => {
  const [, file, base, surface, accent, accent2] = THEMES[i];
  wantedTheme = i;
  press(themeButtons, button);
  const root = document.documentElement.style;
  for (const [name, value] of Object.entries({ base, surface, accent, accent2 })) root.setProperty(`--${name}`, value);
  $('meta[name=theme-color]').content = base;
  const backdrop = new Image();
  backdrop.src = `assets/img/themeatmo_${file}.webp`;
  $('.atmosphere').style.opacity = 0;
  await Promise.allSettled([backdrop.decode(), new Promise((done) => setTimeout(done, calm ? 0 : 300))]);
  if (wantedTheme !== i) return;
  $('.atmosphere').style.backgroundImage = `url(${backdrop.src})`;
  $('.atmosphere').style.opacity = 1;
}));

// ---- Tab bar: the section on screen is the selected tab.

const sections = $$('[data-tab]');
const tabs = $$('.tabs a');
function selectTab() {
  const current = sections.findLast((s) => s.getBoundingClientRect().top < innerHeight * 0.45) ?? sections[0];
  tabs.forEach((tab) => (tab.dataset.to === current.dataset.tab ? tab.setAttribute('aria-current', 'true') : tab.removeAttribute('aria-current')));
}
addEventListener('scroll', selectTab, { passive: true });
selectTab();

// ---- Rush waves, the card follows the pointer, the film plays from the hero.

if (!calm) {
  const wave = new Image();
  wave.src = 'assets/img/mascot_wave.webp';
  setInterval(() => {
    $('#rush').src = wave.src;
    setTimeout(() => { $('#rush').src = 'assets/img/mascot_idle.webp'; }, 1400);
  }, 7000);
  const card = $('.athleteCard');
  card.addEventListener('pointermove', (event) => {
    const box = card.getBoundingClientRect();
    card.style.setProperty('--ry', `${((event.clientX - box.left) / box.width - 0.5) * 22}deg`);
    card.style.setProperty('--rx', `${(0.5 - (event.clientY - box.top) / box.height) * 16}deg`);
  });
  card.addEventListener('pointerleave', () => { card.style.removeProperty('--ry'); card.style.removeProperty('--rx'); });
}

// ---- Visits: anonymous PostHog EU events, like the app's (D-155, D-160). The ID lives only in this variable, so it counts visits, not people.

// PostHog's web page needs a version 7 UUID as the session: the time, then random digits.
const now = Date.now().toString(16).padStart(12, '0');
const visit = crypto.randomUUID?.().replace(/^.{8}-.{4}-4/, `${now.slice(0, 8)}-${now.slice(8)}-7`);
function count(event, properties = {}) {
  if (location.hostname !== 'rankup.live' || !visit || navigator.globalPrivacyControl || navigator.doNotTrack === '1') return;
  fetch('https://eu.i.posthog.com/i/v0/e/', {
    method: 'POST', keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      api_key: 'phc_kQhm9FNzstJpiemeboaomxiEokVhP2auQoenm5FSzhdB', event, distinct_id: visit,
      properties: { $process_person_profile: false, $geoip_disable: true, $ip: '0.0.0.0', $session_id: visit, $lib: 'rankup-web', $host: 'rankup.live', $pathname: '/', $current_url: 'https://rankup.live/', ...properties },
    }),
  }).catch(() => {});
}
const query = new URLSearchParams(location.search);
const from = URL.canParse(document.referrer) ? new URL(document.referrer).hostname : '$direct';
const confirmed = query.has('confirmed');
if (confirmed) count('web_notify_confirmed');
else count('$pageview', { $referring_domain: from, utm_source: (query.get('utm_source') ?? '').slice(0, 40), phone: matchMedia('(max-width: 680px)').matches });
$('#film').addEventListener('play', () => count('web_film_played'), { once: true });

// ---- "Notify me": straight to the founder's Brevo list, which e-mails a link to confirm. Without this script the form still posts there.

const say = (form, state, text) => { form.dataset.state = state; form.querySelector('[data-say]').textContent = text; };
$$('[data-notify]').forEach((form) => {
  if (confirmed) say(form, 'done', 'You’re on the list. We’ll e-mail you when RankUp is out.');
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = form.querySelector('button');
    button.disabled = true;
    try {
      const answer = await fetch(`${form.action}?isAjax=1`, { method: 'POST', body: new FormData(form), credentials: 'omit' });
      if (!answer.ok || (await answer.json()).success === false) throw new Error();
      $$('[data-notify]').forEach((each) => say(each, 'done', 'Almost there: tap the link in the e-mail we just sent you.'));
      count('web_notify_sent');
    } catch {
      say(form, 'error', 'That didn’t work. Check the address and try again.');
    }
    button.disabled = false;
  });
});
if (confirmed) history.replaceState(null, '', location.pathname);

$('[data-watch]').addEventListener('click', () => { $('#film').play().catch(() => {}); });

if (APP_STORE_URL) {
  $$('[data-notify]').forEach((form) => form.remove());
  $$('[data-status]').forEach((status) => {
    const link = document.createElement('a');
    link.className = 'status';
    link.href = APP_STORE_URL;
    link.textContent = 'Download on the App Store';
    status.replaceWith(link);
  });
  const top = $('[data-store]');
  top.href = APP_STORE_URL;
  top.textContent = 'Download';
}
