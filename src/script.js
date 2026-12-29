// Relativity Clock 1.0.0
// Concept and design: Jacob Reed
// Code: Brahm Van Houzen, written by hand from Jacob's 0.5.2 prototype

(() => {
	'use strict';

	// Constants and State

	const elById = id => document.getElementById(id);
	const SVG_NS = 'http://www.w3.org/2000/svg';

	const reducedMotion = matchMedia('(prefers-reduced-motion:reduce)');

	const FLOAT_DRIFT_FIX = 1e-6;
	const YEAR = 365.2425;
	const MONTH = YEAR / 12;
	const SECOND = 1 / 86400;
	const LIFE_EXPECTANCY = 73;
	const MIN_BIRTH_YEAR = 1900;

	const UNITS = [
		['sec', 'second', SECOND],
		['min', 'minute', 60 * SECOND],
		['hour', 'hour', 1 / 24],
		['day', 'day', 1],
		['week', 'week', 7],
		['month', 'month', MONTH],
		['year', 'year', YEAR],
	];

	const DAY = 3; // index in UNITS

	const CAPTION_UNITS = [
		['year', 31556952],
		['month', 2629746],
		['day', 86400],
		['hour', 3600],
		['minute', 60],
		['second', 1],
	];

	const UNIT_SECONDS = new Map(CAPTION_UNITS);

	const state = {
		age: 0,
		born: '',
		speed: DAY,
		slice: DAY,
		paused: false,
		personalizeOpen: false,
		findingsOpen: false,
		events: [],
	};

	// animation book keeping
	let elapsed = 0;
	let phase = 0;
	let held = false;
	let lastFrame = 0;
	let lastHandDraw = 0;
	let sliceShown = null;

	// Time Model
	const speedDays = () => UNITS[state.speed][2];
	const currentAge = (seconds = elapsed) => state.age + seconds * speedDays();
	const settledAge = () => currentAge(Math.floor(elapsed + FLOAT_DRIFT_FIX));
	const circleSize = () => Math.max(currentAge(), speedDays());

	function setText(el, text) {
		if (el.textContent !== text) el.textContent = text;
	}

	function setAttr(el, name, value) {
		if (el.getAttribute(name) !== value) el.setAttribute(name, value);
	}

	function setAge(days) {
		state.age = days;
		elapsed = 0;
		phase = 0;
		captionOffset = null;
		updateAge();
		updateCaptions();
	}

	// Editable Content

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
		['Time and space are modes by which we think and not conditions in which we live.', 'Albert Einstein'],
		['Time is relative; its only worth depends upon what we do as it is passing.', 'Albert Einstein'],
		['Time is what happens when nothing else happens.', 'Richard Feynman'],
		['If time is relative, doing new things actually makes us feel we’ve lived a longer life.', 'Gloria Steinem'],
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
		['Time is a funny thing, it has a way of slipping by without you realizing it until it’s gone.', 'Gene Wilder'],
		['I don’t mind aging, I just don’t want to be a day older.', 'Joan Rivers'],
		['Gather ye rosebuds while ye may, Old Time is still a-flying.', 'Robert Herrick'],
		['Sweet childish days, that were as long as twenty days are now.', 'William Wordsworth'],
		['A day to childhood seems a year, and years like passing ages.', 'Thomas Campbell'],
		['There’s never enough time to do all the nothing you want.', 'Calvin & Hobbes'],
		['If good things lasted forever, would we appreciate how precious they are?', 'Calvin & Hobbes'],
		['Time moves slowly, but passes quickly.', 'Alice Walker'],
		[
			'It is the time you have wasted for your rose that makes your rose so important.',
			'Antoine de Saint-Exupéry, The Little Prince',
		],
	];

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

	//  Formatting

	function splitAge(days, max) {
		let left = Math.floor(days / SECOND + 1e-3); // +1e-3: absorb float error
		const all = CAPTION_UNITS.map(([name, size]) => {
			const n = Math.floor(left / size);
			left -= n * size;
			return [n, name];
		});
		const first = all.findIndex(([n]) => n > 0);
		return first < 0 ? [[0, 'second']] : all.slice(first, first + max);
	}

	const ageWords = (days, separator) =>
		splitAge(days, 3)
			.filter(([n], i) => n > 0 || i === 0)
			.map(([n, name]) => plural(n, name))
			.join(separator);

	const plural = (n, word) => `${n.toLocaleString()} ${word}${n === 1 ? '' : 's'}`;

	const oneDecimal = v => `${+(v + 1e-9).toFixed(1)}%`;

	const percent = v => (v < 0.1 ? 'less than 0.1%' : v < 9.95 ? oneDecimal(v) : `${Math.round(v)}%`);

	// SVG drawing helpers

	function wedgePath(from, to, r = 100) {
		const span = to - from;
		if (span <= 0) return '';
		if (span >= 0.99999) return `M0 ${-r}A${r} ${r} 0 1 1 0 ${r}A${r} ${r} 0 1 1 0 ${-r}Z`;
		const point = t => {
			const a = t * 2 * Math.PI;
			return `${(r * Math.sin(a)).toFixed(4)} ${(-r * Math.cos(a)).toFixed(4)}`;
		};
		const largeArc = span > 0.5 ? 1 : 0;
		return `M0 0L${point(from)}A${r} ${r} 0 ${largeArc} 1 ${point(to)}Z`;
	}

	const ACCENT_YOUNG = [60, 196, 20];
	const ACCENT_OLD = [143, 143, 143];
	let accent = '';

	function updateAccent(age) {
		const k = Math.min(1, age / (100 * YEAR));
		const color = `rgb(${ACCENT_YOUNG.map((g, i) => Math.round(g + (ACCENT_OLD[i] - g) * k)).join(', ')})`;
		if (color === accent) return;
		accent = color;
		document.documentElement.style.setProperty('--accent', color);
	}

	//  Age Caption, Slider, Captions

	function zeroIsFleeting(days) {
		if (elapsed === 0 || held || state.paused) return false;
		return splitAge(days, 3).some(([n, name]) => n === 0 && (UNIT_SECONDS.get(name) * SECOND) / speedDays() < 0.05);
	}

	let captionOffset = null;
	let captionLead = '';
	let ageReadoutWidth = 0;
	let rollOffsetWidth = 0;

	function centerCaption() {
		const roll = elById('age-text');
		const lead = roll.textContent.split(' ')[1].replace(/s$/, '');
		if (lead !== captionLead) {
			captionLead = lead;
			captionOffset = null;
		}
		const goal = (ageReadoutWidth - roll.offsetWidth) / 2;
		captionOffset =
			captionOffset === null || reducedMotion.matches ? goal : captionOffset + (goal - captionOffset) * 0.08;
		roll.style.transform = `translateX(${captionOffset.toFixed(2)}px)`;
	}

	function updateAge() {
		const age = currentAge();
		updateAccent(age);
		if (!zeroIsFleeting(age)) setText(elById('age-text'), `${ageWords(age, ' ')} old`);
		centerCaption();
		if (!held) syncSlider(age);
	}

	function syncSlider(age) {
		const slider = elById('age');
		const months = Math.floor(age / MONTH + FLOAT_DRIFT_FIX);
		const max = Math.max(LIFE_EXPECTANCY * 12, months);
		const endYears = Math.max(LIFE_EXPECTANCY, Math.floor(age / YEAR + FLOAT_DRIFT_FIX));

		if (+slider.max !== max) slider.max = max;
		if (+slider.value !== months) slider.value = months;
		setText(elById('expectancy'), endYears);
	}

	function updateCaptions() {
		const age = settledAge();

		elById('back-to-age').hidden = !state.born;

		markPressed('speed', state.speed);

		markPressed('slice-unit', state.slice);

		setAttr(elById('age'), 'aria-valuetext', `${ageWords(age, ', ')} old`);
		setText(elById('slice-note'), shareText(age));
		updateEventNotes(age);
		updateFindingNote(age);
	}

	function markPressed(rowId, index) {
		[...elById(rowId).children].forEach((b, i) => setAttr(b, 'aria-pressed', String(i === index)));
	}

	function shareText(age) {
		if (state.slice < 0) return 'Nothing highlighted';

		const [, name, length] = UNITS[state.slice];

		const count = age / length;

		if (count < 0.999) return `One ${name} is longer than this life`;
		if (count < 1.001) return `One ${name} fills the whole circle`;

		const share =
			count < 10 && Math.abs(count - Math.round(count)) > 0.02
				? `${Math.round(100 / count)}%`
				: `1/${Math.round(count).toLocaleString()}`;

		const px = ((elById('clock').clientWidth / 226) * 2 * Math.PI * 100) / count;

		return `One ${name} is ${share} of this life${px < 0.5 ? ', too thin to draw to scale' : ''}`;
	}

	//  Animation Loop

	function advance(dt) {
		const before = Math.floor(elapsed + FLOAT_DRIFT_FIX);
		phase = (phase + (dt * speedDays()) / circleSize()) % 1;
		elapsed += dt;
		const newSecond = Math.floor(elapsed + FLOAT_DRIFT_FIX) > before;
		if (newSecond || !reducedMotion.matches) updateAge();
		if (newSecond) updateCaptions();
	}

	function frame(now) {
		const dt = Math.min(0.25, (now - lastFrame) / 1000);
		lastFrame = now;
		if (!held && !state.paused) advance(dt);
		drawSlice(dt);
		drawEvents();
		drawFinding();
		drawHand(now);
		requestAnimationFrame(frame);
	}

	function drawSlice(dt) {
		const goal = state.slice < 0 ? 0 : Math.min(1, UNITS[state.slice][2] / circleSize());
		if (sliceShown === null || reducedMotion.matches || Math.abs(goal - sliceShown) < FLOAT_DRIFT_FIX) {
			sliceShown = goal;
		} else {
			sliceShown += (goal - sliceShown) * (1 - Math.exp(-dt * 12));
		}
		setAttr(elById('slice'), 'd', wedgePath(0, sliceShown));
	}

	function drawHand(now) {
		const rate = speedDays() / circleSize();

		setAttr(elById('hand-blur'), 'd', rate > 1.5 ? wedgePath(-Math.min(1, rate * 0.05), 0) : '');
		elById('hand-line').style.opacity = rate > 2 ? Math.max(0, 1 - (rate - 2) / 8) : 1;
		if (!reducedMotion.matches || now - lastHandDraw >= 1000) {
			lastHandDraw = now;
			setAttr(elById('clock-hand'), 'transform', `rotate(${phase * 360})`);
		}
	}

	//  Birth Date

	function useBirth() {
		const born = state.born ? birthDate() : null;
		const valid = born && born.getFullYear() >= MIN_BIRTH_YEAR && born <= new Date();
		elById('born-error').hidden = Boolean(valid) || !state.born || born.getFullYear() < 1000;
		if (valid) {
			setAge(ageAt());
		} else {
			state.born = '';
			updateCaptions();
		}
		placeEvents();
	}

	// prevents Google Chrome's default year overflow behavior
	document.addEventListener(
		'input',
		e => {
			const field = e.target;
			if (field.type === 'date' && /^\d{5,}-/.test(field.value))
				field.value = field.value.replace(/^\d*(\d{4})-/, '$1-');
		},
		true,
	);
	function updateDateHints() {
		for (const wrap of document.querySelectorAll('.d')) {
			const field = wrap.querySelector('input');
			wrap.classList.toggle('empty', !field.value && !field.validity.badInput);
		}
	}
	for (const type of ['input', 'focusout']) document.addEventListener(type, updateDateHints);

	// Date Math

	function localDate(year, monthIndex, day) {
		const date = new Date(2000, 0, 1);
		date.setFullYear(year, monthIndex, day);
		return date;
	}

	function parseDate(text) {
		const [y, m, d] = text.split('-').map(Number);
		return localDate(y, m - 1, d);
	}

	const isoDate = date =>
		[date.getFullYear(), date.getMonth() + 1, date.getDate()].map(v => String(v).padStart(2, '0')).join('-');

	const birthDate = () => parseDate(state.born);
	const daysInMonth = (year, monthIndex) => new Date(year, monthIndex + 1, 0).getDate();

	function ageAt(moment = new Date()) {
		const born = birthDate();

		let months = (moment.getFullYear() - born.getFullYear()) * 12 + moment.getMonth() - born.getMonth();

		const monthDayNow = Math.min(born.getDate(), daysInMonth(moment.getFullYear(), moment.getMonth()));

		if (moment.getDate() < monthDayNow) months--;

		const anchor = new Date(born.getFullYear(), born.getMonth() + months, 1);

		anchor.setDate(Math.min(born.getDate(), daysInMonth(anchor.getFullYear(), anchor.getMonth())));

		const midnight = new Date(moment.getFullYear(), moment.getMonth(), moment.getDate());

		const wholeDays = Math.max(0, Math.round((midnight - anchor) / 864e5));

		const timeOfDay = (moment - midnight) / 864e5;

		return months * MONTH + Math.min(MONTH - SECOND, wholeDays + timeOfDay);
	}
	//  Life Events

	const EVENT_COLORS = ['#f0648c', '#ffc05c', '#96aef2', '#a3e4cd', '#ff9b70', '#c49fea', '#ffe37d', '#ffadb9'];
	const MONTH_NAMES = [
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
	const MAX_RAYS = 1000;

	let placements = [];
	let radii = [];
	let rows = [];

	function repeatAgesBefore(p, age) {
		while (p.nextAge < age && p.ages.length < MAX_RAYS) {
			p.ages.push(p.nextAge);
			p.nextYear++;
			p.nextAge = ageAt(p.dateIn(p.nextYear));
		}
		return p.ages.filter(a => a < age);
	}

	function spanShare(p, age) {
		const end = Math.min(p.to, age);
		return age > 0 && end > p.from ? [p.from / age, end / age] : null;
	}

	function drawEvents() {
		if (finding) return;
		const age = currentAge();
		for (const path of elById('event-wedges').children) {
			const i = Number(path.dataset.i);
			const p = placements[i];
			let d;
			if (p.kind === 'repeat') {
				const ages = repeatAgesBefore(p, age);
				d =
					ages.length < MAX_RAYS
						? ages.map(a => wedgePath(a / age, Math.min(1, (a + 1) / age))).join('')
						: wedgePath(0, 1);
			} else {
				const share = spanShare(p, age);
				d = share ? wedgePath(share[0], share[1], radii[i]) : '';
			}
			setAttr(path, 'd', d);
		}
	}

	function freeColor() {
		const events = state.events;
		const used = new Set(events.map(e => e.color));
		return EVENT_COLORS.find(c => !used.has(c)) ?? EVENT_COLORS[events.length % EVENT_COLORS.length];
	}

	const blankEvent = () => ({ name: '', start: '', end: '', color: freeColor() });
	const blankRepeat = () => ({ name: '', repeat: true, month: '', day: '', color: freeColor() });

	const note = text => ({ kind: 'note', text });

	function placeOne(e) {
		if (e.repeat) {
			if (!e.month || !e.day) return note('Pick the month and day it falls on.');
			if (!state.born) return note('Add your birth date to see this on the clock.');
			const born = birthDate();
			const monthIndex = Number(e.month) - 1;
			const dateIn = year => localDate(year, monthIndex, Math.min(Number(e.day), daysInMonth(year, monthIndex)));
			const year = born.getFullYear() + (dateIn(born.getFullYear()).getTime() < born.getTime() ? 1 : 0);

			return { kind: 'repeat', dateIn, ages: [], nextYear: year, nextAge: ageAt(dateIn(year)) };
		}
		if (!e.start) return note('Leave the end blank if it’s still going.');
		if (e.start < '1000') return note('');
		const end = e.end >= '1000' ? e.end : '';
		if (end && end < e.start) return note('The end is before the start.');
		if (!state.born) return note('Add your birth date to see this on the clock.');
		if (end && end <= state.born) return note('This ended before your birth date.');
		return {
			kind: 'span',
			from: Math.max(0, ageAt(parseDate(e.start))),
			to: end ? ageAt(parseDate(end)) : Infinity,
		};
	}

	function assignRadii() {
		const today = state.born ? ageAt() : 0;
		const length = ({ p }) => Math.min(p.to, Math.max(today, p.from)) - p.from;
		const overlaps = (a, b) => a.p.from < b.p.to && b.p.from < a.p.to;

		const items = placements.map((p, i) => ({ p, i, lane: 0 })).filter(({ p }) => p.kind === 'span');
		items.sort((a, b) => length(b) - length(a) || a.p.from - b.p.from || a.i - b.i);
		items.forEach((item, k) => {
			const taken = new Set(
				items
					.slice(0, k)
					.filter(o => overlaps(item, o))
					.map(o => o.lane),
			);
			while (taken.has(item.lane)) item.lane++;
		});

		radii = [];
		for (const item of items) {
			const cluster = new Set([item]);
			for (const c of cluster) for (const o of items) if (overlaps(c, o)) cluster.add(o);
			const depth = Math.max(...[...cluster].map(o => o.lane)) + 1;
			const step = Math.min(3, 60 / Math.max(1, depth - 1));
			radii[item.i] = 100 - item.lane * step;
		}
	}

	function placeEvents() {
		placements = state.events.map(placeOne);
		assignRadii();
		const drawable = state.events.map((_, i) => i).filter(i => placements[i].kind !== 'note');

		const paintOrder = [...drawable].sort((a, b) => (radii[b] ?? 0) - (radii[a] ?? 0));
		elById('event-wedges').replaceChildren(
			...paintOrder.map(i => {
				const path = document.createElementNS(SVG_NS, 'path');
				path.dataset.i = i;
				if (placements[i].kind === 'repeat') path.classList.add('rays');
				path.setAttribute('fill', state.events[i].color);
				path.setAttribute('stroke', state.events[i].color);
				return path;
			}),
		);
		elById('event-key').replaceChildren(
			...drawable.map(i => {
				const li = document.createElement('li');
				const dot = document.createElement('i');
				dot.classList.add('dot');
				li.dataset.i = i;
				dot.style.background = state.events[i].color;
				li.append(dot, document.createElement('span'));
				return li;
			}),
		);

		drawEvents();
		updateEventNotes();
		if (finding) setFinding(null);
	}

	function updateEventNotes() {
		const age = settledAge();
		state.events.forEach((e, i) => {
			const p = placements[i];
			if (!p) return;
			const label = e.name.trim() || (e.repeat ? 'yearly day' : 'Life event');
			let summary = '';
			if (p.kind === 'repeat') {
				const n = repeatAgesBefore(p, age).length;
				if (n) summary = `${n < MAX_RAYS ? n : '1,000+'} ${n === 1 ? label : pluralize(label)}`;
			} else if (p.kind === 'span') {
				const share = spanShare(p, age);
				if (share) summary = percent((share[1] - share[0]) * 100);
			}

			const row = rows[i];
			if (row) {
				if (p.kind === 'note') row.note.textContent = p.text;
				else if (summary) row.note.textContent = `${summary} ${e.repeat ? 'in' : 'of'} this life`;
				else row.note.textContent = 'This hasn’t happened yet at the age shown.';
				row.remove.hidden = state.events.length < 2 && !e.repeat && !e.name && !e.start && !e.end;
			}

			const li = elById('event-key').querySelector(`[data-i="${i}"]`);
			if (li) {
				li.classList.toggle('off', !summary);
				li.lastChild.textContent = !summary ? label : e.repeat ? summary : `${label}, ${summary}`;
			}
		});
	}

	//  Event Rows

	function buildRows() {
		rows = state.events.map(buildRow);
		elById('event-rows').replaceChildren(...rows.map(r => r.root));
		placeEvents();
		updateDateHints();
	}

	function buildRow(e) {
		const root = elById(e.repeat ? 'repeat-row' : 'event-row').content.firstElementChild.cloneNode(true);
		const row = {
			root,
			name: root.querySelector('.name'),
			note: root.querySelector('.note'),
			remove: root.querySelector('.x'),
		};
		if (e.repeat) fillRepeatSelects(root);
		for (const field of root.querySelectorAll('[data-k]')) {
			field.value = e[field.dataset.k];
			field.addEventListener('input', () => {
				e[field.dataset.k] = field.value;
				if (e.repeat) fitDays(root, e);
				placeEvents();
			});
		}
		if (e.repeat) fitDays(root, e);
		row.remove.addEventListener('click', () => removeEvent(e));
		return row;
	}

	function fillRepeatSelects(root) {
		const [month, day] = root.querySelectorAll('select');
		month.append(...MONTH_NAMES.map((name, k) => new Option(name, String(k + 1))));
		day.append(...Array.from({ length: 31 }, (_, k) => new Option(String(k + 1))));
	}

	function fitDays(root, e) {
		const [month, day] = root.querySelectorAll('select');
		const max = month.value ? daysInMonth(2024, month.value - 1) : 31;
		for (const option of day.options) if (option.value) option.hidden = option.disabled = +option.value > max;
		if (+day.value > max) day.value = e.day = String(max);
		for (const select of [month, day]) select.classList.toggle('unset', !select.value);
	}

	function addEvent(e) {
		state.events.push(e);
		buildRows();
		rows.at(-1).name.focus();
	}

	function removeEvent(e) {
		if (state.events.length > 1) {
			state.events.splice(state.events.indexOf(e), 1);
		} else {
			state.events = [];
			state.events = [blankEvent()];
		}
		buildRows();
		elById('add-event').focus({ focusVisible: false });
	}

	// Findings

	let finding = null;

	function drawFinding() {
		const age = currentAge();
		setAttr(
			elById('finding-wedge'),
			'd',
			finding && age > finding.from ? wedgePath(finding.from / age, Math.min(finding.to, age) / age) : '',
		);
	}

	function setFinding(key) {
		if (key) {
			const index = Number(key[0]);
			const side = key[1] === 'b' ? 1 : 0;
			const [age, length, name] = FINDINGS[index][side];
			const otherName = FINDINGS[index][1 - side][2];
			finding = { key, from: age - length, to: age, name };
			elById('finding-compare').textContent = `Compare with ${otherName[0].toLowerCase()}${otherName.slice(1)}`;
			elById('finding-compare').dataset.f = `${index}${side ? 'a' : 'b'}`;
			elById('finding-wedge').dataset.f = key;
			elById('finding-key').dataset.f = key;
			state.paused = true;
			showPause();
			setAge(age);
			document
				.querySelector('.age')
				.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'start' });
		} else {
			finding = null;
		}
		for (const a of document.querySelectorAll('#findings-list a[data-f]'))
			a.classList.toggle('on', a.dataset.f === key);
		elById('finding-key').hidden = !finding;
		elById('event-wedges').style.display = finding ? 'none' : '';
		elById('event-key').hidden = Boolean(finding);
		drawFinding();
		updateFindingNote();
	}

	function updateFindingNote() {
		if (!finding) return;
		const age = settledAge();
		const v = age > finding.from ? ((Math.min(finding.to, age) - finding.from) / age) * 100 : 0;
		const share = !v ? 'not yet at this age' : v < 0.1 ? 'less than 0.1%' : `${+(v + 1e-9).toFixed(1)}%`;
		setText(elById('finding-text'), `${finding.name}, ${share}.`);
	}

	document.addEventListener('click', e => {
		const link = e.target instanceof Element ? e.target.closest('a[data-f]') : null;
		if (!(link instanceof HTMLAnchorElement)) return;
		e.preventDefault();
		setFinding(link.dataset.f ?? null);
	});
	elById('finding-clear').addEventListener('click', () => setFinding(null));

	let emailFilled = false;
	function fillEmailAddress() {
		if (emailFilled) return;
		emailFilled = true;
		const address = ['jacob', 'alltradesco'].join(String.fromCharCode(64)) + '.com';
		elById('findings-email').href = `mailto:${address}?subject=${encodeURIComponent('Relativity Clock Findings')}`;
	}
	for (const type of ['pointerenter', 'pointerdown', 'touchstart', 'focus']) {
		elById('findings-email').addEventListener(type, fillEmailAddress, { passive: true });
	}

	function pluralize(name) {
		const [, head, tail = ''] = /^(.+?)(\s(?:of|with|at|in|for)\s.*)?$/i.exec(name) ?? [name, name];
		const m = /^(.*?)([\p{L}\p{N}'’]+)([^\p{L}\p{N}]*)$/u.exec(head);
		if (!m) return name;
		const [, before, word, after] = m;
		const lower = word.toLowerCase();
		const caps = word.length > 1 && word === word.toUpperCase() && /\p{Lu}/u.test(word);
		/** @param {string} s */
		const suffix = s => (caps ? s.toUpperCase() : s);
		let result;
		if (/['’]s?$/.test(lower) || /^(gras|series)$/.test(lower)) result = word;
		else if (/(ss|us|is|as|x|z|ch|sh)$/.test(lower)) result = word + suffix('es');
		else if (/s$/.test(lower)) result = word;
		else if (/[^aeiou]y$/.test(lower) && lower !== 'july') result = word.slice(0, -1) + suffix('ies');
		else result = word + suffix('s');
		return before + result + after + tail;
	}

	// Settings

	for (const rowId of ['slice-unit', 'speed']) {
		elById(rowId).replaceChildren(
			...UNITS.map(([short, name], i) => {
				const button = document.createElement('button');
				button.type = 'button';
				setText(button, short);
				setAttr(button, 'aria-label', name);
				button.addEventListener('click', () => changeSetting(rowId, i));
				return button;
			}),
		);
	}

	function changeSetting(rowId, i) {
		if (rowId === 'speed') {
			if (i !== state.speed) {
				state.age = currentAge();
				elapsed = 0;
				state.speed = i;
			}
		} else {
			state.slice = state.slice === i ? -1 : i;
		}
		updateAge();
		updateCaptions();
	}

	// Quotes

	elById('quotes').append(
		...QUOTES.map(([text, author]) => {
			const ghost = document.createElement('p');
			const by = document.createElement('span');
			ghost.className = 'ghost';
			setAttr(ghost, 'aria-hidden', 'true');
			by.className = 'by';
			setText(by, `– ${author}`);
			ghost.append(`${text} `, by);
			return ghost;
		}),
	);

	let deck = [];
	let quoteIndex = -1;
	let quoteSpin = 0;
	function showNextQuote() {
		if (!deck.length) deck = QUOTES.map((_, i) => i).filter(i => i !== quoteIndex);
		quoteIndex = deck.splice(Math.floor(Math.random() * deck.length), 1)[0];
		const [text, author, link] = QUOTES[quoteIndex];
		setText(elById('quote-text'), text);
		if (!link) {
			setText(elById('quote-author'), `– ${author}`);
			return;
		}
		const a = document.createElement('a');
		a.href = link;
		a.target = '_blank';
		a.rel = 'noopener';
		setText(a, author);
		elById('quote-author').replaceChildren('– ', a);
	}
	elById('next-quote').addEventListener('click', () => {
		showNextQuote();
		quoteSpin -= 180;
		const icon = elById('next-quote').firstElementChild;
		if (icon instanceof SVGElement) icon.style.transform = `rotate(${quoteSpin}deg)`;
	});

	// Drawers

	function showDrawers() {
		elById('personalize-panel').classList.toggle('open', state.personalizeOpen);
		elById('findings-panel').classList.toggle('open', state.findingsOpen);
		setAttr(elById('personalize-toggle'), 'aria-expanded', String(state.personalizeOpen));
		setAttr(elById('findings-toggle'), 'aria-expanded', String(state.findingsOpen));
	}
	elById('personalize-toggle').addEventListener('click', () => {
		state.personalizeOpen = !state.personalizeOpen;
		showDrawers();
	});
	elById('findings-toggle').addEventListener('click', () => {
		state.findingsOpen = !state.findingsOpen;
		showDrawers();
	});

	//  Pause

	function showPause() {
		elById('clock').setAttribute('aria-pressed', String(state.paused));
		elById('clock').setAttribute(
			'aria-label',
			`Clock, a circle swept by a rotating hand. ${state.paused ? 'Paused' : 'Pause'}`,
		);
	}
	function togglePause() {
		state.paused = !state.paused;
		showPause();
		updateAge();
		updateCaptions();
	}

	elById('clock').addEventListener('click', togglePause);
	elById('clock').addEventListener('mousedown', e => e.preventDefault());

	let spaceDown = false;

	elById('clock').addEventListener('keydown', e => {
		if (e.key === 'Enter' && !e.repeat) togglePause();
		if (e.key === ' ') {
			e.preventDefault();
			spaceDown = true;
		}
	});
	elById('clock').addEventListener('keyup', e => {
		if (e.key !== ' ' || !spaceDown) return;
		spaceDown = false;
		togglePause();
	});
	elById('clock').addEventListener('blur', () => (spaceDown = false));

	addEventListener('resize', updateCaptions);

	// Birth date, events, slider

	elById('born').addEventListener('input', () => {
		state.born = elById('born').value;
		useBirth();
	});
	elById('back-to-age').addEventListener('click', () => {
		setFinding(null);
		useBirth();
	});
	elById('add-event').addEventListener('click', () => addEvent(blankEvent()));
	elById('add-repeating-day').addEventListener('click', () => addEvent(blankRepeat()));

	const slider = elById('age');
	slider.addEventListener('pointerdown', () => {
		held = true;
	});
	slider.addEventListener('input', () => {
		held = true;
		setAge(slider.value * MONTH);
	});

	for (const type of ['pointerup', 'pointercancel', 'mouseup', 'touchend', 'touchcancel', 'change', 'blur']) {
		addEventListener(type, () => (held = false), true);
	}

	//  Theme

	const THEME_KEY = 'clock-theme';
	const root = document.documentElement;
	const darkDevice = matchMedia('(prefers-color-scheme: dark)');

	const deviceTheme = () => (darkDevice.matches ? 'dark' : 'light');
	const currentTheme = () => root.dataset.theme || deviceTheme();

	const MOON = 'M20.5 14A8.5 8.5 0 1 1 10 3.5 7 7 0 0 0 20.5 14Z';
	const SUN =
		'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4';

	function showThemeButton() {
		const dark = currentTheme() === 'dark';
		const label = `Switch to ${dark ? 'light' : 'dark'} mode`;
		setAttr(elById('theme-toggle').querySelector('path'), 'd', dark ? SUN : MOON);
		setAttr(elById('theme-toggle'), 'aria-label', label);
		setAttr(elById('theme-toggle'), 'title', label);
	}
	function applyTheme(theme) {
		if (theme === 'light' || theme === 'dark') root.dataset.theme = theme;
		else delete root.dataset.theme;
		showThemeButton();
	}
	elById('theme-toggle').addEventListener('click', () => {
		const next = currentTheme() === 'dark' ? 'light' : 'dark';
		const following = next === deviceTheme();
		applyTheme(following ? null : next);
		try {
			if (following) localStorage.removeItem(THEME_KEY);
			else localStorage.setItem(THEME_KEY, next);
		} catch {
			// Storage can be blocked (private mode); the theme just won't persist.
		}
		showThemeButton();
	});
	darkDevice.addEventListener('change', showThemeButton);
	addEventListener('storage', e => {
		if (e.key === THEME_KEY || e.key === null) applyTheme(e.newValue);
	});

	//  Start-up

	const captionObserver = new ResizeObserver(() => {
		ageReadoutWidth = elById('age-readout').clientWidth;
		rollOffsetWidth = elById('age-text').offsetWidth;
		updateCaptions();
	});

	captionObserver.observe(elById('age-readout'));
	captionObserver.observe(elById('age-text'));

	elById('born').max = isoDate(new Date());
	state.events = [blankEvent()];
	showThemeButton();
	showDrawers();
	showPause();
	showNextQuote();
	buildRows();
	setAge(0);
	requestAnimationFrame(t => {
		lastFrame = t;
		frame(t);
	});
})();
