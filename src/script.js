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

	//  Age Caption, Slider, Captions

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
		// updateAccent(age);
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
})();
