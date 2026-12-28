/* Relativity Clock, version 0.5.2 */

(() => {
  'use strict';

  const byId = (i) => document.getElementById(i);
  // Everything is measured in days, using an average year
  const YEAR = 365.2425,
    MONTH = YEAR / 12,
    LIFE_EXPECTANCY = 73,
    SECOND = 1 / 86400;
  const UNITS = [
    ['sec', 'second', SECOND],
    ['min', 'minute', 1 / 1440],
    ['hour', 'hour', 1 / 24],
    ['day', 'day', 1],
    ['week', 'week', 7],
    ['month', 'month', MONTH],
    ['year', 'year', YEAR],
  ];
  // ---------- Content to edit ----------

  // Findings: each side is [age, length, name]; the wedge covers the stretch leading up to that age
  const FINDINGS = [
    [
      [5 * YEAR, MONTH, 'A month at five'],
      [60 * YEAR, YEAR, 'A year at sixty'],
    ],
    [
      [18 * YEAR, 3 * MONTH, 'Three months at eighteen'],
      [36 * YEAR, 6 * MONTH, 'Half a year at thirty-six'],
    ],
    [
      [6 * YEAR, 9 * MONTH, 'Nine months at six'],
      [40 * YEAR, 5 * YEAR, 'Five years at forty'],
    ],
    [
      [18 * YEAR, 4 * YEAR, 'Four years at eighteen'],
      [45 * YEAR, 10 * YEAR, 'Ten years at forty-five'],
    ],
    [
      [7, 1, 'A day at one week old'],
      [70 * YEAR, 10 * YEAR, 'Ten years at seventy'],
    ],
  ];

  // Starting colors for new events, used in order
  const EVENT_COLORS = [
    '#f0648c',
    '#ffc05c',
    '#96aef2',
    '#a3e4cd',
    '#ff9b70',
    '#c49fea',
    '#ffe37d',
    '#ffadb9',
  ];

  // Each quote is [text, author, link]. The link is optional and goes on the author's name.
  const QUOTES = [
    [
      'Time flies like an arrow. Fruit flies like a banana.',
      'Anonymous?',
      'https://quoteinvestigator.com/2010/05/04/time-flies-arrow/',
    ],
    [
      'When you sit with a nice girl for two hours you think it’s only a minute. But when you sit on a hot stove for a minute you think it’s two hours. That’s relativity.',
      'Albert Einstein',
    ],
    ['Time is what keeps everything from happening at once.', 'Ray Cummings'],
    [
      'Time and space are modes by which we think and not conditions in which we live.',
      'Albert Einstein',
    ],
    [
      'Time is relative; its only worth depends upon what we do as it is passing.',
      'Albert Einstein',
    ],
    ['Time is what happens when nothing else happens.', 'Richard Feynman'],
    [
      'If time is relative, doing new things actually makes us feel we’ve lived a longer life.',
      'Gloria Steinem',
    ],
    [
      'Life is all memory, except for the one present moment that goes by you so quick you hardly catch it going.',
      'Tennessee Williams',
    ],
    ['Forever is composed of nows.', 'Emily Dickinson'],
    ['Inelegantly, and without my consent, time passed.', 'Miranda July'],
    ['But meanwhile time flies; it flies never to be regained.', 'Virgil'],
    ['We are always the same age inside.', 'Gertrude Stein'],
    [
      'Life would be infinitely happier if we could only be born at the age of eighty and gradually approach eighteen.',
      'Mark Twain',
    ],
    [
      'Time is a funny thing, it has a way of slipping by without you realizing it until it’s gone.',
      'Gene Wilder',
    ],
    ['I don’t mind aging, I just don’t want to be a day older.', 'Joan Rivers'],
    ['Gather ye rosebuds while ye may, Old Time is still a-flying.', 'Robert Herrick'],
    ['Sweet childish days, that were as long as twenty days are now.', 'William Wordsworth'],
    ['A day to childhood seems a year, and years like passing ages.', 'Thomas Campbell'],
    ['There’s never enough time to do all the nothing you want.', 'Calvin & Hobbes'],
    [
      'If good things lasted forever, would we appreciate how precious they are?',
      'Calvin & Hobbes',
    ],
    ['Time moves slowly, but passes quickly.', 'Alice Walker'],
    [
      'It is the time you have wasted for your rose that makes your rose so important.',
      'Antoine de Saint-Exupéry, The Little Prince',
    ],
  ];

  // ---------- State ----------

  let state = {
    age: 0, // days lived when the clock was last set; see currentAge()
    birthDate: '', // yyyy-mm-dd, or empty
    speedUnit: 3, // index into UNITS: what one real second equals
    sliceUnit: 3, // index into UNITS: the green slice, or -1 for none
    paused: false,
    personalizeOpen: false,
    findingsOpen: false,
    // Life event: { name, start, end, color }. An empty end means it is still going.
    // Repeating day: { name, repeat: true, month, day, color }.
    events: [{ name: '', start: '', end: '', color: '#f0648c' }],
  };
  let secondsRun = 0,
    handTurn = 0,
    lastFrame = 0,
    lastHandDraw = 0,
    sliderHeld = false,
    drawnSlice = null;
  const reducedMotion = matchMedia('(prefers-reduced-motion:reduce)');

  // ---------- Age and time math ----------

  const countLabel = (n, w) => n.toLocaleString() + ' ' + w + (n === 1 ? '' : 's');
  const daysPerSecond = () => UNITS[state.speedUnit][2];
  const currentAge = (sec = secondsRun) => state.age + sec * daysPerSecond();
  const settledAge = () => currentAge(Math.floor(secondsRun + 1e-6)); // as of the last full second, for the captions
  // Length of the full circle. A life keeps growing, so the same day turns the hand less and less.
  const circleLength = () => Math.max(currentAge(), daysPerSecond());

  const AGE_PARTS = [
    ['year', 31556952],
    ['month', 2629746],
    ['day', 86400],
    ['hour', 3600],
    ['minute', 60],
    ['second', 1],
  ];
  function splitAge(days, max) {
    // the largest units, as [count, name] pairs
    let left = Math.floor(days / SECOND + 1e-3);
    const all = AGE_PARTS.map(([w, v]) => {
      const n = Math.floor(left / v);
      left -= n * v;
      return [n, w];
    });
    const i = all.findIndex(([n]) => n);
    return i < 0 ? [[0, 'second']] : all.slice(i, i + max);
  }
  const formatDuration = (days, max) =>
    splitAge(days, max)
      .filter(([n], i) => n || !i)
      .map((p) => countLabel(...p))
      .join(', ');
  const formatAge = (days) =>
    splitAge(days, 3)
      .filter(([n], i) => n || !i)
      .map((p) => countLabel(...p))
      .join(' '); // zeros drop out
  // A zero that lasts only a frame or two would make its word flicker, so the line waits it out
  const hasFleetingZero = (days) =>
    secondsRun > 0 &&
    !sliderHeld &&
    !state.paused &&
    splitAge(days, 3).some(
      ([n, w]) => !n && (AGE_PARTS.find((p) => p[0] === w)[1] * SECOND) / daysPerSecond() < 0.05,
    );
  let ageTextOffset = null,
    leadingUnit = '';
  function centerAgeText() {
    // glide to center, so the line doesn't shake as digits come and go
    const unit = byId('age-text').textContent.split(' ')[1].replace(/s$/, '');
    if (unit !== leadingUnit) {
      // a new biggest unit starts centered
      leadingUnit = unit;
      ageTextOffset = null;
    }
    const goal = (byId('age-readout').clientWidth - byId('age-text').offsetWidth) / 2;
    ageTextOffset =
      ageTextOffset === null || reducedMotion.matches
        ? goal
        : ageTextOffset + (goal - ageTextOffset) * 0.08;
    byId('age-text').style.transform = `translateX(${ageTextOffset.toFixed(2)}px)`;
  }
  function wedgePath(from, to, R = 100) {
    // turns, clockwise from twelve o'clock
    const a = to - from;
    if (a <= 0) return '';
    if (a >= 0.99999) return `M0-${R}A${R} ${R} 0 1 1 0 ${R}A${R} ${R} 0 1 1 0-${R}Z`;
    const q = (t) =>
      [R * Math.sin(t * 2 * Math.PI), -R * Math.cos(t * 2 * Math.PI)]
        .map((v) => v.toFixed(4))
        .join(' ');
    return `M0 0L${q(from)}A${R} ${R} 0 ${a > 0.5 ? 1 : 0} 1 ${q(to)}Z`;
  }

  // ---------- Drawing the clock ----------

  // The accent drains from Kelly green at birth to grey at 100
  const ACCENT_YOUNG = [60, 196, 20],
    ACCENT_OLD = [143, 143, 143];
  let accentColor = '';
  function updateAccent(age) {
    const k = Math.min(1, age / (100 * YEAR)),
      c = `rgb(${ACCENT_YOUNG.map((v, i) => Math.round(v + (ACCENT_OLD[i] - v) * k))})`;
    if (c !== accentColor)
      document.documentElement.style.setProperty('--accent', (accentColor = c));
  }
  function updateAge() {
    // the running clock: every visible unit counts up into the next
    const age = currentAge();
    updateAccent(age);
    if (!hasFleetingZero(age)) byId('age-text').textContent = formatAge(age) + ' old';
    centerAgeText();
    if (!sliderHeld) {
      // past 73 the bar grows with the life, a year at a time
      const v = Math.floor(age / MONTH + 1e-6),
        end = Math.max(LIFE_EXPECTANCY, Math.floor(age / YEAR + 1e-6)),
        a = byId('age');
      const max = Math.max(LIFE_EXPECTANCY * 12, v);
      if (+a.max !== max) a.max = max;
      if (+a.value !== v) a.value = v;
      if (+byId('expectancy').textContent !== end) byId('expectancy').textContent = end;
    }
  }
  function updateCaptions() {
    byId('back-to-age').hidden = !state.birthDate;
    for (const [id, v] of [
      ['speed', state.speedUnit],
      ['cut', state.sliceUnit],
    ])
      [...byId(id).children].forEach((b, i) => b.setAttribute('aria-pressed', i === v));
    byId('age').setAttribute('aria-valuetext', formatDuration(settledAge(), 3) + ' old');
    const age = settledAge();
    updateEventNotes();
    updateFindingNote();
    if (state.sliceUnit < 0) {
      byId('slice-note').textContent = 'Nothing highlighted';
      return;
    }
    const [, name, len] = UNITS[state.sliceUnit],
      n = age / len;
    const px = ((byId('clock').clientWidth / 226) * 2 * Math.PI * 100) / n;
    byId('slice-note').textContent =
      n < 0.999
        ? `One ${name} is longer than this life`
        : n < 1.001
          ? `One ${name} fills the whole circle`
          : `One ${name} is ${n < 10 && Math.abs(n - Math.round(n)) > 0.02 ? Math.round(100 / n) + '%' : '1/' + Math.round(n).toLocaleString()} of this life` +
            (px < 0.5 ? ', too thin to draw to scale' : '');
  }
  function advanceClock(dt) {
    const was = Math.floor(secondsRun + 1e-6);
    handTurn = (handTurn + (dt * daysPerSecond()) / circleLength()) % 1;
    secondsRun += dt;
    const second = Math.floor(secondsRun + 1e-6) > was;
    if (second || !reducedMotion.matches) updateAge();
    if (second) updateCaptions();
  }
  function frame(now) {
    const dt = Math.min(0.25, (now - lastFrame) / 1000);
    lastFrame = now;
    if (!sliderHeld && !state.paused) advanceClock(dt);
    const rate = daysPerSecond() / circleLength(); // turns per second
    // Ease the slice to its new share as the life grows or a setting changes
    const goal = state.sliceUnit < 0 ? 0 : Math.min(1, UNITS[state.sliceUnit][2] / circleLength());
    drawnSlice =
      drawnSlice === null || reducedMotion.matches || Math.abs(goal - drawnSlice) < 1e-6
        ? goal
        : drawnSlice + (goal - drawnSlice) * (1 - Math.exp(-dt * 12));
    byId('slice').setAttribute('d', wedgePath(0, drawnSlice));
    drawEvents();
    drawFinding();
    // Fast hands smear into a veil instead of strobing
    byId('hand-blur').setAttribute('d', rate > 1.5 ? wedgePath(-Math.min(1, rate * 0.05), 0) : '');
    byId('hand-line').style.opacity = rate > 2 ? Math.max(0, 1 - (rate - 2) / 8) : 1;
    if (!reducedMotion.matches || now - lastHandDraw >= 1000) {
      lastHandDraw = now;
      byId('clock-hand').setAttribute('transform', `rotate(${handTurn * 360})`);
    }
    requestAnimationFrame(frame);
  }

  // ---------- Life events ----------

  // Life events: each is a wedge from its start to its end, measured from birth at twelve o'clock
  let eventSpans = []; // [start age, end age] per event, or a message saying why it isn't on the clock
  let eventRadii = []; // how far each event extends from the center
  function assignRadii() {
    // where events overlap, the longest keeps the full radius and shorter ones step inward on top of it
    const list = eventSpans
      .map((p, i) => ({ p, i, lane: 0 }))
      .filter(({ p }) => Array.isArray(p) && !p.on);
    const meet = (a, b) => a.p[0] < b.p[1] && b.p[0] < a.p[1];
    list.sort(
      (a, b) =>
        (b.p[1] - b.p[0] === a.p[1] - a.p[0]
          ? a.p[0] - b.p[0]
          : b.p[1] - b.p[0] > a.p[1] - a.p[0]
            ? 1
            : -1) || a.i - b.i,
    );
    list.forEach((e, k) => {
      const taken = list
        .slice(0, k)
        .filter((o) => meet(e, o))
        .map((o) => o.lane);
      while (taken.includes(e.lane)) e.lane++;
    });
    eventRadii = [];
    for (const e of list) {
      // each step in is 3% of the radius, less only when a very deep stack needs the room
      const group = new Set([e]);
      for (const g of group) for (const o of list) if (meet(g, o)) group.add(o);
      const n = Math.max(...[...group].map((o) => o.lane)) + 1;
      eventRadii[e.i] = 100 - e.lane * Math.min(3, 60 / Math.max(1, n - 1));
    }
  }
  function placeEvents() {
    eventSpans = state.events.map((e) => {
      if (e.repeat) {
        if (!e.month || !e.day) return 'Pick the month and day it falls on.';
        if (!state.birthDate) return 'Add your birth date to see this on the clock.';
        const o = Object.assign([], {
          on: (y) => new Date(y, e.month - 1, +e.day),
          year: birthDate().getFullYear(),
        });
        if (o.on(o.year) < birthDate()) o.year++;
        o.next = ageAt(o.on(o.year));
        return o;
      }
      if (!e.start) return 'Leave the end blank if it’s still going.';
      if (e.start < '1000') return ''; // half typed
      const end = e.end >= '1000' ? e.end : ''; // an event is still going until its end date is complete
      if (end && end < e.start) return 'The end is before the start.';
      if (!state.birthDate) return 'Add your birth date to see this on the clock.';
      if (end && end <= state.birthDate) return 'This ended before your birth date.';
      return [Math.max(0, ageAt(parseDate(e.start))), end ? ageAt(parseDate(end)) : Infinity];
    });
    const on = state.events.map((e, i) => [e, i]).filter(([, i]) => Array.isArray(eventSpans[i]));
    assignRadii();
    const order = [...on].sort(([, a], [, b]) => (eventRadii[b] || 0) - (eventRadii[a] || 0)); // widest underneath, rays on top
    byId('event-wedges').replaceChildren(
      ...order.map(([e, i]) => {
        const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        p.dataset.i = i;
        if (e.repeat) p.setAttribute('class', 'rays');
        p.setAttribute('fill', e.color);
        p.setAttribute('stroke', e.color);
        return p;
      }),
    );
    byId('event-key').replaceChildren(
      ...on.map(([e, i]) => {
        const l = document.createElement('li'),
          c = document.createElement('i'),
          n = document.createElement('span');
        l.dataset.i = i;
        c.style.background = e.color;
        l.append(c, n);
        return l;
      }),
    );
    drawEvents();
    updateEventNotes();
    if (activeFinding) showFinding(); // editing your own events brings them back
  }
  // Ages at which a repeating day has come around so far; past MAX_RAYS the rays would fill the circle
  const MAX_RAYS = 1000;
  function repeatAges(i) {
    const o = eventSpans[i],
      age = currentAge();
    while (o.next < age && o.length < MAX_RAYS) {
      o.push(o.next);
      o.next = ageAt(o.on(++o.year));
    }
    return o.filter((a) => a < age);
  }
  function raysPath(i) {
    const age = currentAge(),
      all = repeatAges(i);
    return all.length < MAX_RAYS
      ? all.map((a) => wedgePath(a / age, Math.min(1, (a + 1) / age))).join('')
      : wedgePath(0, 1);
  }
  function eventShare(i) {
    // the event's share of the life so far, as [from, to] in turns
    const age = currentAge(),
      [a, b] = eventSpans[i],
      end = Math.min(b, age);
    return age > 0 && end > a ? [a / age, end / age] : null;
  }
  function drawEvents() {
    for (const p of byId('event-wedges').children) {
      if (eventSpans[p.dataset.i].on) {
        p.setAttribute('d', raysPath(p.dataset.i));
        continue;
      }
      const w = eventShare(p.dataset.i);
      p.setAttribute('d', w ? wedgePath(...w, eventRadii[p.dataset.i]) : '');
    }
  }
  // "Birthday" to "Birthdays", "Christmas" to "Christmases", "Day of the Dead" to "Days of the Dead"
  function pluralize(name) {
    const [, head, tail] = name.match(/^(.+?)(\s(?:of|with|at|in|for)\s.*)?$/i);
    const m = head.match(/^(.*?)([a-z0-9'’]+)([^\p{L}\p{N}]*)$/iu);
    if (!m) return name;
    const [, pre, w, post] = m,
      l = w.toLowerCase(),
      caps = w.length > 1 && /[A-Z]/.test(w) && w === w.toUpperCase();
    let p;
    if (/['’]s?$/.test(l) || /^(gras|series)$/.test(l))
      p = w; // New Year's
    else if (/(ss|us|is|as|x|z|ch|sh)$/.test(l))
      p = w + (caps ? 'ES' : 'es'); // Christmas
    else if (/s$/.test(l))
      p = w; // already plural
    else if (/[^aeiou]y$/.test(l) && l !== 'july')
      p = w.slice(0, -1) + (caps ? 'IES' : 'ies'); // Anniversary
    else p = w + (caps ? 'S' : 's');
    return pre + p + post + (tail || '');
  }
  const formatPercent = (v) =>
    v < 0.1 ? 'less than 0.1%' : (v < 9.95 ? +(v + 1e-9).toFixed(1) : Math.round(v)) + '%';
  function updateEventNotes() {
    // captions, once a second
    state.events.forEach((e, i) => {
      const ok = Array.isArray(eventSpans[i]),
        n = ok && e.repeat ? repeatAges(i).length : 0,
        w = ok && (e.repeat ? n : eventShare(i)),
        v = w && !e.repeat ? (w[1] - w[0]) * 100 : 0;
      const label = e.name.trim() || (e.repeat ? 'yearly day' : 'Life event');
      const share = !w
        ? ''
        : e.repeat
          ? (n < MAX_RAYS ? n : '1,000+') + ' ' + (n === 1 ? label : pluralize(label))
          : formatPercent(v);
      const note = byId('note-' + i),
        li = byId('event-key').querySelector(`[data-i="${i}"]`);
      if (note)
        note.nextElementSibling.hidden =
          state.events.length < 2 && !e.repeat && !e.name && !e.start && !e.end;
      if (note)
        note.textContent = !ok
          ? eventSpans[i]
          : w
            ? `${share} ${e.repeat ? 'in' : 'of'} this life`
            : 'This hasn’t happened yet at the age shown.';
      if (li) {
        li.className = w ? '' : 'off';
        li.lastElementChild.textContent = w ? (e.repeat ? share : label + ', ' + share) : label;
      }
    });
  }
  const newEvent = () => {
    const used = state.events.map((e) => e.color);
    return {
      name: '',
      start: '',
      end: '',
      color:
        EVENT_COLORS.find((c) => !used.includes(c)) ||
        EVENT_COLORS[state.events.length % EVENT_COLORS.length],
    };
  };
  const MONTHS = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];
  function buildEventRows() {
    // build the event fields
    byId('event-rows').innerHTML = state.events
      .map(
        (e, i) => `<div class="ev${e.repeat ? ' rep' : ''}">
    <input class="name" id="name-${i}" data-k="name" maxlength="60" placeholder="${e.repeat ? 'Birthday, Christmas...' : 'Life event'}" aria-label="${e.repeat ? 'Day that repeats' : 'Life event'}" autocomplete="off">
    ${
      e.repeat
        ? `<span class="to">every</span>
    <select id="month-${i}" data-k="month" aria-label="Month"><option value="">month</option>${MONTHS.map((m, k) => `<option value="${k + 1}">${m}</option>`).join('')}</select>
    <select class="last" id="day-${i}" data-k="day" aria-label="Day"><option value="">day</option>${Array.from({ length: 31 }, (_, k) => `<option>${k + 1}</option>`).join('')}</select>`
        : `
    <div class="d" data-hint="mm/dd/yyyy"><input id="start-${i}" data-k="start" type="date" min="1900-01-01" max="9999-12-31" aria-label="Start date"></div>
    <span class="to">to</span>
    <div class="d last" data-hint="mm/dd/yyyy"><input id="end-${i}" data-k="end" type="date" min="1900-01-01" max="9999-12-31" aria-label="End date"></div>`
    }
    <input class="color" id="color-${i}" data-k="color" type="color" aria-label="Color">
    <p><span id="note-${i}"></span><button class="x" type="button" aria-label="Remove this life event"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M1 1 11 11M11 1 1 11"/></svg></button></p></div>`,
      )
      .join('');
    [...byId('event-rows').children].forEach((row, i) => {
      const e = state.events[i],
        fields = [...row.querySelectorAll('[data-k]')];
      const fit = () => {
        // offer only the days that month has
        if (!e.repeat) return;
        const [, m, d] = fields,
          max = m.value ? new Date(2024, +m.value, 0).getDate() : 31;
        for (const o of d.options) o.hidden = o.disabled = +o.value > max;
        if (+d.value > max) d.value = e.day = String(max);
        for (const f of [m, d]) f.classList.toggle('unset', !f.value);
      };
      for (const f of fields) {
        f.value = e[f.dataset.k];
        f.oninput = () => {
          e[f.dataset.k] = f.value;
          fit();
          placeEvents();
        };
      }
      fit();
      row.querySelector('.x').onclick = () => {
        // the last event left is cleared instead, so the fields stay
        if (state.events.length > 1) state.events.splice(i, 1);
        else {
          state.events = [];
          state.events = [newEvent()];
        }
        buildEventRows();
        byId('add-event').focus({ focusVisible: false });
      };
    });
    placeEvents();
    updateDateHints();
  }
  // Keep only the last four digits typed for a year. Runs before anything reads the field.
  addEventListener(
    'input',
    (e) => {
      const f = e.target;
      if (f.type === 'date' && /^\d{5,}/.test(f.value))
        f.value = f.value.replace(/^\d*(\d{4})-/, '$1-');
    },
    true,
  );
  function updateDateHints() {
    // show the hint only in untouched date fields, never over a half-typed one
    for (const d of document.querySelectorAll('.d')) {
      const f = d.firstElementChild;
      d.classList.toggle('empty', !f.value && !f.validity.badInput);
    }
  }
  for (const e of ['input', 'focusout']) addEventListener(e, updateDateHints);

  // ---------- Findings ----------

  let activeFinding = null;
  function drawFinding() {
    const age = currentAge();
    byId('finding-wedge').setAttribute(
      'd',
      activeFinding && age > activeFinding.from
        ? wedgePath(activeFinding.from / age, Math.min(activeFinding.to, age) / age)
        : '',
    );
  }
  function updateFindingNote() {
    if (!activeFinding) return;
    const age = settledAge(),
      v =
        age > activeFinding.from
          ? ((Math.min(activeFinding.to, age) - activeFinding.from) / age) * 100
          : 0;
    byId('finding-text').textContent =
      activeFinding.name +
      (v
        ? ', ' + (v < 0.1 ? formatPercent(v) : +(v + 1e-9).toFixed(1) + '%')
        : ', not yet at this age') +
      '.';
  }
  function showFinding(k) {
    // k is a finding and a side, such as 0a, or nothing to clear
    if (k) {
      const n = +k[0],
        side = k[1] === 'b' ? 1 : 0,
        [age, len, name] = FINDINGS[n][side],
        o = FINDINGS[n][1 - side][2];
      activeFinding = { from: age - len, to: age, name };
      byId('finding-compare').textContent = 'Compare with ' + o[0].toLowerCase() + o.slice(1);
      byId('finding-compare').dataset.f = n + 'ab'[1 - side];
      byId('finding-wedge').dataset.f = byId('finding-key').dataset.f = k; // picks up the pair's color
      state.paused = true;
      updatePauseButton();
      setAge(age); // hold still so the two sides can be compared
      document
        .querySelector('.age')
        .scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'start' });
    } else activeFinding = null;
    for (const a of document.querySelectorAll('#findings-list a[data-f]'))
      a.classList.toggle('on', a.dataset.f === k);
    byId('finding-key').hidden = !activeFinding;
    byId('event-wedges').style.display = activeFinding ? 'none' : '';
    byId('event-key').hidden = !!activeFinding;
    drawFinding();
    updateFindingNote();
  }
  addEventListener('click', (e) => {
    const a = e.target.closest?.('a[data-f]');
    if (a) {
      e.preventDefault();
      showFinding(a.dataset.f);
    }
  });
  // The address is never written in the page, so harvesters scanning the code don't find it
  const fillEmailAddress = () =>
    (byId('findings-email').href =
      'mailto:' +
      ['jacob', 'alltradesco'].join(String.fromCharCode(64)) +
      '.com?subject=' +
      encodeURIComponent('Relativity Clock Findings'));
  for (const e of ['pointerenter', 'pointerdown', 'touchstart', 'focus'])
    byId('findings-email').addEventListener(e, fillEmailAddress, { passive: true });
  byId('finding-clear').onclick = () => showFinding();
  byId('findings-toggle').onclick = () => {
    state.findingsOpen = !state.findingsOpen;
    updatePanels();
  };

  // ---------- Panels ----------

  function updatePanels() {
    byId('personalize-panel').classList.toggle('open', state.personalizeOpen);
    byId('personalize-toggle').setAttribute('aria-expanded', state.personalizeOpen);
    byId('findings-panel').classList.toggle('open', state.findingsOpen);
    byId('findings-toggle').setAttribute('aria-expanded', state.findingsOpen);
  }
  byId('personalize-toggle').onclick = () => {
    state.personalizeOpen = !state.personalizeOpen;
    updatePanels();
  };
  const addEvent = (e) => {
    state.events.push(e);
    buildEventRows();
    byId('name-' + (state.events.length - 1)).focus();
  };
  byId('add-event').onclick = () => addEvent(newEvent());
  byId('add-repeating-day').onclick = () =>
    addEvent({ name: '', repeat: true, month: '', day: '', color: newEvent().color });

  // ---------- Setting the age ----------

  // Restart the clock from an age, with the hand at the top
  function setAge(v) {
    state.age = v;
    secondsRun = handTurn = 0;
    ageTextOffset = null;
    updateAge();
    updateCaptions();
  }
  // Change a setting without losing time
  function changeSetting(f) {
    const v = currentAge(),
      was = state.speedUnit;
    f();
    if (state.speedUnit !== was) {
      state.age = v;
      secondsRun = 0;
    }
    updateAge();
    updateCaptions();
  }
  const parseDate = (v) => {
      // setFullYear, because new Date(19, ...) means 1919, not the half-typed year 0019
      const [y, m, d] = v.split('-').map(Number),
        t = new Date(2000, m - 1, d);
      t.setFullYear(y, m - 1, d);
      return t;
    },
    birthDate = () => parseDate(state.birthDate);
  function ageAt(n = new Date()) {
    // calendar years, months and days since birth, plus the time that day
    const b = birthDate();
    let m = (n.getFullYear() - b.getFullYear()) * 12 + n.getMonth() - b.getMonth();
    if (n.getDate() < b.getDate()) m--;
    const from = new Date(b.getFullYear(), b.getMonth() + m, 1),
      end = new Date(from.getFullYear(), from.getMonth() + 1, 0).getDate();
    from.setDate(Math.min(b.getDate(), end));
    const today = new Date(n.getFullYear(), n.getMonth(), n.getDate());
    return (
      m * MONTH +
      Math.min(
        MONTH - SECOND,
        Math.max(0, Math.round((today - from) / 864e5)) + (n - today) / 864e5,
      )
    );
  }
  function useBirth() {
    const b = birthDate(),
      ok = state.birthDate && b.getFullYear() >= 1900 && b <= new Date();
    byId('born-error').hidden = !!ok || !state.birthDate || b.getFullYear() < 1000; // stay quiet while a year is half typed
    if (ok) {
      setAge(ageAt());
    } else {
      state.birthDate = '';
      updateCaptions();
    }
    placeEvents();
  }

  // ---------- Controls ----------

  function buildUnitButtons(id, onPick) {
    byId(id).innerHTML = UNITS.map(
      ([short, name]) => `<button type="button" aria-label="${name}">${short}</button>`,
    ).join('');
    [...byId(id).children].forEach((button, i) => {
      button.onclick = () => changeSetting(() => onPick(i));
    });
  }
  buildUnitButtons('speed', (i) => (state.speedUnit = i));
  // Clicking the chosen slice again turns it off
  buildUnitButtons('cut', (i) => (state.sliceUnit = state.sliceUnit === i ? -1 : i));

  byId('age').oninput = (e) => {
    sliderHeld = true;
    setAge(e.target.value * MONTH);
  };
  byId('age').onpointerdown = () => (sliderHeld = true); // time waits while the slider is held
  // Browsers disagree on which event ends a slider drag, so any of these restarts the clock
  for (const e of [
    'pointerup',
    'pointercancel',
    'mouseup',
    'touchend',
    'touchcancel',
    'change',
    'blur',
  ])
    addEventListener(e, () => (sliderHeld = false), true);
  byId('born').oninput = (e) => {
    state.birthDate = e.target.value;
    useBirth();
  };
  byId('back-to-age').onclick = () => {
    showFinding();
    useBirth();
  };

  // ---------- Pausing ----------

  function updatePauseButton() {
    byId('clock').setAttribute('aria-pressed', state.paused);
    byId('clock').setAttribute(
      'aria-label',
      'Clock, a circle swept by a rotating hand. ' + (state.paused ? 'Paused' : 'Pause'),
    );
  }
  function togglePause() {
    state.paused = !state.paused;
    updateAge();
    updatePauseButton();
  }
  byId('clock').onclick = togglePause;
  byId('clock').onmousedown = (e) => e.preventDefault(); // a click shouldn't leave a focus ring behind
  byId('clock').onkeydown = (e) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      if (!e.repeat) togglePause();
    }
  };
  addEventListener('resize', updateCaptions);

  // ---------- Quotes ----------

  for (const [q, by] of QUOTES) {
    const p = document.createElement('p'),
      b = document.createElement('span');
    p.className = 'ghost';
    p.ariaHidden = 'true';
    b.className = 'by';
    b.textContent = '– ' + by;
    p.append(q + ' ', b);
    byId('quotes').append(p);
  }
  let quoteDeck = [],
    quoteIndex = -1,
    refreshAngle = 0;
  function showNextQuote() {
    // goes through all of them in random order before any repeats
    if (!quoteDeck.length) quoteDeck = QUOTES.map((_, i) => i).filter((i) => i !== quoteIndex);
    quoteIndex = quoteDeck.splice(Math.floor(Math.random() * quoteDeck.length), 1)[0];
    const [text, author, url] = QUOTES[quoteIndex];
    byId('quote-text').textContent = text;
    if (url) {
      const link = document.createElement('a');
      link.href = url;
      link.target = '_blank';
      link.rel = 'noopener';
      link.textContent = author;
      byId('quote-author').replaceChildren('– ', link);
    } else {
      byId('quote-author').textContent = '– ' + author;
    }
  }
  byId('next-quote').onclick = () => {
    showNextQuote();
    byId('next-quote').firstElementChild.style.transform = `rotate(${(refreshAngle -= 180)}deg)`;
  };
  showNextQuote();

  // ---------- Light and dark mode ----------

  const systemDark = matchMedia('(prefers-color-scheme:dark)');
  const root = document.documentElement;
  const systemTheme = () => (systemDark.matches ? 'dark' : 'light'),
    currentTheme = () => root.dataset.theme || systemTheme();
  function updateThemeButton() {
    // a moon in light mode, a sun in dark
    const dark = currentTheme() === 'dark';
    byId('theme-toggle')
      .querySelector('path')
      .setAttribute(
        'd',
        dark
          ? 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM12 2v2M12 20v2M4.900 4.900l1.400 1.400M17.700 17.700l1.400 1.400M2 12h2M20 12h2M4.900 19.100l1.400-1.400M17.700 6.300l1.400-1.400'
          : 'M20.5 14A8.5 8.5 0 1 1 10 3.5 7 7 0 0 0 20.5 14Z',
      );
    byId('theme-toggle').setAttribute('aria-label', `Switch to ${dark ? 'light' : 'dark'} mode`);
    byId('theme-toggle').title = `Switch to ${dark ? 'light' : 'dark'} mode`;
  }
  byId('theme-toggle').onclick = () => {
    const next = currentTheme() === 'dark' ? 'light' : 'dark',
      same = next === systemTheme();
    // Switching back to the device's own mode goes back to following it
    if (same) delete root.dataset.theme;
    else root.dataset.theme = next;
    try {
      if (same) localStorage.removeItem('clock-theme');
      else localStorage.setItem('clock-theme', next);
    } catch {}
    updateThemeButton();
  };
  systemDark.addEventListener('change', updateThemeButton);
  updateThemeButton();

  // ---------- Start ----------

  function init() {
    const n = new Date();
    byId('born').max = [n.getFullYear(), n.getMonth() + 1, n.getDate()]
      .map((v) => String(v).padStart(2, '0'))
      .join('-');
    updatePanels();
    updatePauseButton();
    setAge(state.age);
    buildEventRows();
    requestAnimationFrame((t) => {
      lastFrame = t;
      frame(t);
    });
  }
  init();
})();
