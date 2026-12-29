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
		birthDate: '',
		speed: DAY,
		slice: DAY,
		paused: false,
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

	function find(root, selector, type) {
		const el = root.querySelector(selector);
		if (!(el instanceof type)) throw new Error(`${selector} is missing or not a ${type.name}`);
		return el;
	}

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
		tick();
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

	function centerCaption() {
		const roll = elById('age-text');
		const lead = roll.textContent.split(' ')[1].replace(/s$/, '');
		if (lead !== captionLead) {
			captionLead = lead;
			captionOffset = null;
		}
		const goal = (elById('age-readout').clientWidth - roll.offsetWidth) / 2;
		captionOffset =
			captionOffset === null || reducedMotion.matches ? goal : captionOffset + (goal - captionOffset) * 0.08;
		roll.style.transform = `translateX(${captionOffset.toFixed(2)}px)`;
	}

	function tick() {
		const age = currentAge();
		updateAccent(age);
		if (!zeroIsFleeting(age)) elById('age-text').textContent = `${ageWords(age, ' ')} old`;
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
		if (elById('expectancy').textContent !== String(endYears)) elById('expectancy').textContent = endYears;
	}

	function updateCaptions() {
		const age = settledAge();

		// elById('back-to-age').hidden = !state.born;

		markPressed('speed', state.speed);

		markPressed('slice-unit', state.slice);

		setAttr(elById('age'), 'aria-valueText', `${ageWords(age, ', ')} old`);
		elById('slice-note').textContent = shareText(age);
		// update event notes
		// update finding note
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
		if (newSecond || !reducedMotion.matches) tick();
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

	// Quotes

	for (const [text, author] of QUOTES) {
		const ghost = document.createElement('p');
		const by = document.createElement('span');
		ghost.className = 'ghost';
		setAttr(ghost, 'aria-hidden', 'true');
		by.className = 'by';
		by.textContent = `– ${author}`;
		ghost.append(`${text} `, by);
		elById('quotes').append(ghost);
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

	// Date Math and Birth Date

	function parseDate(text) {
		const [y, m, d] = text.split('-').map(Number);
		const date = new Date(2000, m - 1, d);
		date.setFullYear(y, m - 1, d);
		return date;
	}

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
	// Events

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

	// Settings

	function toggleSlice(i) {
		state.slice = state.slice === i ? -1 : i;
		changed();
	}

	for (const rowId of ['slice-unit', 'speed']) {
		elById(rowId).replaceChildren(
			...UNITS.map(([short, name], i) => {
				const button = document.createElement('button');
				button.type = 'button';
				button.textContent = short;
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
		tick();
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
			by.textContent = `– ${author}`;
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
		a.textContent = author;
		elById('quote-author').replaceChildren('– ', a);
	}
	elById('next-quote').addEventListener('click', () => {
		showNextQuote();
		quoteSpin -= 180;
		const icon = elById('next-quote').firstElementChild;
		if (icon instanceof SVGElement) icon.style.transform = `rotate(${quoteSpin}deg)`;
	});

	//  Pause

	const showPause = () => setAttr(elById('clock'), 'aria-pressed', String(state.paused));
	function togglePause() {
		state.paused = !state.paused;
		showPause();
		changed();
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

	// Slider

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
		setAttr(find(elById('theme-toggle'), 'path', SVGPathElement), 'd', dark ? SUN : MOON);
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
		} catch {}
	});
	darkDevice.addEventListener('change', showThemeButton);
	addEventListener('storage', e => {
		if (e.key === THEME_KEY || e.key === null) applyTheme(e.newValue);
	});

	//  Start-up

	showThemeButton();
	showNextQuote();
	setAge(0);
	requestAnimationFrame(t => {
		lastFrame = t;
		frame(t);
	});
})();
