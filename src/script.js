// Relativity Clock 1.0.0
// Concept and design: Jacob Reed
// Code: Brahm Van Houzen, written by hand from Jacob's 0.5.2 prototype

(() => {
	'use strict';

	// Constants and State

	const elById = id => document.getElementById(id);
	const SVG_NS = 'http://www.w3.org/2000/svg';

	const reducedMotion = matchMedia('(prefers-reduced-motion:reduce)');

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
	const settledAge = () => currentAge(Math.floor(elapsed + 1e-6)); // as of the last full second, for the captions
	const circleSize = () => Math.max(currentAge(), speedDays());

	function setAge(days) {
		state.age = days;
		elapsed = 0;
		phase = 0;
	}
})();
