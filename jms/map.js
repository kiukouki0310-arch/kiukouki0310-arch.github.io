import { look, pack, SIGHTS } from './traveller.js';
// 立体の日本地図。街を押すと、スーツケースの旅人がそこまで歩き、服が変わって、横の札に案内が出る。
// <div id="jmap" data-base="cities/"> のなかに描く。data-base は都市ガイドの置き場所
export async function drawMap(box, data) {
  const base = box.dataset.base, root = box.dataset.root || '', esc = (x) => String(x).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const { w, h, d, pins, trips = [], legs = {} } = data, live = pins.filter((p) => p.href).sort((a, b) => a.rank - b.rank), DEPTH = 9;
  const regions = ['Hokkaido', 'Tohoku', 'Kanto', 'Chubu', 'Kansai', 'Chugoku', 'Shikoku', 'Kyushu', 'Okinawa'].filter((r) => live.some((p) => p.region === r));
  const at = (p) => `left:${p.x}%;top:${p.y}%`;
  const aims = trips.filter((t) => !t.region); let main = aims[0], len = 0;
  // 選び方は3つのタブに分ける: 日数と目的、地方、自分の言葉(AI)。data-ai に相談の送り先があるときだけ3つめを出す
  const ai = box.dataset.ai, EX = ['10 days in February with kids. Snow, and few hotel changes.', 'One week of food, starting in Osaka.', '8 days of hot springs and old towns.'];
  const tabs = [main && ['d', 'Days & interests'], ['r', 'Regions'], ai && ['a', 'Ask AI']].filter(Boolean);
  box.innerHTML = `<div class="jm-k" role="tablist" aria-label="Ways to choose">${tabs.map(([k, n], i) => `<button role="tab" id="jm-t-${k}" aria-controls="jm-b-${k}" aria-selected="${!i}"${i ? ' tabindex="-1"' : ''}>${n}</button>`).join('')}</div>
${main ? `<div role="tabpanel" id="jm-b-d" aria-labelledby="jm-t-d"><div class="jm-d" role="group" aria-label="Length of your trip"><span>How long is your trip?</span>${main.lengths.map((x) => `<button data-n="${x.days}" aria-pressed="false">${x.days} days</button>`).join('')}</div>${aims.length > 1 ? `<div class="jm-d jm-w" role="group" aria-label="What you want most"><span>What do you want most?</span>${aims.map((t, i) => `<button data-t="${i}" aria-pressed="${!i}">${esc(t.label)}</button>`).join('')}</div>` : ''}</div>` : ''}
<div role="tabpanel" id="jm-b-r" aria-labelledby="jm-t-r"${main ? ' hidden' : ''}><div class="jm-r" role="group" aria-label="Zoom to a region"><button data-r="" aria-pressed="true">All Japan</button>${regions.map((r) => `<button data-r="${r}" aria-pressed="false">${r}${trips.some((t) => t.region === r) ? ` <small>${trips.find((t) => t.region === r).default}-day trip</small>` : ''}</button>`).join('')}</div></div>
${ai ? `<form role="tabpanel" id="jm-b-a" aria-labelledby="jm-t-a" class="jm-i" hidden><label for="jm-say">Tell us about your trip</label><div class="jm-i2"><textarea id="jm-say" rows="2" maxlength="400" required placeholder="${EX[0]}"></textarea><button>Plan my trip</button></div><div class="jm-i3">${EX.map((x) => `<button type="button" data-x>${x}</button>`).join('')}</div><div class="jm-h"></div><p class="jm-m" role="status"></p><p class="jm-e">${ai === 'sample' ? 'Sample only. The AI is not connected yet, so just the three examples work.' : 'An AI reads your words and picks from our city guides. Leave out names and contact details.'}</p></form>` : ''}
<button class="jm-all">Show all cities</button>
<div class="jm-s"><div class="jm-p" style="aspect-ratio:${w}/${h}"><div class="jm-z">
<svg width="0" height="0" aria-hidden="true"><defs><path id="jm-d" d="${d}"/></defs></svg>
${[...Array(DEPTH)].map((_, i) => `<svg class="jm-l${i === DEPTH - 1 ? ' top' : ''}" viewBox="0 0 ${w} ${h}" style="--n:${i}" aria-hidden="true"><use href="#jm-d"/></svg>`).join('')}
${pins.filter((p) => !p.href).map((p) => `<span class="jm-o" style="${at(p)}"></span>`).join('')}
${live.map((p) => `<a class="jm-a" href="${base}${esc(p.href)}" style="${at(p)}" data-g="${p.region}" data-i="${live.indexOf(p)}"><i></i><b>${esc(p.name)}${p.guides.length > 1 ? ` <small>${p.guides.length} guides</small>` : ''}</b></a>`).join('')}
${SIGHTS.map(([k, x, y, px]) => { const n = k === 'palm' && live.find((p) => p.slug === 'naha'); return `<span class="jm-v" style="left:${n ? n.x + 10.5 : x}%;top:${n ? n.y + 1 : y}%"><img src="${root}game/p-${k}.webp" alt="" style="width:${px}px;margin-left:${-px / 2}px"></span>`; }).join('')}
<div class="jm-q" aria-hidden="true"></div>
<div class="jm-t" aria-hidden="true"><u></u><div class="jm-f"><i></i></div></div>
</div></div></div><div class="jm-c" aria-live="polite"></div>`;
  const s = box.querySelector('.jm-s'), pl = box.querySelector('.jm-p'), z = box.querySelector('.jm-z'), as = [...z.querySelectorAll('.jm-a')], tv = z.querySelector('.jm-t'), fig = tv.lastElementChild, card = box.querySelector('.jm-c');
  // 服と気温は、来月のもの(旅の計画で見る人が多いため)
  const M = (new Date().getMonth() + 1) % 12, MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][M], calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const pic = (u) => `${root}${esc(u.replace(/^\/jms\//, ''))}`;
  let now = null, timer, tour;
  const face = fig.firstChild, art = (k) => `url(${new URL(`${root}game/${k}.webp`, document.baseURI)})`;
  face.style.setProperty('--run', art('run')); new Image().src = `${root}game/run.webp`;
  const wear = (p) => { face.style.backgroundImage = art(look(p.look, (p.highs ?? stop('kyoto').highs)[M], M)); };
  const tell = (p) => {
    const g = p.guides[0], t = p.highs[M];
    card.innerHTML = `${g.photo ? `<img src="${pic(g.photo)}" alt="">` : ''}<div><h3>${esc(p.name)}</h3><p><b>${Math.round(t)}°C</b> average high in ${MON}</p><p>${pack(t)}</p>${p.guides.map((x) => `<a href="${base}${esc(x.slug)}/">${p.guides.length > 1 ? esc(x.name) : `Open the ${esc(x.name)} guide`}</a>`).join('')}</div>`;
  };
  const walk = (p, trip) => {
    if (!trip) clearTimeout(tour);
    if (p === now) return;
    const from = now; now = p; clearTimeout(timer);
    as.forEach((a) => a.classList.toggle('sel', live[a.dataset.i] === p));
    if (!trip) tell(p);
    if (!from || calm) { tv.style.cssText = at(p); wear(p); return; }
    const far = Math.hypot(p.x - from.x, p.y - from.y), sea = from.region !== p.region && [from.region, p.region].some((r) => r === 'Okinawa' || r === 'Hokkaido'), ms = Math.round(Math.min(2200, 600 + far * (sea ? 26 : 45)));
    tv.style.transitionDuration = ms + 'ms'; tv.style.left = p.x + '%'; tv.style.top = p.y + '%';
    tv.classList.toggle('back', p.x < from.x); tv.classList.remove('there'); tv.classList.add('go'); tv.classList.toggle('fly', sea); void tv.offsetWidth;
    timer = setTimeout(() => { tv.classList.remove('go', 'fly', 'back'); wear(p); tv.classList.add('there'); }, ms);
  };
  // 周遊プラン: 日数を選ぶと、街の順番と泊まる日数を札に出し、旅人が順に回る。日数と街は自分で変えられる
  const q = z.querySelector('.jm-q'), stop = (slug) => pins.find((p) => p.slug === slug), legOf = (a, b) => legs[`${a}>${b}`] || legs[`${b}>${a}`];
  let trip = null; // { t, n, st:[{p, days}], own }
  const spot = () => {
    const f = s.getBoundingClientRect(), R = (e) => e.getBoundingClientRect(), es = [...q.querySelectorAll('span')], c = R(card), put = es.map((e) => R(e.querySelector('i')));
    if (getComputedStyle(card).position === 'absolute') put.push(c);
    es.forEach((e, n) => { const b = e.querySelector('b'); for (const d of ['right', 'left', 'up', 'high', 'low', 'none']) { e.dataset.d = d; const r = R(b); if (d === 'none' || (r.left > f.left + 3 && r.right < f.right - 3 && r.top > f.top && !put.some((o, i) => i !== n && r.left < o.right && r.right > o.left && r.top < o.bottom && r.bottom > o.top))) { if (d !== 'none') put.push(r); break; } } });
  };
  const show = (tourToo) => {
    const { t, st, own } = trip, n = st.reduce((a, x) => a + x.days, 0); let day = 1;
    box.classList.add('trip'); { const wide = innerWidth > 760, v = (k) => st.map((x) => x.p[k]), len = Math.max(4, ...['x', 'y'].map((k) => Math.max(...v(k)) - Math.min(...v(k)))); zoom(st.map((x) => x.p), Math.min(11, (wide ? 47 : 62) / len), ...(wide ? [27, 4] : [4, 0])); }
    box.querySelectorAll('.jm-d [data-n]').forEach((b) => b.setAttribute('aria-pressed', !t.region && !t.ai && +b.dataset.n === trip.n));
    q.innerHTML = `<svg viewBox="0 0 ${w} ${h}"><polyline points="${st.map(({ p }) => `${p.x / 100 * w},${p.y / 100 * h}`).join(' ')}"/></svg>${st.map(({ p }, i) => `<span data-d="none" style="${at(p)}"><i>${i + 1}</i><b>${esc(p.name.split(' & ')[0])}</b></span>`).join('')}`;
    const rest = live.filter((p) => !st.some((x) => x.p === p));
    card.innerHTML = `<div class="jm-plan">${t.ai ? `<p class="jm-by">${t.sample ? 'Sample AI answer' : own ? 'AI suggestion, changed by you' : 'AI suggestion'}</p>` : ''}<h3>${esc(t.title || t.region)} in ${n} day${n > 1 ? 's' : ''}</h3>${t.ai ? `<p class="jm-y">${esc(t.heard)}${t.missing.length ? ` No guide yet for ${esc(t.missing.join(', '))}.` : ''}</p>` : ''}${t.region ? `<div class="jm-n" role="group" aria-label="Length of the trip">${t.lengths.map((x) => `<button data-n="${x.days}" aria-pressed="${!own && x.days === trip.n}">${x.days} days</button>`).join('')}</div>` : ''}<ol>${st.map(({ p, days }, i) => {
      const a = day, e = (day += days) - 1, leg = i && (legOf(st[i - 1].p.slug, p.slug) || 'Travel time: not checked yet');
      return `<li>${leg ? `<p class="leg">${esc(leg)}</p>` : ''}<span>${a === e ? `Day ${a}` : `Days ${a}–${e}`}</span>${p.href ? `<a href="${base}${esc(p.href)}">${esc(p.name.split(' & ')[0])}</a>` : `<b>${esc(p.name)} <em>guide on the way</em></b>`}<div class="jm-e2"><button data-i="${i}" data-v="-1" aria-label="${days > 1 ? 'One day less in' : 'Remove'} ${esc(p.name)}"${st.length < 2 && days < 2 ? ' disabled' : ''}>${days > 1 ? '−' : '×'}</button><button data-i="${i}" data-v="1" aria-label="One more day in ${esc(p.name)}">+</button></div></li>`;
    }).join('')}</ol><div class="jm-x"><select aria-label="Add a city"><option value="">Add a city</option>${rest.map((p) => `<option value="${p.slug}">${esc(p.name)}</option>`).join('')}</select>${own ? '<button data-reset>Reset</button>' : ''}</div><p class="jm-e">${t.note && !own ? esc(t.note) + ' ' : ''}${own ? 'Your own plan. Count full days only.' : t.ai ? 'Chosen by AI, in full days. Travel times come from our own checks.' : 'Our suggestion, in full days.'} Add time for your flights.</p></div>`;
    clearTimeout(spot.t); spot.t = setTimeout(spot, calm ? 30 : 760); clearTimeout(tour); let i = 0;
    const mark = (k) => { q.querySelectorAll('span').forEach((e, j) => e.classList.toggle('on', j === k)); card.querySelectorAll('li').forEach((e, j) => e.classList.toggle('on', j === k)); };
    const next = () => { mark(i); walk(st[i].p, true); if (++i < st.length) tour = setTimeout(next, 2600); };
    if (tourToo && !calm) next(); else { const k = Math.max(0, st.findIndex((x) => x.p === now)); mark(k); walk(st[k].p, true); }
  };
  const plan = (t, n) => { trip = { t, n, own: false, st: t.lengths.find((x) => x.days === n).stops.map(([slug, days]) => ({ p: stop(slug), days })) }; show(true); };
  card.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || !trip) return;
    if (b.dataset.n) { plan(trip.t, +b.dataset.n); card.querySelector('.jm-n [aria-pressed=true]').focus(); return; }
    if ('reset' in b.dataset) { plan(trip.t, trip.n); return; }
    const i = +b.dataset.i, x = trip.st[i]; x.days += +b.dataset.v; if (!x.days) trip.st.splice(i, 1);
    trip.own = true; show(false); (card.querySelector(`[data-i="${i}"][data-v="${b.dataset.v}"]`) || card.querySelector('.jm-e2 button')).focus();
  });
  card.addEventListener('change', (e) => {
    const p = stop(e.target.value); if (!p) return;
    // 遠回りがいちばん小さくなる場所に差し込む
    const st = trip.st, D = (a, b) => a && b ? Math.hypot(a.p.x - b.p.x, a.p.y - b.p.y) : 0, me = { p, days: 1 }, cost = (i) => D(st[i - 1], me) + D(me, st[i]) - D(st[i - 1], st[i]);
    let at = st.length; for (let i = 0; i <= st.length; i++) if (cost(i) < cost(at)) at = i;
    st.splice(at, 0, me); trip.own = true; show(false); walk(p, true); card.querySelector('select').focus();
  });
  // 自分の言葉で相談: 送るのは相談文と、いま出ているプランだけ。答えは公開中の街だけに絞って地図に出す
  const SAMPLE = [['10 days in February with children, with snow and few hotel changes.', [['tokyo', 4], ['sapporo', 3], ['niseko', 3]]], ['7 days of food, starting in Osaka.', [['osaka', 4], ['fukuoka', 3]]], ['8 days of hot springs and old towns.', [['tokyo', 2], ['hakone', 2], ['kanazawa', 2], ['kyoto', 2]]]];
  const form = box.querySelector('.jm-i'), ta = form && form.querySelector('textarea'), msg = form && form.querySelector('.jm-m'), send = form && form.querySelector('.jm-i2 button');
  let token = '', widget, waiting = false;
  const guard = () => { // ロボットよけは、相談のタブを開いたときに初めて読み込む
    if (!form || ai === 'sample' || guard.on) return; guard.on = true;
    window.jmGuard = () => { widget = turnstile.render(form.querySelector('.jm-h'), { sitekey: box.dataset.key, action: 'plan', theme: 'dark', appearance: 'interaction-only', callback: (t) => { token = t; if (waiting) { waiting = false; ask(); } }, 'expired-callback': () => { token = ''; turnstile.reset(widget); }, 'error-callback': () => { token = ''; if (waiting) { waiting = false; busy(false, SORRY.busy); } return true; } }); };
    const j = document.createElement('script'); j.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=jmGuard'; j.async = true; j.onerror = () => { guard.on = false; if (waiting) { waiting = false; busy(false, SORRY.busy); } }; document.head.append(j);
  };
  const SORRY = { busy: 'The AI is resting right now. Please use “Days & interests” instead.', limit: 'You have reached the limit for now. Please change the plan by hand, or try again later.', human: 'We could not confirm the request. Please try again.', no_plan: 'We could not make a plan from that. Try adding your number of days and what you like.' };
  const busy = (on, text = '') => { form.classList.toggle('wait', on); send.disabled = on; send.textContent = on ? 'Planning…' : 'Plan my trip'; msg.textContent = text; };
  const give = (o) => {
    const st = (o.stops || []).filter((x) => live.some((p) => p.slug === x.slug) && x.days > 0).map((x) => [x.slug, x.days]), n = st.reduce((a, x) => a + x[1], 0);
    if (!st.length) { busy(false, o.missing && o.missing.length ? `We have no guide yet for ${o.missing.join(', ')}.` : SORRY.no_plan); return; }
    busy(false, 'Your plan is on the map.'); used = true; clear(); plan({ ai: true, sample: ai === 'sample', title: 'Your trip', heard: o.heard || '', missing: o.missing || [], lengths: [{ days: n, stops: st }] }, n);
    if (innerWidth < 761) s.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
    window.gtag && gtag('event', 'map_ai', { days: n });
  };
  const ask = async () => {
    const text = ta.value.trim(); if (!text) return;
    if (ai === 'sample') { const k = EX.indexOf(text); if (k < 0) busy(false, 'This is a sample. Please press one of the three examples.'); else give({ heard: SAMPLE[k][0], stops: SAMPLE[k][1].map(([slug, days]) => ({ slug, days })) }); return; }
    busy(true); if (!token) { waiting = true; guard(); return; }
    const t = token; token = '';
    try {
      const res = await fetch(ai, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text, token: t, plan: trip ? trip.st.map((x) => ({ slug: x.p.slug, days: x.days })) : [] }), signal: AbortSignal.timeout(40000) });
      const o = await res.json(); if (res.ok) give(o); else busy(false, SORRY[o.error] || SORRY.busy);
    } catch { busy(false, SORRY.busy); }
    turnstile.reset(widget);
  };
  if (form) { form.addEventListener('submit', (e) => { e.preventDefault(); ask(); }); form.addEventListener('click', (e) => { if (!('x' in e.target.dataset)) return; ta.value = e.target.textContent; if (ai === 'sample') ask(); else ta.focus(); }); }
  const ks = [...box.querySelectorAll('.jm-k button')], open = (b) => { ks.forEach((x) => { const on = x === b; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; box.querySelector('#' + x.getAttribute('aria-controls')).hidden = !on; }); if (b.id === 'jm-t-a') guard(); };
  ks.forEach((b, i) => { b.addEventListener('click', () => open(b)); b.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { const x = ks[(i + d + ks.length) % ks.length]; open(x); x.focus(); } }); });
  const clear = () => box.querySelectorAll('.jm-r button').forEach((x) => x.setAttribute('aria-pressed', false));
  box.querySelector('.jm-all').addEventListener('click', () => { go(''); ks.find((x) => x.getAttribute('aria-selected') === 'true').focus(); });
  let area = '', used = false; // 本人が触ったら、見本の移動はしない
  z.addEventListener('click', (e) => { const a = e.target.closest('.jm-a'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); used = true; walk(live[a.dataset.i]); window.gtag && gtag('event', 'map_city', { city: a.dataset.i && live[a.dataset.i].name }); });
  // 名札を上・右・左の順に空いている向きへ置く。置けない都市は点だけにして、触れるか、地方を選ぶと名前が出る
  const fit = () => {
    const f = s.getBoundingClientRect(), put = as.map((a) => { const r = a.querySelector('i').getBoundingClientRect(); return { a, l: r.left, r: r.right, t: r.top, b: r.bottom }; });
    z.querySelectorAll('.jm-v img').forEach((e) => { const r = e.getBoundingClientRect(); put.push({ name: 1, sight: 1, l: r.left + 6, r: r.right - 6, t: r.top + 6, b: r.bottom }); });
    as.forEach((a, n) => {
      const b = a.querySelector('b'); a.classList.remove('mini');
      const first = { osaka: 'left', fukuoka: 'left' }[live[n].slug];
      for (const dots of n < 8 ? [1, 0] : [1]) for (const dir of [...(first ? [first] : []), 'up', 'right', 'left']) {
        a.classList.remove('up', 'right', 'left'); a.classList.add(dir);
        const r = b.getBoundingClientRect();
        if (r.left > f.left + 4 && r.right < f.right - 4 && r.top > f.top + 4 && !put.some((o) => o.a !== a && (dots || o.name) && r.left < o.r + 1 && r.right > o.l - 1 && r.top < o.b && r.bottom > o.t)) { put.push({ a, name: 1, l: r.left, r: r.right, t: r.top, b: r.bottom }); return; }
      }
      a.classList.remove('right', 'left'); a.classList.add('up', 'mini');
    });
  };
  const zoom = (g, max = 4.2, dx = 0, dy = 0) => {
    let k = 1, x = 50, y = 50;
    if (g.length) {
      const xs = g.map((p) => p.x), ys = g.map((p) => p.y), mid = (v) => (Math.min(...v) + Math.max(...v)) / 2, len = (v) => Math.max(...v) - Math.min(...v);
      x = mid(xs); y = mid(ys); k = Math.min(max, Math.max(Math.min(1.8, max), 46 / Math.max(len(xs), len(ys), 1)));
    }
    x += dx / k; y += dy / k; box.classList.toggle('near', k > 6);
    z.style.setProperty('--k', k); z.style.transform = `scale(${k}) translate(${50 - x}%,${50 - y}%)`;
  };
  const go = (r) => {
    box.querySelectorAll('.jm-r button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.r === r));
    area = r; trip = null; clearTimeout(tour); box.querySelectorAll('.jm-d [data-n]').forEach((b) => b.setAttribute('aria-pressed', false)); box.classList.remove('trip'); q.innerHTML = '';
    zoom(r ? pins.filter((p) => p.region === r) : []);
    as.forEach((a) => a.classList.toggle('off', !!r && a.dataset.g !== r)); used = true;
    const t = trips.find((t) => t.region === r);
    if (t) plan(t, t.default); else if (r && now.region !== r) walk(live.find((p) => p.region === r)); else if (now.guides) tell(now); else walk(live[0]);
    clearTimeout(go.t); go.t = setTimeout(fit, matchMedia('(prefers-reduced-motion:reduce)').matches ? 30 : 760);
  };
  box.querySelectorAll('.jm-d').forEach((d) => d.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; used = true; area = ''; if (b.dataset.t) { main = aims[b.dataset.t]; box.querySelectorAll('.jm-w button').forEach((x) => x.setAttribute('aria-pressed', x === b)); } len = +b.dataset.n || len || main.default; clear(); plan(main, len); window.gtag && gtag('event', 'map_trip', { days: len, aim: main.id }); }));
  box.querySelector('.jm-r').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { go(b.dataset.r); window.gtag && gtag('event', 'map_region', { region: b.dataset.r || 'all' }); } });
  if (document.fonts) await document.fonts.ready;
  await Promise.all([...z.querySelectorAll('.jm-v img')].map((i) => i.decode().catch(() => {})));
  walk(live[0]); fit(); box.classList.add('set');
  // 見えたら一度だけ歩いて見せる
  if (!calm && 'IntersectionObserver' in window) { const io = new IntersectionObserver((es) => { if (es[0].isIntersecting) { io.disconnect(); setTimeout(() => { if (!used) walk(live[1]); }, 1100); } }, { threshold: .5 }); io.observe(s); }
  let W = innerWidth; addEventListener('resize', () => { if (innerWidth !== W) { W = innerWidth; fit(); } });
  if (matchMedia('(hover:hover) and (prefers-reduced-motion:no-preference)').matches) {
    s.addEventListener('pointermove', (e) => { const r = s.getBoundingClientRect(); pl.style.setProperty('--rz', (-8 + ((e.clientX - r.left) / r.width - .5) * 14) + 'deg'); pl.style.setProperty('--rx', (48 - ((e.clientY - r.top) / r.height - .5) * 12) + 'deg'); });
    s.addEventListener('pointerleave', () => { pl.style.removeProperty('--rz'); pl.style.removeProperty('--rx'); });
  }
  const names = new Map(live.flatMap((p) => p.guides.map((g) => [g.slug, p])));
  return (slug) => { const p = names.get(slug); if (p && !as[live.indexOf(p)].classList.contains('off')) { used = true; walk(p); } };
}
