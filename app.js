/* Reclock — a personal 66-day reset for your clock (sleep/wake) and your direction.
   Everything is stored on this device in localStorage. Use Settings → Export to back up. */
(() => {
  'use strict';

  const KEY = 'reclock.v1';
  const GRACE_MIN = 15; // minutes of slack on sleep/wake targets
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const DEFAULT_COMMITMENTS = [
    { id: 'sleep', icon: '🌙', label: 'Sleep early', type: 'time', kind: 'bed', target: '22:30' },
    { id: 'wake', icon: '🌅', label: 'Wake up early', type: 'time', kind: 'wake', target: '06:00' },
    { id: 'move', icon: '🚶', label: 'Exercise or walk 30 min', type: 'check' },
    { id: 'phone', icon: '📵', label: 'No social media / phone under 1h', type: 'check' },
    { id: 'food', icon: '💧', label: 'No junk food + 2.5 L water', type: 'check' },
    { id: 'present', icon: '🧭', label: 'Present + next step written', type: 'journal' },
  ];

  // Task ideas, matched against words in a goal's title. "any" is the fallback.
  const IDEAS = [
    { keys: ['fit', 'gym', 'muscle', 'strength', 'weight', 'lose', 'fat', 'run', 'exercise', 'body', 'abs', 'cardio', 'walk', 'steps'], icon: '💪', tasks: [
      'Write down this week\'s 3 workout days and times', 'Do a 30-minute walk after dinner', 'Take body measurements and a progress photo',
      'Plan tomorrow\'s workout (exercises, sets, reps)', 'Do 10 minutes of mobility/stretching', 'Prep a high-protein lunch for tomorrow',
      'Hit 8,000 steps today', 'Lay out gym clothes the night before', 'Add one rep or a little weight to your main lift', 'Book a rest day and actually rest'] },
    { keys: ['sleep', 'wake', 'morning', 'night', 'bed', 'rest', 'routine', 'clock'], icon: '🌙', tasks: [
      'Put the phone on charge outside the bedroom tonight', 'Set a "wind down" alarm 45 min before bedtime', 'No caffeine after 2 pm today',
      'Get 10 minutes of morning sunlight', 'Write tomorrow\'s first task before bed', 'Dim the lights and screens after 9:30 pm', 'Keep the same wake time this weekend'] },
    { keys: ['eat', 'food', 'diet', 'junk', 'sugar', 'water', 'cook', 'meal', 'nutrition', 'protein'], icon: '🥗', tasks: [
      'Fill a 1 L bottle twice before 4 pm', 'Plan 3 home-cooked dinners for this week', 'Clear junk snacks out of the house',
      'Make a grocery list built around protein + vegetables', 'Cook one big batch meal for the next 2 days', 'Swap one sugary drink for water today'] },
    { keys: ['career', 'job', 'work', 'promotion', 'interview', 'resume', 'cv', 'switch', 'role', 'salary', 'linkedin'], icon: '💼', tasks: [
      'Update one section of your resume', 'Message one person in the role you want', 'List 5 companies you\'d like to work for',
      'Write down 3 wins from this month with numbers', 'Practise one interview question out loud', 'Refresh your LinkedIn headline and summary',
      'Block 60 minutes of deep work tomorrow morning', 'Ask your manager what "next level" looks like'] },
    { keys: ['learn', 'study', 'course', 'skill', 'certif', 'exam', 'read', 'book', 'language', 'code', 'coding', 'python', 'sql', 'data', 'ai', 'ml'], icon: '📚', tasks: [
      'Do one 45-minute focused study block', 'Finish one lesson/module of the course', 'Write a 5-line summary of what you learned today',
      'Build a tiny project using what you learned', 'Read 20 pages', 'Make 10 flashcards for the hardest topic', 'Pick the next 3 topics and order them',
      'Teach one concept to someone (or explain it in writing)'] },
    { keys: ['money', 'save', 'saving', 'invest', 'debt', 'budget', 'finance', 'spend', 'income', 'emergency'], icon: '💰', tasks: [
      'List every subscription and cancel one you don\'t use', 'Write this month\'s budget in 5 categories', 'Set up an automatic transfer to savings',
      'Track every expense for 3 days', 'Check your spending from last month and note the top 3 leaks', 'Read one article on the basics of index investing'] },
    { keys: ['mind', 'stress', 'calm', 'meditat', 'focus', 'present', 'phone', 'social', 'screen', 'anxiety', 'journal', 'mental'], icon: '🧘', tasks: [
      'Meditate for 10 minutes', 'Turn off non-essential notifications', 'Set a 30-minute daily limit on social apps',
      'Take a 20-minute walk without your phone', 'Write 3 things that went well today', 'Do one hour of single-task work, no tabs, no phone'] },
    { keys: ['family', 'friend', 'relationship', 'partner', 'parents', 'social', 'people', 'network'], icon: '🤝', tasks: [
      'Call a family member just to catch up', 'Plan one meet-up with a friend this week', 'Send a thank-you message to someone who helped you',
      'Have one phone-free meal with someone'] },
    { keys: ['business', 'startup', 'side', 'project', 'launch', 'app', 'product', 'client', 'freelance', 'content', 'youtube', 'blog'], icon: '🚀', tasks: [
      'Write the one-sentence pitch for the project', 'Talk to one potential user/customer', 'Ship one small piece and share it',
      'List the 3 riskiest assumptions and how to test them', 'Spend 60 minutes building, nothing else', 'Draft one piece of content about what you\'re building'] },
    { keys: ['home', 'room', 'clean', 'declutter', 'organi', 'house', 'desk'], icon: '🏠', tasks: [
      'Declutter one drawer or shelf', 'Do a 15-minute tidy before bed', 'Set up a clean, dedicated work spot', 'Donate or sell 5 things you don\'t use'] },
    { keys: ['any'], icon: '✨', tasks: [
      'Write what "done" looks like for this goal in one sentence', 'Break the goal into 3 milestones', 'Pick the smallest next action and do it for 15 minutes',
      'Block a fixed time slot for this goal on your calendar', 'Tell one person about this goal', 'Review progress and remove one obstacle',
      'Find one person who has done this and read/watch how they did it', 'Decide what you\'ll stop doing to make room for this'] },
  ];
  function words(t) { return (t || '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean); }
  function matchBanks(title) {
    const ws = words(title);
    return IDEAS.filter(b => b.keys.some(k => k !== 'any' && ws.some(w => w.startsWith(k))));
  }
  function ideasFor(goal, n = 4) {
    const matched = matchBanks(goal.title);
    const pool = [...new Set([...(matched.flatMap(b => b.tasks)), ...IDEAS.find(b => b.keys[0] === 'any').tasks])];
    const have = new Set(state.steps.filter(s => s.goalId === goal.id).map(s => s.text.toLowerCase()));
    const fresh = pool.filter(x => !have.has(x.toLowerCase()));
    for (let i = fresh.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [fresh[i], fresh[j]] = [fresh[j], fresh[i]]; }
    // keep matched ideas first so suggestions stay on-topic
    const top = fresh.filter(x => matched.some(b => b.tasks.includes(x)));
    const rest = fresh.filter(x => !top.includes(x));
    return [...top, ...rest].slice(0, n);
  }
  function iconFor(title) {
    const b = matchBanks(title)[0];
    return b ? b.icon : '🎯';
  }

  // ---------- state ----------
  let state;
  let ui = { tab: 'today', day: null, chart: 'all', onbStep: 0, goal: null, suggest: null, editGoal: null };

  function blank() {
    return {
      profile: null, // { name, start, length }
      commitments: DEFAULT_COMMITMENTS.map(c => ({ ...c })),
      logs: {},      // 'YYYY-MM-DD' -> { done: {id:true}, times: {id:'HH:MM'}, present, next }
      northStar: '',
      why: '',
      goals: [],     // { id, icon, title, deadline, created }
      steps: [],     // tasks: { id, text, done, created, goalId, due, doneOn }
      plan: blankPlan(),
    };
  }
  function blankPlan() {
    return {
      start: '2026-12-21', gymTime: '19:00', leadMin: 0,
      notify: { meal: true, water: true, gym: true, prep: true, log: true, weekly: true, monthly: true, setup: true },
      alerts: false, alertsAsked: false,
      checks: {},      // 'YYYY-MM-DD' -> { itemId: true, 'itemId:i': true }
      food: {},        // 'YYYY-MM-DD' -> { weight, protein, water, outside, note }
      gymlog: {},      // 'YYYY-MM-DD' -> { row: ['1:55', …], activity }
      checkpoints: {}, // id -> { w1, w8 }
      triggers: [],    // { id, code, created, checks: {}, closed }
    };
  }
  // Older saves had "next steps" with no goal. Put those under a General goal.
  function migrate(s) {
    const bp = blankPlan();
    s.plan = Object.assign(bp, s.plan || {});
    s.plan.notify = Object.assign(blankPlan().notify, s.plan.notify || {});
    s.goals = Array.isArray(s.goals) ? s.goals : [];
    s.steps = Array.isArray(s.steps) ? s.steps : [];
    const orphans = s.steps.filter(t => !t.goalId || !s.goals.some(g => g.id === t.goalId));
    if (orphans.length) {
      let gen = s.goals.find(g => g.title === 'General');
      if (!gen) { gen = { id: uid(), icon: '📌', title: 'General', deadline: '', created: todayKey() }; s.goals.push(gen); }
      orphans.forEach(t => { t.goalId = gen.id; });
    }
    return s;
  }
  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      if (s && typeof s === 'object') return migrate(Object.assign(blank(), s));
    } catch (e) { /* fall through */ }
    return blank();
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { toast('Could not save on this device'); } }

  // ---------- dates ----------
  function pad(n) { return String(n).padStart(2, '0'); }
  function keyOf(d) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
  function todayKey() { return keyOf(new Date()); }
  function parseKey(k) { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); }
  function addDays(k, n) { const d = parseKey(k); d.setDate(d.getDate() + n); return keyOf(d); }
  function diffDays(a, b) { return Math.round((parseKey(b) - parseKey(a)) / 86400000); }
  function fmtDate(k, withYear = true) {
    const d = parseKey(k);
    return `${d.getDate()} ${MONTHS[d.getMonth()]}${withYear ? ' ' + d.getFullYear() : ''}`;
  }
  function fmtDay(k) { return `${WEEKDAYS[parseKey(k).getDay()]}, ${fmtDate(k, false)}`; }
  function endKey() { return addDays(state.profile.start, state.profile.length - 1); }
  function dayNum(k) { return diffDays(state.profile.start, k) + 1; }
  function lastTrackedKey() {
    const t = todayKey(), e = endKey();
    return t < e ? t : e;
  }

  // ---------- time helpers ----------
  function mins(t) { if (!t) return null; const [h, m] = t.split(':').map(Number); return h * 60 + m; }
  // For bedtimes, treat early-morning hours (before noon) as "after midnight" = late.
  function bedMins(t) { const m = mins(t); return m == null ? null : (m < 12 * 60 ? m + 1440 : m); }
  function fmtMins(m) { m = ((m % 1440) + 1440) % 1440; return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`; }
  function nowHHMM() { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; }

  // ---------- commitment status ----------
  function log(k) { return state.logs[k] || { done: {}, times: {} }; }
  function ensureLog(k) {
    if (!state.logs[k]) state.logs[k] = { done: {}, times: {}, present: '', next: '' };
    const l = state.logs[k];
    l.done = l.done || {}; l.times = l.times || {};
    return l;
  }
  function isDone(c, k) {
    const l = log(k);
    if (c.type === 'time') {
      const t = l.times && l.times[c.id];
      if (!t) return false;
      if (c.kind === 'bed') return bedMins(t) <= bedMins(c.target) + GRACE_MIN;
      return mins(t) <= mins(c.target) + GRACE_MIN;
    }
    if (c.type === 'journal') return !!((l.present || '').trim() && (l.next || '').trim());
    return !!(l.done && l.done[c.id]);
  }
  function isLogged(c, k) {
    const l = log(k);
    if (c.type === 'time') return !!(l.times && l.times[c.id]);
    return isDone(c, k);
  }
  function dayScore(k) {
    const cs = state.commitments;
    if (!cs.length) return 0;
    return cs.filter(c => isDone(c, k)).length / cs.length;
  }

  // ---------- utils ----------
  const $ = sel => document.querySelector(sel);
  const app = $('#app');
  function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  }
  function uid() { return Math.random().toString(36).slice(2, 9); }
  function newGoal(title) {
    const g = { id: uid(), icon: iconFor(title), title, deadline: '', created: todayKey() };
    state.goals.push(g); return g;
  }
  function setTaskDone(s, on) { s.done = on; s.doneOn = on ? todayKey() : ''; }
  let toastTimer;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 1800);
  }
  function debounce(fn, ms) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }
  const saveSoon = debounce(save, 300);

  // =====================================================================
  //  RENDER
  // =====================================================================
  function render(keep) {
    const tabs = $('#tabs');
    if (!state.profile) { tabs.hidden = true; renderOnboarding(); return; }
    tabs.hidden = false;
    const tabOf = ['progress', 'direction', 'settings'].includes(ui.tab) ? 'more' : ui.tab;
    tabs.querySelectorAll('.tab').forEach(b => b.classList.toggle('on', b.dataset.tab === tabOf));
    const sub = ['progress', 'direction', 'settings'].includes(ui.tab);
    ({ today: renderToday, gym: renderGym, meals: renderMeals, more: renderMore, progress: renderProgress, goals: renderGoals, direction: renderDirection, settings: renderSettings })[ui.tab]();
    if (sub) app.insertAdjacentHTML('afterbegin', '<button class="btn sm ghost" data-act="more" data-to="more" style="margin-bottom:8px">‹ More</button>');
    if (!keep) window.scrollTo(0, 0);
  }

  // ---------- Onboarding ----------
  let draft = null;
  function renderOnboarding() {
    if (!draft) {
      draft = {
        name: '', start: todayKey(), length: 66,
        bed: '22:30', wake: '06:00', northStar: '',
      };
    }
    if (ui.onbStep === 0) {
      app.innerHTML = `
        <div class="onb">
          <h1>Reset your clock<br>and your direction.</h1>
          <p class="muted">A ${draft.length}-day program built from your own commitments. Everything stays on this phone.</p>
          <label class="field"><span>What should I call you?</span>
            <input type="text" id="o-name" value="${esc(draft.name)}" placeholder="Your name" autocomplete="off"></label>
          <div class="row">
            <label class="field grow"><span>Bedtime target</span><input type="time" id="o-bed" value="${draft.bed}"></label>
            <label class="field grow"><span>Wake-up target</span><input type="time" id="o-wake" value="${draft.wake}"></label>
          </div>
          <div class="row">
            <label class="field grow"><span>Start date</span><input type="date" id="o-start" value="${draft.start}"></label>
            <label class="field" style="width:110px"><span>Days</span><input type="number" id="o-len" min="7" max="365" value="${draft.length}"></label>
          </div>
          <label class="field"><span>Where do you want to be heading? (you can refine this later)</span>
            <textarea id="o-star" placeholder="e.g. Rested, fit, and working every day on the one thing that moves my life forward.">${esc(draft.northStar)}</textarea></label>
          <div style="margin-top:22px"><button class="btn primary" data-act="onb-next">Continue</button></div>
        </div>`;
      return;
    }
    const end = addDays(draft.start, draft.length - 1);
    const name = draft.name.trim() || 'You';
    app.innerHTML = `
      <div class="onb center">
        <div class="check">✓</div>
        <h1>${esc(name)}, in ${draft.length} days you'll have a new rhythm and a clear direction.</h1>
        <p class="muted" style="margin-top:14px">Your reset completes on</p>
        <div><span class="date-badge">${fmtDate(end)}</span></div>
        <ul class="promise">
          <li>Asleep by <b>${draft.bed}</b>, up by <b>${draft.wake}</b> — a body clock you can trust</li>
          <li>Moving <b>every day</b> and eating clean</li>
          <li>Less phone, <b>more present</b></li>
          <li>One <b>next step</b> toward your direction, every single day</li>
        </ul>
        <button class="btn primary" data-act="onb-start">Start my reset</button>
        <p><button class="btn ghost sm" data-act="onb-back" style="margin-top:12px">Back</button></p>
      </div>`;
  }
  function readOnbFields() {
    draft.name = $('#o-name').value;
    draft.bed = $('#o-bed').value || '22:30';
    draft.wake = $('#o-wake').value || '06:00';
    draft.start = $('#o-start').value || todayKey();
    draft.length = Math.min(365, Math.max(7, parseInt($('#o-len').value, 10) || 66));
    draft.northStar = $('#o-star').value;
  }

  // ---------- Today ----------
  function renderToday() {
    const p = state.profile;
    const t = todayKey();
    if (ui.day < p.start) ui.day = p.start;
    if (ui.day > lastTrackedKey()) ui.day = lastTrackedKey();
    const k = ui.day < p.start ? p.start : ui.day;
    const n = dayNum(k);
    const notStarted = t < p.start;
    const finished = t > endKey();
    const l = log(k);
    const score = dayScore(k);
    const doneCount = state.commitments.filter(c => isDone(c, k)).length;

    const R = 62, C = 2 * Math.PI * R;
    const ring = `
      <svg class="ring" viewBox="0 0 150 150" aria-label="${doneCount} of ${state.commitments.length} done">
        <defs><linearGradient id="rg" x1="0" x2="1"><stop offset="0" stop-color="#ff7a59"/><stop offset="1" stop-color="#ffb547"/></linearGradient></defs>
        <circle cx="75" cy="75" r="${R}" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="12"/>
        <circle cx="75" cy="75" r="${R}" fill="none" stroke="url(#rg)" stroke-width="12" stroke-linecap="round"
          stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - score)}" transform="rotate(-90 75 75)" style="transition:stroke-dashoffset .4s"/>
        <text x="75" y="72" text-anchor="middle" font-size="30">${doneCount}/${state.commitments.length}</text>
        <text x="75" y="96" text-anchor="middle" font-size="12" style="fill:var(--muted);font-weight:500">done</text>
      </svg>`;

    const banner = notStarted
      ? `<div class="card center"><b>Your reset starts ${fmtDay(p.start)}.</b><p class="muted small">You can still fill in Day 1 early.</p></div>`
      : finished
        ? `<div class="card center"><b>🎉 You completed ${p.length} days.</b><p class="muted small">Start another round in Settings, or keep going.</p></div>`
        : '';

    const habits = state.commitments.map(c => {
      const done = isDone(c, k);
      const logged = isLogged(c, k);
      const cls = done ? 'done' : (logged ? 'miss' : '');
      if (c.type === 'time') {
        const v = (l.times && l.times[c.id]) || '';
        const sub = c.kind === 'bed' ? `Lights out by ${c.target}` : `Up by ${c.target}`;
        return `
          <div class="habit ${cls}" data-id="${c.id}">
            <div class="ico">${esc(c.icon)}</div>
            <div class="lbl"><b>${esc(c.label)}</b><small>${sub}${v ? (done ? ' · on time' : ' · late') : ''}</small></div>
            <input type="time" data-time="${c.id}" value="${v}" aria-label="${esc(c.label)} time">
            ${v ? '' : `<button class="btn sm" data-act="now" data-id="${c.id}">Now</button>`}
          </div>`;
      }
      if (c.type === 'journal') {
        return `
          <div class="habit ${cls}" data-act="goto-journal">
            <div class="ico">${esc(c.icon)}</div>
            <div class="lbl"><b>${esc(c.label)}</b><small>${done ? 'Written' : 'Fill in below'}</small></div>
            <div class="chk">${done ? '✓' : ''}</div>
          </div>`;
      }
      return `
        <div class="habit ${cls}" data-act="toggle" data-id="${c.id}" role="checkbox" aria-checked="${done}">
          <div class="ico">${esc(c.icon)}</div>
          <div class="lbl"><b>${esc(c.label)}</b><small>${done ? 'Done' : 'Tap when done'}</small></div>
          <div class="chk">${done ? '✓' : ''}</div>
        </div>`;
    }).join('');

    const isToday = k === t;
    const goalOf = s => state.goals.find(g => g.id === s.goalId);
    const dueTasks = state.steps.filter(s => s.due && ((!s.done && s.due <= k) || (s.done && s.doneOn === k)));
    dueTasks.sort((a, b) => (a.done - b.done) || (a.due < b.due ? -1 : 1));
    const taskRows = dueTasks.map(s => {
      const g = goalOf(s);
      const late = !s.done && s.due < k;
      return `
        <div class="habit ${s.done ? 'done' : ''}" data-act="toggle-task" data-id="${s.id}" role="checkbox" aria-checked="${s.done}">
          <div class="ico">${esc(g ? g.icon : '🎯')}</div>
          <div class="lbl"><b>${esc(s.text)}</b><small>${esc(g ? g.title : '')}${late ? ` · <span class="late">was due ${fmtDate(s.due, false)}</span>` : ''}</small></div>
          <div class="chk">${s.done ? '✓' : ''}</div>
        </div>`;
    }).join('');
    const tasksBlock = `
      <h2>Tasks for ${isToday ? 'today' : 'this day'} <span class="muted small">(${dueTasks.filter(s => !s.done).length} open)</span></h2>
      ${taskRows || `<div class="card"><p class="muted small" style="margin:0">No tasks due. Give a task a due date in <a href="#" data-act="tab-goals">Goals</a> and it shows up here.</p></div>`}`;
    const goalOpts = state.goals.map(g => `<option value="${g.id}">${esc(g.icon)} ${esc(g.title)}</option>`).join('');
    app.innerHTML = `
      <div class="hero">
        <span class="pill accent">Day ${Math.max(1, Math.min(n, p.length))} of ${p.length}</span>
        ${ring}
      </div>
      <div class="daynav">
        <button data-act="prev" ${k <= p.start ? 'disabled' : ''} aria-label="Previous day">‹</button>
        <div class="center"><b>${isToday ? 'Today' : fmtDay(k)}</b><div class="muted small">${isToday ? fmtDay(k) : 'Editing a past day'}</div></div>
        <button data-act="next" ${k >= lastTrackedKey() ? 'disabled' : ''} aria-label="Next day">›</button>
      </div>
      ${banner}
      <h2>Commitments</h2>
      ${habits}
      ${planBlock(k)}
      ${tasksBlock}
      <h2 id="journal">Present &amp; next</h2>
      <div class="card">
        <label class="field" style="margin-top:0"><span>Right now — what am I focused on? What matters today?</span>
          <textarea data-j="present" placeholder="Be here. One or two lines.">${esc(l.present || '')}</textarea></label>
        <label class="field"><span>Next — one concrete step toward where I'm heading</span>
          <textarea data-j="next" placeholder="e.g. Spend 45 min on the course I keep postponing.">${esc(l.next || '')}</textarea></label>
        <div class="row" style="margin-top:10px">
          ${goalOpts ? `<select id="push-goal" class="grow" aria-label="Goal">${goalOpts}</select>` : ''}
          <button class="btn sm ghost" data-act="push-step">＋ Add as task</button>
        </div>
      </div>
      ${state.northStar ? `<div class="card" style="margin-top:12px"><div class="muted small">Heading toward</div><div class="northstar">${esc(state.northStar)}</div></div>` : ''}
    `;
  }

  // ---------- Progress ----------
  function weeklyCounts(filter) {
    const p = state.profile;
    const weeks = Math.ceil(p.length / 7);
    const last = lastTrackedKey();
    const out = [];
    for (let w = 0; w < weeks; w++) {
      let met = 0, days = 0, future = true;
      for (let d = 0; d < 7; d++) {
        const idx = w * 7 + d;
        if (idx >= p.length) break;
        const k = addDays(p.start, idx);
        days++;
        if (k <= last && k >= p.start && todayKey() >= p.start) {
          future = false;
          met += filter(k);
        }
      }
      out.push({ week: w + 1, met, days, future });
    }
    return out;
  }

  function barChart(data, maxY, yLabel) {
    const W = 340, H = 190, L = 34, B = 26, T = 14, Rt = 8;
    const iw = W - L - Rt, ih = H - T - B;
    const bw = iw / data.length;
    const y = v => T + ih - (v / maxY) * ih;
    const ticks = [0, Math.round(maxY / 2), maxY];
    let s = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(yLabel)}">
      <defs><linearGradient id="barGrad" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff7a59"/><stop offset="1" stop-color="#ffb547"/></linearGradient></defs>`;
    ticks.forEach(tk => {
      s += `<line class="grid" x1="${L}" x2="${W - Rt}" y1="${y(tk)}" y2="${y(tk)}"/>
            <text class="axis" x="${L - 6}" y="${y(tk) + 4}" text-anchor="end">${tk}</text>`;
    });
    data.forEach((d, i) => {
      const x = L + i * bw + bw * 0.18, w = bw * 0.64;
      if (d.future) {
        s += `<rect class="bar future" x="${x}" y="${y(d.days)}" width="${w}" height="${ih - (y(d.days) - T)}" rx="4"/>`;
      } else {
        const h = Math.max(2, ih - (y(d.met) - T));
        s += `<rect class="bar" x="${x}" y="${T + ih - h}" width="${w}" height="${h}" rx="4"/>`;
        s += `<text class="val" x="${x + w / 2}" y="${T + ih - h - 4}" text-anchor="middle">${d.met}</text>`;
      }
      s += `<text class="axis" x="${x + w / 2}" y="${H - 8}" text-anchor="middle">W${d.week}</text>`;
    });
    return s + '</svg>';
  }

  function timeChart(c) {
    // Last 21 tracked days of logged times vs target.
    const p = state.profile;
    const last = lastTrackedKey();
    const pts = [];
    for (let i = 20; i >= 0; i--) {
      const k = addDays(last, -i);
      if (k < p.start) continue;
      const t = log(k).times && log(k).times[c.id];
      pts.push({ k, m: t ? (c.kind === 'bed' ? bedMins(t) : mins(t)) : null });
    }
    const vals = pts.filter(x => x.m != null).map(x => x.m);
    if (vals.length < 2) return `<p class="muted small">Log at least 2 days of ${c.kind === 'bed' ? 'bedtimes' : 'wake times'} to see your trend.</p>`;
    const tgt = c.kind === 'bed' ? bedMins(c.target) : mins(c.target);
    let lo = Math.min(tgt, ...vals) - 30, hi = Math.max(tgt, ...vals) + 30;
    lo = Math.floor(lo / 30) * 30; hi = Math.ceil(hi / 30) * 30;
    const W = 340, H = 180, L = 44, B = 22, T = 12, Rt = 8;
    const iw = W - L - Rt, ih = H - T - B;
    const x = i => L + (pts.length === 1 ? iw / 2 : (i / (pts.length - 1)) * iw);
    const y = m => T + ((m - lo) / (hi - lo)) * ih; // earlier = higher on chart
    let s = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(c.label)} times">`;
    const step = (hi - lo) / 3;
    for (let i = 0; i <= 3; i++) {
      const m = lo + step * i;
      s += `<line class="grid" x1="${L}" x2="${W - Rt}" y1="${y(m)}" y2="${y(m)}"/>
            <text class="axis" x="${L - 6}" y="${y(m) + 4}" text-anchor="end">${fmtMins(Math.round(m))}</text>`;
    }
    s += `<line class="target" x1="${L}" x2="${W - Rt}" y1="${y(tgt)}" y2="${y(tgt)}"/>`;
    let path = '', pen = false;
    pts.forEach((pt, i) => {
      if (pt.m == null) { pen = false; return; }
      path += `${pen ? 'L' : 'M'}${x(i).toFixed(1)},${y(pt.m).toFixed(1)} `;
      pen = true;
    });
    s += `<path class="line" d="${path}"/>`;
    pts.forEach((pt, i) => { if (pt.m != null) s += `<circle class="dot" cx="${x(i)}" cy="${y(pt.m)}" r="3.5"/>`; });
    s += `<text class="axis" x="${L}" y="${H - 4}">${fmtDate(pts[0].k, false)}</text>
          <text class="axis" x="${W - Rt}" y="${H - 4}" text-anchor="end">${fmtDate(pts[pts.length - 1].k, false)}</text>`;
    const avg = Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
    return s + `</svg><p class="muted small">Green dashed line = target ${c.target}. Average: <b>${fmtMins(avg)}</b>. Higher on the chart = earlier.</p>`;
  }

  function streak() {
    // consecutive days (ending today or yesterday) with >= 80% done
    const p = state.profile;
    let k = lastTrackedKey(), n = 0;
    if (dayScore(k) < 0.8) k = addDays(k, -1); // today may still be in progress
    while (k >= p.start && dayScore(k) >= 0.8) { n++; k = addDays(k, -1); }
    return n;
  }

  function renderProgress() {
    const p = state.profile;
    const last = lastTrackedKey();
    const started = todayKey() >= p.start;
    const elapsed = started ? diffDays(p.start, last) + 1 : 0;
    let total = 0;
    for (let i = 0; i < elapsed; i++) total += dayScore(addDays(p.start, i));
    const pct = elapsed ? Math.round((total / elapsed) * 100) : 0;

    const sel = ui.chart === 'all' ? null : state.commitments.find(c => c.id === ui.chart);
    if (ui.chart !== 'all' && !sel) ui.chart = 'all';

    const chips = [`<button class="chip ${ui.chart === 'all' ? 'on' : ''}" data-chart="all">All</button>`]
      .concat(state.commitments.map(c => `<button class="chip ${ui.chart === c.id ? 'on' : ''}" data-chart="${c.id}">${esc(c.icon)} ${esc(c.label)}</button>`))
      .join('');

    let chartHtml;
    if (!sel) {
      const data = weeklyCounts(k => (dayScore(k) >= 0.8 ? 1 : 0));
      chartHtml = `<h3>Strong days per week <span class="muted small">(80%+ of commitments)</span></h3>${barChart(data, 7, 'Strong days per week')}`;
    } else {
      const data = weeklyCounts(k => (isDone(sel, k) ? 1 : 0));
      chartHtml = `<h3>${esc(sel.label)} · days per week</h3>${barChart(data, 7, sel.label + ' days per week')}`;
      if (sel.type === 'time') chartHtml += `<h3 style="margin-top:16px">${sel.kind === 'bed' ? 'Bedtime' : 'Wake time'} · last 3 weeks</h3>${timeChart(sel)}`;
    }

    let heat = '';
    for (let i = 0; i < p.length; i++) {
      const k = addDays(p.start, i);
      let style = '';
      if (started && k <= last) {
        const sc = dayScore(k);
        const v = sel ? (isDone(sel, k) ? 1 : 0) : sc;
        style = v > 0 ? `background: rgba(255, 160, 70, ${0.15 + 0.85 * v}); color: rgba(20,14,8,${v > 0.5 ? 0.8 : 0.5})` : 'background: rgba(255,107,107,.12)';
      }
      heat += `<div class="${k === todayKey() ? 'today' : ''}" style="${style}" title="${fmtDate(k)}" data-goto="${k}">${i + 1}</div>`;
    }

    app.innerHTML = `
      <h1>Progress</h1>
      <p class="muted">${started ? `Day ${Math.min(elapsed, p.length)} of ${p.length} · finishes ${fmtDate(endKey())}` : `Starts ${fmtDate(p.start)}`}</p>
      <div class="stats" style="margin-top:14px">
        <div class="card stat"><b>${streak()}</b><span>day streak</span></div>
        <div class="card stat"><b>${pct}%</b><span>kept overall</span></div>
        <div class="card stat"><b>${Math.max(0, p.length - elapsed)}</b><span>days left</span></div>
      </div>
      <h2>By commitment</h2>
      <div class="chips">${chips}</div>
      <div class="card">${chartHtml}</div>
      <h2>${p.length}-day map</h2>
      <div class="card"><div class="heat">${heat}</div>
        <p class="muted small" style="margin-top:10px">Brighter = more kept. Tap a day to open it.</p></div>
    `;
  }

  // ---------- Direction ----------
  function renderDirection() {
    const entries = Object.keys(state.logs)
      .filter(k => (state.logs[k].present || '').trim() || (state.logs[k].next || '').trim())
      .sort().reverse().slice(0, 60)
      .map(k => {
        const l = state.logs[k];
        return `<div class="entry"><div class="d">DAY ${dayNum(k)} · ${fmtDay(k).toUpperCase()}</div>
          ${l.present ? `<p><span class="muted">Now:</span> ${esc(l.present)}</p>` : ''}
          ${l.next ? `<p><span class="muted">Next:</span> ${esc(l.next)}</p>` : ''}</div>`;
      }).join('');
    const open = state.steps.filter(s => !s.done).length;

    app.innerHTML = `
      <h1>Direction</h1>
      <p class="muted">Resetting your clock is half of it. The other half is knowing where you're going — and taking the next step.</p>
      <div class="card" style="margin-top:14px">
        <label class="field" style="margin-top:0"><span>Where I'm heading (my north star)</span>
          <textarea data-d="northStar" placeholder="In a year I want to be…">${esc(state.northStar)}</textarea></label>
        <label class="field"><span>Why it matters to me</span>
          <textarea data-d="why" placeholder="Because…">${esc(state.why)}</textarea></label>
      </div>
      <div class="card row between" style="margin-top:12px">
        <div><b>${state.goals.length} goal${state.goals.length === 1 ? '' : 's'}</b><div class="muted small">${open} open task${open === 1 ? '' : 's'}</div></div>
        <button class="btn sm" data-act="tab-goals">Open Goals ›</button>
      </div>
      <h2>Daily log</h2>
      <div class="card">${entries || '<p class="muted small">Your daily "present & next" notes will collect here.</p>'}</div>
    `;
  }

  // ---------- Goals ----------
  function goalStats(g) {
    const ts = state.steps.filter(s => s.goalId === g.id);
    const done = ts.filter(s => s.done).length;
    return { total: ts.length, done, pct: ts.length ? Math.round((done / ts.length) * 100) : 0 };
  }
  function taskRow(s) {
    const t = todayKey();
    let dueTxt = '';
    if (s.due && !s.done) {
      dueTxt = s.due < t ? `<span class="late">overdue · ${fmtDate(s.due, false)}</span>`
        : s.due === t ? '<span class="due-today">today</span>' : fmtDate(s.due, false);
    } else if (s.done && s.doneOn) dueTxt = `done ${fmtDate(s.doneOn, false)}`;
    return `
      <div class="step ${s.done ? 'done' : ''}">
        <input type="checkbox" data-step="${s.id}" ${s.done ? 'checked' : ''} aria-label="Mark task done">
        <div class="grow"><span>${esc(s.text)}</span>${dueTxt ? `<div class="muted small">${dueTxt}</div>` : ''}</div>
        ${s.done ? '' : `<label class="due-btn" title="Due date">📅<input type="date" data-due="${s.id}" value="${s.due || ''}" aria-label="Due date"></label>`}
        <button class="x" data-act="del-step" data-id="${s.id}" aria-label="Delete task">×</button>
      </div>`;
  }
  function renderGoals() {
    if (ui.goal && !state.goals.some(g => g.id === ui.goal)) ui.goal = null;
    if (ui.goal) return renderGoalDetail(state.goals.find(g => g.id === ui.goal));

    const cards = state.goals.map(g => {
      const st = goalStats(g);
      const nextT = state.steps.find(s => s.goalId === g.id && !s.done);
      return `
        <div class="goal card" data-act="open-goal" data-id="${g.id}">
          <div class="row">
            <div class="gico">${esc(g.icon)}</div>
            <div class="grow" style="min-width:0">
              <b>${esc(g.title)}</b>
              <div class="muted small">${st.done}/${st.total} tasks${g.deadline ? ` · by ${fmtDate(g.deadline)}` : ''}</div>
            </div>
            <span class="muted">›</span>
          </div>
          <div class="bar-bg"><div class="bar-fill" style="width:${st.pct}%"></div></div>
          ${nextT ? `<div class="muted small" style="margin-top:8px">Next: ${esc(nextT.text)}</div>` : ''}
        </div>`;
    }).join('');

    app.innerHTML = `
      <h1>Goals</h1>
      <p class="muted">Each goal gets its own task list. Give a task a date and it shows up on Today.</p>
      <div class="card" style="margin-top:14px">
        <div class="row">
          <input type="text" id="new-goal" class="grow" placeholder="New goal, e.g. Get fit, Learn SQL, Save ₹1L" autocomplete="off">
          <button class="btn sm" data-act="add-goal">Add</button>
        </div>
      </div>
      <div style="margin-top:12px">${cards || '<div class="card"><p class="muted small" style="margin:0">No goals yet. Add one above, then add tasks or tap 💡 for ideas.</p></div>'}</div>
    `;
  }
  function renderGoalDetail(g) {
    const ts = state.steps.filter(s => s.goalId === g.id);
    const open = ts.filter(s => !s.done).sort((a, b) => (a.due || '9999') < (b.due || '9999') ? -1 : 1);
    const done = ts.filter(s => s.done);
    const st = goalStats(g);
    const ideas = ui.suggest && ui.suggest.goal === g.id ? ui.suggest.list : null;
    const editing = ui.editGoal === g.id;

    app.innerHTML = `
      <button class="btn sm ghost" data-act="close-goal">‹ All goals</button>
      ${editing ? `
        <div class="card" style="margin-top:14px">
          <div class="row">
            <input class="emoji-in" data-g="icon" value="${esc(g.icon)}" maxlength="4" aria-label="Icon">
            <input type="text" data-g="title" class="grow" value="${esc(g.title)}" aria-label="Goal name">
          </div>
          <label class="field"><span>Target date (optional)</span><input type="date" data-g="deadline" value="${g.deadline || ''}"></label>
          <div class="row between" style="margin-top:12px">
            <button class="btn sm danger" data-act="del-goal" data-id="${g.id}">Delete goal</button>
            <button class="btn sm" data-act="done-edit">Done</button>
          </div>
        </div>` : `
        <div class="row" style="margin-top:14px">
          <div class="gico lg">${esc(g.icon)}</div>
          <div class="grow" style="min-width:0">
            <h1 style="margin:0">${esc(g.title)}</h1>
            <div class="muted small">${st.done}/${st.total} tasks done${g.deadline ? ` · by ${fmtDate(g.deadline)}` : ''}</div>
          </div>
          <button class="btn sm ghost" data-act="edit-goal" data-id="${g.id}" aria-label="Edit goal">✎</button>
        </div>
        <div class="bar-bg" style="margin-top:12px"><div class="bar-fill" style="width:${st.pct}%"></div></div>`}

      <h2>Add a task</h2>
      <div class="card">
        <input type="text" id="new-task" placeholder="A small, concrete action" autocomplete="off">
        <div class="row" style="margin-top:10px">
          <label class="field grow" style="margin-top:0"><span>Due (optional)</span><input type="date" id="new-task-due"></label>
          <button class="btn sm" data-act="add-task" data-id="${g.id}" style="align-self:flex-end">Add task</button>
        </div>
        <div class="row" style="margin-top:12px">
          <button class="btn sm ghost grow" data-act="suggest" data-id="${g.id}">💡 ${ideas ? 'More ideas' : 'Suggest tasks'}</button>
        </div>
        ${ideas ? `<div class="ideas">${ideas.length ? ideas.map((x, i) => `
          <div class="idea"><span>${esc(x)}</span>
            <button class="btn sm" data-act="take-idea" data-i="${i}" data-id="${g.id}">＋</button></div>`).join('')
          : '<p class="muted small">You already have all my ideas for this one. Add your own above.</p>'}</div>` : ''}
      </div>

      <h2>Tasks <span class="muted small">(${open.length} open)</span></h2>
      <div class="card">
        ${open.map(taskRow).join('') || '<p class="muted small" style="margin:0">No open tasks. Add one, or tap 💡 Suggest tasks.</p>'}
        ${done.length ? `<details style="margin-top:8px"><summary class="muted small">${done.length} completed</summary>${done.map(taskRow).join('')}</details>` : ''}
      </div>
    `;
  }

  // =====================================================================
  //  PLAN: gym routine + meal plan (data in schedule.js → window.Plan)
  // =====================================================================
  const P = window.Plan;
  const CATS = { meal: '🍽', water: '💧', gym: '🏋️', prep: '🔪', log: '📝', weekly: '🛒', monthly: '📅', setup: '🧰' };
  const CAT_NAMES = { meal: 'Meals & snacks', water: 'Water', gym: 'Gym session', prep: 'Night-before prep', log: 'Weigh-in & daily log', weekly: 'Weekly tasks (groceries, prep, review)', monthly: 'Fortnightly & monthly checks', setup: 'First-week setup' };
  function planCfg() { const p = state.plan; return { start: p.start, gymTime: p.gymTime, notify: p.notify, leadMin: p.leadMin, today: todayKey() }; }
  function dayChecks(k) { return state.plan.checks[k] || {}; }
  function isChk(k, id) { return !!dayChecks(k)[id]; }
  function setChk(k, id, on) {
    const c = state.plan.checks[k] = state.plan.checks[k] || {};
    if (on) c[id] = true; else delete c[id];
  }
  function itemDone(k, it) { return isChk(k, it.id); }

  function planRow(k, it, opts = {}) {
    const done = itemDone(k, it);
    const open = ui.open === k + '|' + it.id;
    const nowNext = opts.next === it.id;
    const subs = (it.items || []).map((x, i) => {
      const sid = it.id + ':' + i; const on = isChk(k, sid);
      return `<label class="sub-chk"><input type="checkbox" data-pchk="${esc(sid)}" data-k="${k}" ${on ? 'checked' : ''}><span>${esc(x)}</span></label>`;
    }).join('');
    const subCount = (it.items || []).length;
    const subDone = (it.items || []).filter((x, i) => isChk(k, it.id + ':' + i)).length;
    return `
      <div class="pl ${done ? 'done' : ''} ${nowNext ? 'next' : ''} cat-${it.cat}">
        <div class="pl-main" data-act="pl-open" data-id="${esc(it.id)}" data-k="${k}">
          <div class="pl-time">${it.time}</div>
          <div class="pl-body">
            <b>${CATS[it.cat] || ''} ${esc(it.title)}</b>
            <small>${nowNext ? '<span class="due-today">Up next · </span>' : ''}${esc(it.detail || '')}${subCount ? ` · ${subDone}/${subCount}` : ''}</small>
          </div>
          <button class="pl-chk" data-act="pl-tick" data-id="${esc(it.id)}" data-k="${k}" aria-label="Mark ${esc(it.title)} done">${done ? '✓' : ''}</button>
        </div>
        ${open ? `<div class="pl-subs">${subs || ''}${it.gym != null ? `<button class="btn sm ghost" data-act="goto-gym" data-dow="${it.gym}">Open today’s workout ›</button>` : ''}${!subs && it.gym == null ? '<p class="muted small" style="margin:0">Nothing more to tick — tap the circle when done.</p>' : ''}</div>` : ''}
      </div>`;
  }

  function nextUpId(k, items) {
    if (k !== todayKey()) return null;
    const now = nowHHMM();
    const nx = items.find(it => !itemDone(k, it) && addMinS(it.time, it.min || 5) >= now);
    return nx ? nx.id : null;
  }
  function addMinS(t, m) { return fmtMins(mins(t) + m); }

  function activeTriggers() { return state.plan.triggers.filter(t => !t.closed); }
  function triggerCard(t) {
    const def = P.TRIGGERS.find(x => x.id === t.code);
    return `
      <div class="card trig">
        <div class="row between"><b>${esc(def.id)} · ${esc(def.title)}</b><span class="muted small">Due: ${esc(def.due)}</span></div>
        <div class="muted small" style="margin-top:2px">Because: ${esc(def.trigger)} · started ${fmtDate(t.created, false)}</div>
        <div style="margin-top:8px">${def.items.map((x, i) => `<label class="sub-chk"><input type="checkbox" data-tchk="${t.id}" data-i="${i}" ${t.checks[i] ? 'checked' : ''}><span>${esc(x)}</span></label>`).join('')}</div>
        <div class="row" style="margin-top:10px"><button class="btn sm" data-act="trig-close" data-id="${t.id}">Done — close it</button></div>
      </div>`;
  }

  function planBlock(k) {
    const items = P.itemsForDate(k, planCfg());
    if (!items.length) return '';
    const done = items.filter(it => itemDone(k, it)).length;
    const nx = nextUpId(k, items);
    const trig = activeTriggers();
    return `
      <h2 id="plan">${k === todayKey() ? 'Today’s plan' : 'Plan for this day'} <span class="muted small">(${done}/${items.length} done)</span></h2>
      <div class="pl-list">${items.map(it => planRow(k, it, { next: nx })).join('')}</div>
      ${trig.length ? `<h2>Open trigger tasks</h2>${trig.map(triggerCard).join('')}` : ''}
      ${!state.plan.alertsAsked ? `<div class="card hint" style="margin-top:12px"><b>🔔 Want reminders for these?</b><p class="muted small">Add them to your iPhone Calendar so they pop up at the right time, even when the app is closed.</p><button class="btn sm" data-act="goto-reminders">Set up reminders</button> <button class="btn sm ghost" data-act="hide-hint">Not now</button></div>` : ''}`;
  }

  // ---------- Gym ----------
  function gymDateFor(dow) { return addDays(P.mondayOf(todayKey()), (dow + 6) % 7); }
  function renderGym() {
    if (ui.gymDay == null) ui.gymDay = new Date().getDay();
    const dow = ui.gymDay;
    const g = P.GYM[dow];
    const k = gymDateFor(dow);
    const wk = P.programWeek(k, state.plan.start);
    const early = wk >= 1 && wk <= 2;
    const rounds = early ? 2 : 3;
    const done = isChk(k, 'GYM');
    const chk = (id, text) => `<label class="sub-chk"><input type="checkbox" data-pchk="${esc(id)}" data-k="${k}" ${isChk(k, id) ? 'checked' : ''}><span>${text}</span></label>`;
    const list = (pre, arr) => arr.map((x, i) => chk(pre + i, esc(x))).join('');

    const order = [1, 2, 3, 4, 5, 6, 0];
    const chips = order.map(d => `<button class="chip ${d === dow ? 'on' : ''}" data-gday="${d}">${P.DAYS[d]}${d === new Date().getDay() ? ' •' : ''}</button>`).join('');

    let body = '';
    if (g.gym && !g.noWarm) body += `<h3 class="sec">Warm-up · 7 min</h3>${list('g:wu:', P.WARMUP)}${g.warmExtra ? chk('g:wux', esc(g.warmExtra)) : ''}`;
    g.sections.forEach((s, si) => {
      body += `<h3 class="sec">${esc(s.title.replace('3 rounds', rounds + ' rounds'))}</h3>`;
      if (s.note) body += `<p class="muted small">${esc(s.note)}</p>`;
      if (s.items) body += list(`g:s${si}:`, s.items);
      if (s.table) body += s.table.map((r, ri) => `
        <div class="ex">
          <div class="ex-top"><b>${esc(r[0])}</b><span class="pill">${esc(r[1])}</span></div>
          <div class="muted small">${esc(r[2])}</div>
          <div class="rounds">${Array.from({ length: rounds }, (_, n) => { const id = `g:s${si}:r${ri}:${n}`; return `<label class="rbox ${isChk(k, id) ? 'on' : ''}"><input type="checkbox" data-pchk="${id}" data-k="${k}" ${isChk(k, id) ? 'checked' : ''}>R${n + 1}</label>`; }).join('')}</div>
        </div>`).join('');
      if (s.rowTimes) {
        const t = (state.plan.gymlog[k] || {}).row || ['', '', ''];
        body += `<div class="row" style="margin-top:8px">${[0, 1, 2].map(i => `<label class="field grow" style="margin-top:0"><span>500 m #${i + 1}</span><input type="text" inputmode="numeric" placeholder="1:55" data-rowt="${i}" data-k="${k}" value="${esc(t[i] || '')}"></label>`).join('')}</div>`;
        const prev = (state.plan.gymlog[addDays(k, -7)] || {}).row;
        if (prev && prev.some(Boolean)) body += `<p class="muted small">Last week: ${prev.map(x => esc(x || '–')).join(' · ')} — try to beat them.</p>`;
      }
      if (s.activity) {
        const a = (state.plan.gymlog[k] || {}).activity || '';
        const last = (state.plan.gymlog[addDays(k, -7)] || {}).activity;
        body += `<label class="field"><span>What did you do? ${last ? `(last week: ${esc(last)})` : ''}</span><input type="text" data-act-log data-k="${k}" value="${esc(a)}" placeholder="e.g. Badminton 60 min"></label>`;
      }
    });
    if (g.warn) body += `<p class="warn">${esc(g.warn)}</p>`;
    if (g.gym && !g.noCool) body += `<h3 class="sec">Cool-down · 5 min</h3>${list('g:cd:', P.COOLDOWN)}${g.coolText ? `<p class="muted small">${esc(g.coolText)}</p>` : ''}`;
    else if (g.coolText) body += `<h3 class="sec">Cool-down</h3>${chk('g:cd:0', esc(g.coolText))}`;
    if (g.after) body += `<h3 class="sec">After</h3>${list('g:af:', g.after)}`;

    const cp = state.plan.checkpoints;
    app.innerHTML = `
      <h1>Gym</h1>
      <p class="muted">Week ${wk < 1 ? '0 (not started)' : wk} · ${early ? 'Weeks 1–2: 2 rounds, cardio about a third shorter' : 'Full version: 3 rounds'}</p>
      <div class="chips" style="margin-top:10px">${chips}</div>
      <div class="card">
        <div class="row between">
          <div><div class="muted small">${P.DAYS[dow]} · ${fmtDate(k, false)} · ${g.gym ? state.plan.gymTime : 'rest'}</div><h2 style="margin:2px 0 0">${esc(g.name)}</h2></div>
          <span class="pill accent">${esc(g.dur)} · ${esc(g.effort)}</span>
        </div>
        <p class="muted small" style="margin-top:8px">${esc(g.intro)}</p>
        ${body}
        <button class="btn ${done ? 'ghost' : 'primary'}" style="margin-top:16px;width:100%" data-act="gym-done" data-k="${k}">${done ? '✓ Session done — tap to undo' : 'Mark session done'}</button>
      </div>
      <h2>Daily habits</h2>
      <div class="card">${P.GYM_HABITS.map(h => `<p class="small">• ${esc(h)}</p>`).join('')}</div>
      <h2>Choosing weights</h2>
      <div class="card"><p class="small">${esc(P.GYM_WEIGHTS)}</p></div>
      <h2>Checkpoints <span class="muted small">(test in week 1 and week 8)</span></h2>
      <div class="card">
        ${P.CHECKPOINTS.map(c => `
          <div class="cp">
            <div><b>${esc(c.name)}</b><div class="muted small">${esc(c.how)} (${esc(c.unit)})</div></div>
            <input type="text" data-cp="${c.id}" data-w="w1" placeholder="Wk 1" value="${esc((cp[c.id] || {}).w1 ?? c.w1 ?? '')}">
            <input type="text" data-cp="${c.id}" data-w="w8" placeholder="Wk 8" value="${esc((cp[c.id] || {}).w8 || '')}">
          </div>`).join('')}
      </div>
      <p class="warn" style="margin-top:12px">${esc(P.GYM_SAFETY)}</p>
    `;
  }

  // ---------- Meals ----------
  function food(k) { return state.plan.food[k] || {}; }
  function avgWeight(k) {
    const w = []; for (let i = 0; i < 7; i++) { const v = parseFloat(food(addDays(k, -i)).weight); if (!isNaN(v)) w.push(v); }
    return w.length ? (w.reduce((a, b) => a + b, 0) / w.length) : null;
  }
  function table(head, rows) {
    return `<div class="scroll"><table><thead><tr>${head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }
  function nextDateFor(test) { let k = todayKey(); for (let i = 0; i < 400; i++) { if (test(k)) return k; k = addDays(k, 1); } return null; }

  function renderMeals() {
    const v = ui.mealView || 'today';
    const views = [['today', 'Today'], ['week', 'Week menu'], ['tasks', 'Weekly & monthly'], ['triggers', 'Triggers'], ['ref', 'Reference'], ['setup', 'Setup']];
    const tabsHtml = views.map(([id, n]) => `<button class="chip ${v === id ? 'on' : ''}" data-mview="${id}">${n}${id === 'triggers' && activeTriggers().length ? ` (${activeTriggers().length})` : ''}</button>`).join('');
    let html = '';
    const t = todayKey();

    if (v === 'today') {
      const k = ui.mealDay || t;
      const fast = parseKey(k).getDay() === 2;
      const items = P.itemsForDate(k, planCfg()).filter(it => ['meal', 'water', 'prep', 'log'].includes(it.cat));
      const f = food(k);
      const avg = avgWeight(k);
      const nx = nextUpId(k, items);
      html = `
        <div class="daynav">
          <button data-act="mprev" aria-label="Previous day">‹</button>
          <div class="center"><b>${k === t ? 'Today' : fmtDay(k)}</b><div class="muted small">${fast ? 'Fast day (Tuesday)' : 'Normal day'} · ${fmtDay(k)}</div></div>
          <button data-act="mnext" aria-label="Next day">›</button>
        </div>
        <div class="stats" style="margin-top:6px">
          <div class="card stat"><b>${fast ? '~600' : '~2,000'}</b><span>kcal</span></div>
          <div class="card stat"><b>${fast ? '~20' : '140+'}</b><span>g protein</span></div>
          <div class="card stat"><b>${fast ? '3' : '3.5'} L</b><span>water</span></div>
        </div>
        ${k < state.plan.start ? `<div class="card center" style="margin-top:12px"><b>The meal plan starts ${fmtDay(state.plan.start)}.</b><p class="muted small">Check the Setup tab for tonight’s starter order.</p></div>` : ''}
        <h2>Meals, water & prep</h2>
        <div class="pl-list">${items.map(it => planRow(k, it, { next: nx })).join('') || '<p class="muted small">Nothing scheduled.</p>'}</div>
        <h2>Daily log</h2>
        <div class="card">
          <div class="row">
            <label class="field grow" style="margin-top:0"><span>Weight (kg)</span><input type="text" inputmode="decimal" data-food="weight" data-k="${k}" value="${esc(f.weight || '')}" placeholder="92.0"></label>
            <label class="field grow" style="margin-top:0"><span>Protein (g)</span><input type="text" inputmode="numeric" data-food="protein" data-k="${k}" value="${esc(f.protein || '')}" placeholder="140"></label>
            <label class="field grow" style="margin-top:0"><span>Water (L)</span><input type="text" inputmode="decimal" data-food="water" data-k="${k}" value="${esc(f.water || '')}" placeholder="3.5"></label>
          </div>
          <div class="row" style="margin-top:12px">
            <span class="small muted">Ordered from outside?</span>
            <button class="chip ${f.outside === 'N' ? 'on' : ''}" data-act="food-out" data-v="N" data-k="${k}">No</button>
            <button class="chip ${f.outside === 'Y' ? 'on bad' : ''}" data-act="food-out" data-v="Y" data-k="${k}">Yes</button>
          </div>
          <label class="field"><span>Note: hunger, cravings, energy, gym</span><input type="text" data-food="note" data-k="${k}" value="${esc(f.note || '')}"></label>
          <p class="muted small" style="margin-top:10px">7-day average weight: <b>${avg ? avg.toFixed(1) + ' kg' : '—'}</b> · milestones 85 kg, then 77 kg.</p>
        </div>`;
    }

    if (v === 'week') {
      const order = [1, 2, 3, 4, 5, 6, 0];
      const today = new Date().getDay();
      html = `
        <p class="muted small">Default rotation. Swap any meal for another option in the same slot (see Reference) — and swap its night-before prep too.</p>
        ${order.map(d => { const m = P.MENU[d]; const np = P.NIGHT_PREP[d]; return `
          <div class="card menu ${d === today ? 'today-card' : ''}">
            <div class="row between"><b>${P.DAYS[d]}${d === 2 ? ' · fast day' : ''}</b>${d === today ? '<span class="pill accent">Today</span>' : ''}</div>
            <dl>
              <dt>Breakfast</dt><dd>${esc(m.b)}</dd>
              <dt>Lunch bowl</dt><dd>${esc(m.l)}</dd>
              <dt>Snack 1</dt><dd>${esc(m.s)}</dd>
              ${d !== 2 ? `<dt>Snack 2</dt><dd>${esc(P.SNACK2)}</dd>` : ''}
              <dt>Dinner</dt><dd>${esc(m.d)}</dd>
              <dt>Prep tonight</dt><dd>for ${esc(np.for)}: ${esc(np.items.join('; '))} (${np.min} min)</dd>
            </dl>
          </div>`; }).join('')}
        <h2>Chicken schedule</h2>
        <div class="card">${table(['Prep on', 'Raw', 'State', 'Used for'], P.CHICKEN_PLAN)}
        <p class="muted small" style="margin-top:8px">Raw marinated chicken keeps 1–2 days; cooked keeps 3. The week uses ~550 g chicken, ~850 g paneer, ~25 eggs, 200 g tofu.</p></div>
        <h2>Targets</h2>
        <div class="card">${table(['', 'Normal day', 'Tuesday'], P.TARGETS)}${P.TARGET_NOTES.map(n => `<p class="muted small">• ${esc(n)}</p>`).join('')}</div>`;
    }

    if (v === 'tasks') {
      html = `<h2 style="margin-top:6px">Weekly</h2>` + P.WEEKLY.map(w => {
        const nd = nextDateFor(k => k >= state.plan.start && parseKey(k).getDay() === w.dow);
        return `<div class="card"><div class="row between"><b>${w.id} · ${esc(w.title)}</b><span class="muted small">Every ${P.DAYS[w.dow]} ${w.time}</span></div>
          <div class="muted small">${w.min} min · next ${nd ? fmtDay(nd) : '—'} · done when: ${esc(w.done)}</div>
          <ul class="tight">${w.items.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`;
      }).join('') + `<h2>Fortnightly & monthly</h2>` + P.PERIODIC.map(p => `
        <div class="card"><div class="row between"><b>${p.id} · ${esc(p.title)}</b></div>
          <div class="muted small">${esc(p.when)}${p.first ? ` · first ${fmtDate(p.first)}` : ''}</div>
          <ul class="tight">${p.items.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`).join('') +
        `<p class="muted small" style="margin-top:10px">These show up on Today’s plan on the right days, ready to tick.</p>`;
    }

    if (v === 'triggers') {
      const act = activeTriggers();
      html = `${act.length ? `<h2 style="margin-top:6px">Open now</h2>${act.map(triggerCard).join('')}` : ''}
        <h2>Start one when it happens</h2>
        ${P.TRIGGERS.map(x => `
          <div class="card trig-def">
            <div class="grow"><b>${x.id} · ${esc(x.title)}</b><div class="muted small">When: ${esc(x.trigger)} · due ${esc(x.due)}</div></div>
            <button class="btn sm" data-act="trig-start" data-code="${x.id}">Start</button>
          </div>`).join('')}`;
    }

    if (v === 'ref') {
      const R = P.REF;
      html = `
        <h2 style="margin-top:6px">Craving swaps</h2><div class="card">${table(['Craving', 'Swap', 'kcal'], R.cravings)}</div>
        <h2>Breakfast options</h2><div class="card">${table(['Option', 'kcal', 'Protein', 'Night prep'], R.breakfast)}</div>
        <h2>Lunch bowl proteins</h2><div class="card">${table(['Protein', 'Portion', 'kcal', 'Protein'], R.lunch)}<p class="muted small" style="margin-top:8px"><b>Dressings:</b> ${esc(R.dressings)}</p></div>
        <h2>Dinner options</h2><div class="card">${table(['Option', 'kcal', 'Protein'], R.dinner)}</div>
        <h2>Eating out</h2><div class="card">${table(['Cuisine', 'Pick', 'Skip'], R.restaurants)}</div>
        <h2>Weekly groceries</h2><div class="card">${table(['Item', 'Per week'], R.grocery)}
          <p class="muted small" style="margin-top:8px"><b>Monthly:</b> ${esc(R.monthly)}</p>
          <p class="small warn"><b>Never order:</b> ${esc(R.never)}</p></div>`;
    }

    if (v === 'setup') {
      html = `<p class="muted small" style="margin-top:6px">One-time tasks for the first week. They also appear on Today’s plan on their date.</p>` + P.SETUP.map(s => {
        const done = isChk(s.date, s.id);
        return `<div class="card ${done ? 'done-card' : ''}">
          <div class="row between"><b>${s.id} · ${esc(s.title)}</b><button class="pl-chk ${done ? 'on' : ''}" data-act="pl-tick" data-id="${s.id}" data-k="${s.date}" aria-label="Done">${done ? '✓' : ''}</button></div>
          <div class="muted small">${fmtDay(s.date)} ${s.time} · ${s.min} min · done when: ${esc(s.done)}</div>
          ${s.items.length ? `<div style="margin-top:6px">${s.items.map((x, i) => `<label class="sub-chk"><input type="checkbox" data-pchk="${s.id}:${i}" data-k="${s.date}" ${isChk(s.date, s.id + ':' + i) ? 'checked' : ''}><span>${esc(x)}</span></label>`).join('')}</div>` : ''}
        </div>`;
      }).join('');
    }

    app.innerHTML = `<h1>Meals</h1><div class="chips" style="margin-top:8px">${tabsHtml}</div>${html}`;
  }

  // ---------- More ----------
  function renderMore() {
    app.innerHTML = `
      <h1>More</h1>
      <div class="more">
        <button class="card more-item" data-act="more" data-to="progress"><span>▥</span><div><b>Progress</b><small>Streak, weekly bars, sleep trend, 66-day map</small></div><span>›</span></button>
        <button class="card more-item" data-act="more" data-to="direction"><span>➚</span><div><b>Direction</b><small>North star, why, daily log</small></div><span>›</span></button>
        <button class="card more-item" data-act="more" data-to="settings"><span>⚙︎</span><div><b>Settings & reminders</b><small>Commitments, gym time, notifications, backup</small></div><span>›</span></button>
      </div>`;
  }

  // ---------- Reminders ----------
  function remindersCard() {
    const p = state.plan;
    const perm = typeof Notification === 'undefined' ? 'unsupported' : Notification.permission;
    const standalone = window.matchMedia && window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    return `
      <h2 id="reminders">Plan & reminders</h2>
      <div class="card">
        <div class="row">
          <label class="field grow" style="margin-top:0"><span>Plan start (Monday)</span><input type="date" data-plan="start" value="${p.start}"></label>
          <label class="field grow" style="margin-top:0"><span>Gym time</span><input type="time" data-plan="gymTime" value="${p.gymTime}"></label>
        </div>
        <p class="muted small" style="margin-top:8px">Remind me about:</p>
        <div class="toggles">${Object.keys(CAT_NAMES).map(c => `<label class="sub-chk"><input type="checkbox" data-notify="${c}" ${p.notify[c] ? 'checked' : ''}><span>${CATS[c]} ${CAT_NAMES[c]}</span></label>`).join('')}</div>
        <label class="field"><span>Remind me</span>
          <select data-plan="leadMin">${[0, 5, 10, 15].map(m => `<option value="${m}" ${+p.leadMin === m ? 'selected' : ''}>${m ? m + ' min before' : 'At the time'}</option>`).join('')}</select></label>

        <h3 class="sec">1 · iPhone Calendar (works even when the app is closed)</h3>
        <p class="muted small">Adds every meal, water, gym, prep and weekly task as a repeating event with an alert. Open this in <b>Safari</b>, tap the button, then <b>Add All</b>.</p>
        <div class="row" style="flex-wrap:wrap">
          <button class="btn sm" data-act="ics">📅 Add reminders to Calendar</button>
          <a class="btn sm ghost" href="reminders.ics" target="_blank" rel="noopener">Default file (all reminders)</a>
        </div>
        <p class="muted small">Changed the gym time or switched something off? Delete the old Reclock events and add them again.</p>

        <h3 class="sec">2 · Alerts from the app</h3>
        <p class="muted small">Pops up while Reclock is open or was just in use. ${standalone ? '' : 'On iPhone this needs the home-screen app (iOS 16.4+).'} Status: <b>${p.alerts && perm === 'granted' ? 'on' : perm === 'denied' ? 'blocked (allow it in your phone or browser settings)' : perm === 'unsupported' ? 'not available in this browser' : 'off'}</b></p>
        <div class="row">
          ${p.alerts && perm === 'granted' ? '<button class="btn sm ghost" data-act="alerts-off">Turn off</button><button class="btn sm ghost" data-act="alerts-test">Send a test</button>' : `<button class="btn sm" data-act="alerts-on" ${perm === 'unsupported' ? 'disabled' : ''}>🔔 Turn on alerts</button>`}
        </div>
      </div>`;
  }

  function downloadICS() {
    const ics = P.buildICS(planCfg());
    const blob = new Blob([ics], { type: 'text/calendar' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'reclock-reminders.ics';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    state.plan.alertsAsked = true; save();
    toast('Calendar file ready — tap Add All');
  }

  // In-app alerts: check every 30 s while the app is running.
  let lastAlertCheck = Date.now();
  function alertTick() {
    const now = Date.now();
    const from = lastAlertCheck; lastAlertCheck = now;
    const p = state && state.plan;
    if (!p || !p.alerts || typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    if (now - from > 15 * 60 * 1000) return; // came back after a long gap: don't flood
    const k = todayKey();
    P.itemsForDate(k, planCfg()).forEach(it => {
      if (!p.notify[it.cat] || itemDone(k, it)) return;
      const [h, m] = it.time.split(':').map(Number);
      const at = new Date(); at.setHours(h, m - (+p.leadMin || 0), 0, 0);
      if (at.getTime() > from && at.getTime() <= now) notify(it.title, it.detail || '', k + it.id);
    });
  }
  function notify(title, body, tag) {
    const opts = { body, tag, icon: 'icon-180.png', badge: 'icon-180.png' };
    if (navigator.serviceWorker && navigator.serviceWorker.ready) {
      navigator.serviceWorker.ready.then(r => r.showNotification(title, opts)).catch(() => { try { new Notification(title, opts); } catch (e) { /* ignore */ } });
    } else { try { new Notification(title, opts); } catch (e) { /* ignore */ } }
  }
  setInterval(alertTick, 30000);

  // ---------- Settings ----------
  function renderSettings() {
    const p = state.profile;
    const rows = state.commitments.map((c, i) => `
      <div class="edit-row" data-idx="${i}">
        <input class="emoji" data-c="icon" value="${esc(c.icon)}" maxlength="4" aria-label="Icon">
        <input data-c="label" value="${esc(c.label)}" aria-label="Commitment name">
        <button class="btn sm danger" data-act="del-c" data-idx="${i}" aria-label="Remove">✕</button>
        <div class="sub">
          <select data-c="type" aria-label="Type">
            <option value="check" ${c.type === 'check' ? 'selected' : ''}>Tick off</option>
            <option value="time" ${c.type === 'time' && c.kind === 'bed' ? 'selected' : ''} data-kind="bed">Bedtime</option>
            <option value="time" ${c.type === 'time' && c.kind === 'wake' ? 'selected' : ''} data-kind="wake">Wake time</option>
            <option value="journal" ${c.type === 'journal' ? 'selected' : ''}>Present + next note</option>
          </select>
          ${c.type === 'time' ? `<input type="time" data-c="target" value="${c.target || ''}" aria-label="Target">` : ''}
        </div>
      </div>`).join('');

    app.innerHTML = `
      <h1>Settings</h1>
      <div class="card">
        <label class="field" style="margin-top:0"><span>Name</span><input type="text" data-p="name" value="${esc(p.name)}"></label>
        <div class="row">
          <label class="field grow"><span>Start date</span><input type="date" data-p="start" value="${p.start}"></label>
          <label class="field" style="width:110px"><span>Days</span><input type="number" min="7" max="365" data-p="length" value="${p.length}"></label>
        </div>
        <p class="muted small" style="margin-top:10px">Finishes ${fmtDate(endKey())}. Sleep/wake count as kept within ${GRACE_MIN} min of target.</p>
      </div>
      <h2>My commitments</h2>
      <div class="card">
        ${rows}
        <button class="btn sm ghost" data-act="add-c" style="margin-top:12px">＋ Add commitment</button>
      </div>
      ${remindersCard()}
      <h2>Backup</h2>
      <div class="card stack">
        <p class="muted small">Data lives only in this browser. Export now and then so you never lose it.</p>
        <div class="row">
          <button class="btn sm" data-act="export">Export backup</button>
          <label class="btn sm ghost">Import backup<input type="file" id="import" accept="application/json,.json" hidden></label>
        </div>
      </div>
      <h2>Start over</h2>
      <div class="card stack">
        <button class="btn sm ghost" data-act="new-round">New ${p.length}-day round from today (keeps history)</button>
        <button class="btn sm danger" data-act="wipe">Erase everything</button>
      </div>
      <p class="muted small center" style="margin-top:24px">Reclock · your data never leaves this device</p>
    `;
  }

  // =====================================================================
  //  EVENTS
  // =====================================================================
  document.getElementById('tabs').addEventListener('click', e => {
    const b = e.target.closest('.tab'); if (!b) return;
    ui.tab = b.dataset.tab;
    if (ui.tab === 'today') ui.day = todayKey();
    if (ui.tab === 'goals') { ui.goal = null; ui.editGoal = null; }
    if (ui.tab === 'gym') ui.gymDay = new Date().getDay();
    if (ui.tab === 'meals') ui.mealDay = null;
    render();
  });

  app.addEventListener('click', e => {
    const chart = e.target.closest('[data-chart]');
    if (chart) { ui.chart = chart.dataset.chart; render(); return; }
    const gd = e.target.closest('[data-gday]');
    if (gd) { ui.gymDay = +gd.dataset.gday; render(true); return; }
    const mv = e.target.closest('[data-mview]');
    if (mv) { ui.mealView = mv.dataset.mview; render(true); return; }
    const go = e.target.closest('[data-goto]');
    if (go && state.profile && go.dataset.goto <= lastTrackedKey()) { ui.tab = 'today'; ui.day = go.dataset.goto; render(); return; }

    const el = e.target.closest('[data-act]'); if (!el) return;
    if (el.tagName === 'DIV' && e.target.closest('input')) return; // typing in a time field inside a row
    const act = el.dataset.act;
    const k = ui.day;

    switch (act) {
      case 'onb-next': readOnbFields(); ui.onbStep = 1; render(); break;
      case 'onb-back': ui.onbStep = 0; render(); break;
      case 'onb-start': {
        const cs = state.commitments;
        const bed = cs.find(c => c.kind === 'bed'); if (bed) bed.target = draft.bed;
        const wk = cs.find(c => c.kind === 'wake'); if (wk) wk.target = draft.wake;
        state.profile = { name: draft.name.trim(), start: draft.start, length: draft.length };
        state.northStar = draft.northStar.trim();
        save(); draft = null; ui.tab = 'today'; ui.day = todayKey(); render();
        toast('Day 1. Let’s go.');
        break;
      }
      case 'toggle': {
        const l = ensureLog(k);
        l.done[el.dataset.id] = !l.done[el.dataset.id];
        save(); render();
        if (l.done[el.dataset.id] && dayScore(k) === 1) toast('Every commitment kept today 🔥');
        break;
      }
      case 'now': {
        const l = ensureLog(k);
        l.times[el.dataset.id] = nowHHMM();
        save(); render();
        break;
      }
      case 'goto-journal': document.getElementById('journal').scrollIntoView({ behavior: 'smooth' }); break;
      case 'prev': ui.day = addDays(k, -1); render(); break;
      case 'next': ui.day = addDays(k, 1); render(); break;
      case 'push-step': {
        const txt = (log(k).next || '').trim();
        if (!txt) { toast('Write a "Next" first'); break; }
        let gid = $('#push-goal') && $('#push-goal').value;
        if (!gid) { const g = newGoal('General'); g.icon = '📌'; gid = g.id; }
        if (state.steps.some(s => s.goalId === gid && s.text === txt && !s.done)) { toast('Already a task in that goal'); break; }
        state.steps.unshift({ id: uid(), text: txt, done: false, created: k, goalId: gid, due: '' });
        save(); render(); toast('Added to ' + state.goals.find(g => g.id === gid).title);
        break;
      }
      case 'del-step': state.steps = state.steps.filter(s => s.id !== el.dataset.id); save(); render(); break;
      case 'toggle-task': {
        const s = state.steps.find(x => x.id === el.dataset.id); if (!s) break;
        setTaskDone(s, !s.done); save(); render(); if (s.done) toast('Task done ✓');
        break;
      }
      case 'tab-goals': e.preventDefault(); ui.tab = 'goals'; ui.goal = null; render(); break;
      case 'add-goal': {
        const txt = $('#new-goal').value.trim(); if (!txt) break;
        const g = newGoal(txt); save(); ui.goal = g.id; ui.suggest = null; render();
        toast('Goal added. Now add tasks 👇');
        break;
      }
      case 'open-goal': ui.goal = el.dataset.id; ui.suggest = null; ui.editGoal = null; render(); break;
      case 'close-goal': ui.goal = null; ui.editGoal = null; render(); break;
      case 'edit-goal': ui.editGoal = el.dataset.id; render(); break;
      case 'done-edit': ui.editGoal = null; render(); break;
      case 'del-goal': {
        const g = state.goals.find(x => x.id === el.dataset.id); if (!g) break;
        const n = state.steps.filter(s => s.goalId === g.id).length;
        if (confirm(`Delete "${g.title}"${n ? ` and its ${n} task${n === 1 ? '' : 's'}` : ''}?`)) {
          state.goals = state.goals.filter(x => x.id !== g.id);
          state.steps = state.steps.filter(s => s.goalId !== g.id);
          ui.goal = null; ui.editGoal = null; save(); render();
        }
        break;
      }
      case 'add-task': {
        const txt = $('#new-task').value.trim(); if (!txt) { $('#new-task').focus(); break; }
        const due = $('#new-task-due').value || '';
        state.steps.unshift({ id: uid(), text: txt, done: false, created: todayKey(), goalId: el.dataset.id, due });
        save(); render(); $('#new-task').focus();
        toast(due ? `Task added · due ${fmtDate(due, false)}` : 'Task added');
        break;
      }
      case 'suggest': {
        const g = state.goals.find(x => x.id === el.dataset.id);
        ui.suggest = { goal: g.id, list: ideasFor(g) }; render();
        const box = app.querySelector('.ideas'); if (box) box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        break;
      }
      case 'take-idea': {
        const txt = ui.suggest.list[+el.dataset.i]; if (!txt) break;
        state.steps.unshift({ id: uid(), text: txt, done: false, created: todayKey(), goalId: el.dataset.id, due: '' });
        ui.suggest.list.splice(+el.dataset.i, 1);
        save(); render(); toast('Task added');
        break;
      }
      case 'add-c':
        state.commitments.push({ id: uid(), icon: '⭐', label: 'New commitment', type: 'check' });
        save(); render();
        break;
      case 'del-c': {
        const c = state.commitments[+el.dataset.idx];
        if (confirm(`Remove "${c.label}"? Past check-ins for it stay in your data but won't be shown.`)) {
          state.commitments.splice(+el.dataset.idx, 1); save(); render();
        }
        break;
      }
      case 'export': {
        const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `reclock-backup-${todayKey()}.json`;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
        break;
      }
      case 'new-round':
        if (confirm('Start a fresh round from today? Your old check-ins stay saved.')) {
          state.profile.start = todayKey(); save(); ui.tab = 'today'; ui.day = todayKey(); render(); toast('New round started');
        }
        break;
      case 'pl-open': { const key = el.dataset.k + '|' + el.dataset.id; ui.open = ui.open === key ? null : key; render(true); break; }
      case 'pl-tick': {
        const kk = el.dataset.k; const on = !isChk(kk, el.dataset.id);
        setChk(kk, el.dataset.id, on); save(); render(true); if (on) toast('Done ✓');
        break;
      }
      case 'goto-gym': ui.tab = 'gym'; ui.gymDay = +el.dataset.dow; render(); break;
      case 'goto-reminders': ui.tab = 'settings'; render(); setTimeout(() => { const r = document.getElementById('reminders'); if (r) r.scrollIntoView(); }, 0); break;
      case 'hide-hint': state.plan.alertsAsked = true; save(); render(true); break;
      case 'gym-done': { const kk = el.dataset.k; const on = !isChk(kk, 'GYM'); setChk(kk, 'GYM', on); save(); render(true); if (on) toast('Session done 💪'); break; }
      case 'mprev': ui.mealDay = addDays(ui.mealDay || todayKey(), -1); render(true); break;
      case 'mnext': ui.mealDay = addDays(ui.mealDay || todayKey(), 1); render(true); break;
      case 'food-out': {
        const f = state.plan.food[el.dataset.k] = state.plan.food[el.dataset.k] || {};
        f.outside = f.outside === el.dataset.v ? '' : el.dataset.v; save(); render(true);
        if (f.outside === 'Y') toast('Logged. Next meal as planned — no skipping, no extra cardio.');
        break;
      }
      case 'trig-start': {
        const code = el.dataset.code;
        if (activeTriggers().some(t => t.code === code)) { toast('Already open'); break; }
        state.plan.triggers.unshift({ id: uid(), code, created: todayKey(), checks: {}, closed: false });
        save(); render(true); toast(code + ' started — it’s on Today too');
        break;
      }
      case 'trig-close': { const t = state.plan.triggers.find(x => x.id === el.dataset.id); if (t) { t.closed = todayKey(); save(); render(true); toast('Closed ✓'); } break; }
      case 'more': ui.tab = el.dataset.to; render(); break;
      case 'ics': downloadICS(); break;
      case 'alerts-on': {
        if (typeof Notification === 'undefined') { toast('Alerts aren’t available here'); break; }
        Notification.requestPermission().then(r => {
          state.plan.alerts = r === 'granted'; state.plan.alertsAsked = true; save(); render(true);
          toast(r === 'granted' ? 'Alerts on 🔔' : 'Alerts were not allowed');
          if (r === 'granted') notify('Reclock alerts are on', 'You’ll get a nudge at each scheduled time while the app is running.', 'test');
        });
        break;
      }
      case 'alerts-off': state.plan.alerts = false; save(); render(true); break;
      case 'alerts-test': notify('Test from Reclock', 'This is what a reminder looks like.', 'test'); break;
      case 'wipe':
        if (confirm('Erase ALL data on this device? This cannot be undone. Export a backup first if unsure.')) {
          localStorage.removeItem(KEY); state = blank(); ui = { tab: 'today', day: todayKey(), chart: 'all', onbStep: 0, goal: null, suggest: null, editGoal: null }; render();
        }
        break;
    }
  });

  app.addEventListener('change', e => {
    const t = e.target;
    if (t.dataset.pchk) { setChk(t.dataset.k, t.dataset.pchk, t.checked); save(); render(true); return; }
    if (t.dataset.tchk) {
      const tr = state.plan.triggers.find(x => x.id === t.dataset.tchk);
      if (tr) { tr.checks[t.dataset.i] = t.checked; save(); }
      return;
    }
    if (t.dataset.notify) { state.plan.notify[t.dataset.notify] = t.checked; save(); return; }
    if (t.dataset.plan) {
      const f = t.dataset.plan;
      if (f === 'leadMin') state.plan.leadMin = +t.value;
      else if (t.value) state.plan[f] = t.value;
      save(); render(true); return;
    }
    if (t.dataset.time) {
      const l = ensureLog(ui.day);
      if (t.value) l.times[t.dataset.time] = t.value; else delete l.times[t.dataset.time];
      save(); render(); return;
    }
    if (t.dataset.step) {
      const s = state.steps.find(x => x.id === t.dataset.step);
      if (s) { setTaskDone(s, t.checked); save(); render(); if (s.done) toast('Task done ✓'); }
      return;
    }
    if (t.dataset.due) {
      const s = state.steps.find(x => x.id === t.dataset.due);
      if (s) { s.due = t.value || ''; save(); render(); toast(s.due ? `Due ${fmtDate(s.due, false)}` : 'Due date cleared'); }
      return;
    }
    if (t.dataset.g && ui.goal) {
      const g = state.goals.find(x => x.id === ui.goal);
      if (g) { g[t.dataset.g] = t.dataset.g === 'title' ? (t.value.trim() || g.title) : t.value; save(); }
      return;
    }
    if (t.dataset.p) {
      const p = state.profile;
      if (t.dataset.p === 'length') p.length = Math.min(365, Math.max(7, parseInt(t.value, 10) || 66));
      else if (t.dataset.p === 'start') { if (t.value) p.start = t.value; }
      else p[t.dataset.p] = t.value;
      save(); render(); return;
    }
    if (t.dataset.c) {
      const idx = +t.closest('.edit-row').dataset.idx;
      const c = state.commitments[idx];
      if (t.dataset.c === 'type') {
        const opt = t.selectedOptions[0];
        c.type = t.value;
        if (c.type === 'time') { c.kind = opt.dataset.kind; c.target = c.target || (c.kind === 'bed' ? '22:30' : '06:00'); }
        else delete c.kind;
      } else {
        c[t.dataset.c] = t.value;
      }
      save(); render(); return;
    }
    if (t.id === 'import' && t.files[0]) {
      const r = new FileReader();
      r.onload = () => {
        try {
          const s = JSON.parse(r.result);
          if (!s.commitments || !s.logs) throw new Error('bad file');
          if (!confirm('Replace the data on this device with this backup?')) return;
          state = migrate(Object.assign(blank(), s)); save(); render(); toast('Backup restored');
        } catch (err) { toast('That file is not a Reclock backup'); }
      };
      r.readAsText(t.files[0]);
    }
  });

  app.addEventListener('input', e => {
    const t = e.target;
    if (t.dataset.food) {
      const f = state.plan.food[t.dataset.k] = state.plan.food[t.dataset.k] || {};
      f[t.dataset.food] = t.value; saveSoon(); return;
    }
    if (t.dataset.rowt) {
      const g = state.plan.gymlog[t.dataset.k] = state.plan.gymlog[t.dataset.k] || {};
      g.row = g.row || ['', '', '']; g.row[+t.dataset.rowt] = t.value; saveSoon(); return;
    }
    if ('actLog' in t.dataset) {
      const g = state.plan.gymlog[t.dataset.k] = state.plan.gymlog[t.dataset.k] || {};
      g.activity = t.value; saveSoon(); return;
    }
    if (t.dataset.cp) {
      const c = state.plan.checkpoints[t.dataset.cp] = state.plan.checkpoints[t.dataset.cp] || {};
      c[t.dataset.w] = t.value; saveSoon(); return;
    }
    if (t.dataset.j) {
      const l = ensureLog(ui.day);
      l[t.dataset.j] = t.value;
      saveSoon();
      // update the journal row's tick without re-rendering (keeps keyboard focus)
      const jc = state.commitments.find(c => c.type === 'journal');
      const row = jc && app.querySelector('[data-act="goto-journal"]');
      if (row) {
        const ok = isDone(jc, ui.day);
        row.classList.toggle('done', ok);
        row.querySelector('.chk').textContent = ok ? '✓' : '';
        row.querySelector('small').textContent = ok ? 'Written' : 'Fill in below';
      }
    } else if (t.dataset.d) {
      state[t.dataset.d] = t.value; saveSoon();
    }
  });

  app.addEventListener('keydown', e => {
    if (e.key !== 'Enter') return;
    const map = { 'new-goal': 'add-goal', 'new-task': 'add-task' };
    const act = map[e.target.id];
    if (act) { e.preventDefault(); app.querySelector(`[data-act="${act}"]`).click(); }
  });

  // Refresh when the app comes back to the foreground on a new day.
  let lastSeen = todayKey();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && todayKey() !== lastSeen) {
      lastSeen = todayKey(); ui.day = todayKey(); render();
    }
  });

  state = load();
  ui.day = todayKey();

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }

  render();
})();
