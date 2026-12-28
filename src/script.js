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
		cut: DAY,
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
	const settledAge = () => currentAge(Math.floor(elapsed + FLOAT_DRIFT_FIX)); // as of the last full second, for the captions
	const circleSize = () => Math.max(currentAge(), speedDays());

	function setAge(days) {
		state.age = days;
		elapsed = 0;
		phase = 0;
		captionOffset = null;
		tick();
		updateCaptions();
	}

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

		markPressed('cut', state.cut);

		elById('age').setAttribute('aria-valueText', `${ageWords(age, ', ')} old`);

		// elById('slice-note').textContent = shareText(age);
		// update event notes
		// update finding note
	}

	function markPressed(rowId, index) {
		// [...elById(rowId).children].forEach((b, i) => b.setAttribute('aria-pressed', String(i === index)));
	}

	function shareText(age) {
		if (state.cut < 0) return 'Nothing highlighted';

		const [, name, length] = UNITS[state.cut];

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
		const goal = state.cut < 0 ? 0 : Math.min(1, UNITS[state.cut][2] / circleSize());
		if (sliceShown === null || reducedMotion.matches || Math.abs(goal - sliceShown) < FLOAT_DRIFT_FIX) {
			sliceShown = goal;
		} else {
			sliceShown += (goal - sliceShown) * (1 - Math.exp(-dt * 12));
		}
		elById('slice').setAttribute('d', wedgePath(0, sliceShown));
	}

	function drawHand(now) {
		const rate = speedDays() / circleSize();

		elById('hand-blur').setAttribute('d', rate > 1.5 ? wedgePath(-Math.min(1, rate * 0.05), 0) : '');
		elById('hand-line').style.opacity = rate > 2 ? Math.max(0, 1 - (rate - 2) / 8) : 1;
		if (!reducedMotion.matches || now - lastHandDraw >= 1000) {
			lastHandDraw = now;
			elById('clock-hand').setAttribute('transform', `rotate(${phase * 360})`);
		}
	}

	// Findings

	let finding = null;

	function drawFinding() {
		const age = currentAge();
		elById('finding-wedge').setAttribute(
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
		return p.ages.filter(a => a < age); // the slider can move the age back below cached ones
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
			path.setAttribute('d', d);
		}
	}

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

	//  Start-up

	setAge(0);
	requestAnimationFrame(t => {
		lastFrame = t;
		frame(t);
	});
})();
