import { activeSection } from './navigation';

function setupReveals() {
	const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
	if (motion.matches || !('IntersectionObserver' in window) || !('animate' in Element.prototype)) return;

	const elements = [...document.querySelectorAll<HTMLElement>('[data-reveal]')];
	const animations = new Map<HTMLElement, Animation>();
	const pending = new Set(elements);
	const observer = new IntersectionObserver((entries) => {
		for (const entry of entries) {
			if (entry.isIntersecting) reveal(entry.target as HTMLElement);
		}
	}, { threshold: 0, rootMargin: '0px 0px -16px 0px' });

	function reveal(element: HTMLElement, immediately = false) {
		if (immediately) animations.get(element)?.cancel();
		if (!pending.delete(element)) return;
		observer.unobserve(element);
		element.classList.remove('reveal-pending');
		if (immediately || motion.matches) return;

		const order = Math.min(3, Math.max(0, Number(element.dataset.revealOrder) || 0));
		const animation = element.animate([
			{ opacity: 0, transform: 'translateY(16px)' },
			{ opacity: 1, transform: 'translateY(0)' },
		], {
			duration: 600,
			delay: order * 65,
			easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
			fill: 'backwards',
		});
		animations.set(element, animation);
		animation.onfinish = animation.oncancel = () => animations.delete(element);
	}

	function showAll() {
		observer.disconnect();
		for (const element of pending) reveal(element, true);
		for (const animation of animations.values()) animation.cancel();
		animations.clear();
	}

	for (const element of elements) {
		// Restored scroll positions must not hide content already passed or focused.
		if (element.getBoundingClientRect().bottom <= 0 || element.contains(document.activeElement)) {
			reveal(element, true);
		} else {
			element.classList.add('reveal-pending');
			observer.observe(element);
		}
	}

	document.addEventListener('focusin', (event) => {
		if (!(event.target instanceof Element)) return;
		const element = event.target.closest<HTMLElement>('[data-reveal]');
		if (element) reveal(element, true);
	});
	motion.addEventListener('change', showAll, { once: true });
	window.addEventListener('beforeprint', showAll);
	window.addEventListener('pageshow', (event) => {
		if (event.persisted) showAll();
	});
}

function setupNavigation() {
	const header = document.querySelector<HTMLElement>('.site-header');
	const links = [...document.querySelectorAll<HTMLAnchorElement>('[data-section-link]')];
	const sections = links.flatMap((link) => {
		const element = document.getElementById(link.dataset.sectionLink ?? '');
		return element ? [{ link, element }] : [];
	});
	let scheduled = false;
	let headerHeight = 0;

	function update() {
		scheduled = false;
		const height = header?.getBoundingClientRect().height ?? 0;
		if (height !== headerHeight) {
			headerHeight = height;
			document.documentElement.style.setProperty('--header-height', `${height}px`);
		}
		if (!sections.length) return;
		const activationLine = Math.max(height + 32, window.innerHeight * 0.28);
		const atBottom = window.scrollY > 0 &&
			window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
		const current = activeSection(
			sections.map(({ element }) => ({ id: element.id, top: element.getBoundingClientRect().top })),
			activationLine,
			atBottom,
		);
		for (const { link, element } of sections) {
			if (element.id === current) link.setAttribute('aria-current', 'location');
			else link.removeAttribute('aria-current');
		}
	}

	function schedule() {
		if (scheduled) return;
		scheduled = true;
		window.requestAnimationFrame(update);
	}

	window.addEventListener('scroll', schedule, { passive: true });
	window.addEventListener('resize', schedule);
	window.addEventListener('pageshow', schedule);
	window.addEventListener('load', schedule, { once: true });
	if (header && 'ResizeObserver' in window) new ResizeObserver(schedule).observe(header);
	update();
}

setupReveals();
setupNavigation();
