import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
import { activeSection } from '../src/scripts/navigation.ts';

test('active navigation follows section positions, not link order', () => {
	const positions = [{ id: 'work', top: 700 }, { id: 'background', top: 100 }, { id: 'contact', top: 1000 }];
	assert.equal(activeSection(positions, 200, false), 'background');
	assert.equal(activeSection(positions, 800, false), 'work');
	assert.equal(activeSection(positions, 50, false), undefined);
	assert.equal(activeSection(positions, 200, true), 'contact');
	assert.equal(activeSection([], 200, true), undefined);
	assert.equal(positions[0].id, 'work', 'input is not mutated');
});

test('section boundaries activate inclusively and returning to the intro clears selection', () => {
	assert.equal(activeSection([{ id: 'background', top: 224 }], 224, false), 'background');
	assert.equal(activeSection([{ id: 'background', top: 225 }], 224, false), undefined);
});

const clientCode = ts.transpileModule(readFileSync(new URL('../src/scripts/interactions.ts', import.meta.url), 'utf8'), {
	compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;

function clientHarness({ reducedMotion = false, observerSupported = true } = {}) {
	const listeners = new Map();
	const listen = (name, callback) => {
		const previous = listeners.get(name);
		listeners.set(name, (event) => { previous?.(event); callback(event); });
	};
	let observer;
	const motion = {
		matches: reducedMotion,
		addEventListener: (name, callback) => listen(`motion:${name}`, callback),
	};
	class FakeElement {
		dataset = { revealOrder: '2' };
		classes = new Set();
		classList = { add: (name) => this.classes.add(name), remove: (name) => this.classes.delete(name) };
		animations = [];
		getBoundingClientRect() { return { top: 400, bottom: 600 }; }
		contains() { return false; }
		closest() { return this; }
		animate(keyframes, options) {
			const animation = { keyframes, options, cancelled: false, cancel() { this.cancelled = true; this.oncancel?.(); } };
			this.animations.push(animation);
			return animation;
		}
	}
	class FakeObserver {
		observed = new Set();
		constructor(callback) { this.callback = callback; observer = this; }
		observe(element) { this.observed.add(element); }
		unobserve(element) { this.observed.delete(element); }
		disconnect() { this.observed.clear(); }
	}
	const elements = [new FakeElement(), new FakeElement()];
	const doc = {
		querySelectorAll: (selector) => selector === '[data-reveal]' ? elements : [],
		querySelector: () => null,
		activeElement: null,
		documentElement: { style: { setProperty() {} } },
		addEventListener: (name, callback) => listen(`document:${name}`, callback),
	};
	const win = {
		matchMedia: () => motion,
		addEventListener: (name, callback) => listen(`window:${name}`, callback),
		requestAnimationFrame: (callback) => callback(),
	};
	if (observerSupported) win.IntersectionObserver = FakeObserver;
	vm.runInNewContext(clientCode, {
		window: win, document: doc, Element: FakeElement, IntersectionObserver: FakeObserver,
		exports: {}, require: () => ({ activeSection }),
	});
	return { elements, listeners, motion, observer };
}

test('reveals run once, with a short bounded stagger', () => {
	const { elements, observer } = clientHarness();
	const element = elements[0];
	assert.ok(element.classes.has('reveal-pending'));
	observer.callback([{ target: element, isIntersecting: false }]);
	assert.equal(element.animations.length, 0);
	observer.callback([{ target: element, isIntersecting: true }]);
	assert.ok(!element.classes.has('reveal-pending'));
	assert.ok(!observer.observed.has(element));
	assert.equal(element.animations[0].options.duration, 600);
	assert.equal(element.animations[0].options.delay, 130);
	observer.callback([{ target: element, isIntersecting: true }]);
	assert.equal(element.animations.length, 1);
});

test('reduced motion and unsupported observers leave content visible', () => {
	for (const options of [{ reducedMotion: true }, { observerSupported: false }]) {
		const { elements, observer } = clientHarness(options);
		assert.equal(observer, undefined);
		assert.ok(elements.every((element) => !element.classes.size && !element.animations.length));
	}
});

test('changing motion preference reveals pending content and cancels active movement', () => {
	const { elements, observer, motion, listeners } = clientHarness();
	observer.callback([{ target: elements[0], isIntersecting: true }]);
	motion.matches = true;
	listeners.get('motion:change')();
	assert.ok(elements[0].animations[0].cancelled);
	assert.ok(elements.every((element) => !element.classes.has('reveal-pending')));
	assert.equal(observer.observed.size, 0);
});

test('keyboard focus reveals content immediately without waiting for an animation', () => {
	const { elements, listeners } = clientHarness();
	listeners.get('document:focusin')({ target: elements[0] });
	assert.ok(!elements[0].classes.has('reveal-pending'));
	assert.equal(elements[0].animations.length, 0);
});

test('keyboard focus also cancels a reveal already in progress', () => {
	const { elements, observer, listeners } = clientHarness();
	observer.callback([{ target: elements[0], isIntersecting: true }]);
	listeners.get('document:focusin')({ target: elements[0] });
	assert.ok(elements[0].animations[0].cancelled);
});

test('printing and back-forward restoration show every pending element', () => {
	for (const name of ['window:beforeprint', 'window:pageshow']) {
		const { elements, listeners } = clientHarness();
		listeners.get(name)({ persisted: true });
		assert.ok(elements.every((element) => !element.classes.has('reveal-pending')));
	}
});
