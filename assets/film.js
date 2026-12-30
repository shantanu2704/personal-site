/* The film: one scroll value drives the camera, the light and the captions. */
(function () {
	var root = document.documentElement;
	var film = document.querySelector('.film'), stage = document.querySelector('.film-stage');
	if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
	function moving() { return root.classList.contains('has-film'); }

	// Cards rise once, and a gold light follows the pointer.
	var cards = document.querySelectorAll('.card');
	var seen = new IntersectionObserver(function (list) {
		list.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); seen.unobserve(e.target); } });
	}, { threshold: 0.12 });
	cards.forEach(function (card, i) {
		card.classList.add('rise');
		card.style.setProperty('--d', (i % 4) * 0.09 + 's');
		seen.observe(card);
		card.addEventListener('pointermove', function (e) {
			var r = card.getBoundingClientRect();
			card.style.setProperty('--mx', e.clientX - r.left + 'px');
			card.style.setProperty('--my', e.clientY - r.top + 'px');
		});
	});
	if (!stage) return;

	// Decorative layers sit on the picture and share its box, so they stay aligned at any size.
	var plate = document.createElement('div');
	plate.className = 'plate';
	plate.setAttribute('aria-hidden', 'true');
	var image = stage.querySelector('img.wp-block-cover__image-background');
	stage.insertBefore(plate, stage.firstChild);
	plate.appendChild(image);
	plate.insertAdjacentHTML('beforeend',
		'<div class="night"></div><div class="dusk"></div><img class="window" alt="" src="' + window.sofaSaga.window + '"><div class="firelight"><i></i></div><div class="lamp"></div><div class="cup"></div><div class="holo"></div>' +
		'<svg class="orbits" viewBox="0 0 320 240"><ellipse pathLength="100" cx="160" cy="113" rx="158" ry="40" transform="rotate(12 160 113)"/><ellipse pathLength="100" cx="160" cy="113" rx="150" ry="52" transform="rotate(-22 160 113)"/></svg>' +
		'<div class="steam"><i></i><i></i><i></i></div><canvas class="dust"></canvas>');
	// The last shot: out through the window and onto the road. Loaded after everything else.
	var ride = document.createElement('div');
	ride.className = 'ride';
	ride.setAttribute('aria-hidden', 'true');
	plate.after(ride);
	function loadRide() { ride.innerHTML = '<picture><source media="(max-width:700px) and (orientation:portrait)" srcset="' + window.sofaSaga.tall + '"><img alt="" src="' + window.sofaSaga.ride + '"></picture><i></i>'; }
	if (document.readyState === 'complete') loadRide(); else addEventListener('load', loadRide);

	var beats = stage.querySelectorAll('.beat');
	var canvas = plate.querySelector('.dust'), ctx = canvas.getContext('2d'), motes = [];
	canvas.width = 1000; canvas.height = 600;
	for (var i = 0; i < (innerWidth < 700 ? 26 : 60); i++) {
		motes.push({ x: 430 + Math.random() * 380, y: 130 + Math.random() * 330, r: 0.4 + Math.random() * 1.1, s: Math.random() * 6.3, v: 0.05 + Math.random() * 0.12 });
	}

	function line(p, a, b) { return Math.min(1, Math.max(0, (p - a) / (b - a))); }
	function ramp(p, a, b) { var t = Math.min(1, Math.max(0, (p - a) / (b - a))); return t * t * (3 - 2 * t); }
	var p = -1, visible = true, frame = 0, tick = 0;
	function target() {
		var r = film.getBoundingClientRect();
		return Math.min(1, Math.max(0, -r.top / (r.height - stage.offsetHeight)));
	}
	function show(el, v) {
		if (!el) return;
		el.style.opacity = v;
		el.style.transform = 'translateY(' + (1 - v) * 18 + 'px)';
		el.style.visibility = v < 0.02 ? 'hidden' : 'visible';
	}
	function paint() {
		// The camera moves from the first pixel of scroll, so it is clear that scrolling does something.
		var s = stage.style, out = ramp(p, 0.55, 0.8);
		s.setProperty('--zoom', 1 + line(p, 0, 0.55) * 0.32 + out * out * 4);
		s.setProperty('--pan', 0.44 + line(p, 0, 0.42) * 0.29);
		s.setProperty('--night', ramp(p, 0.04, 0.34));
		s.setProperty('--fire', ramp(p, 0.1, 0.34));
		s.setProperty('--ride', ramp(p, 0.64, 0.76));
		s.setProperty('--ridezoom', 1.35 - line(p, 0.6, 1) * 0.33);
		show(beats[0], 1 - ramp(p, 0.06, 0.17));
		show(beats[1], ramp(p, 0.17, 0.27) * (1 - ramp(p, 0.54, 0.61)));
		show(beats[2], ramp(p, 0.74, 0.83));
		show(cue, 1 - ramp(p, 0.02, 0.1));
	}
	function dust() {
		var light = 1 - ramp(p, 0.04, 0.34) * 0.55;
		ctx.clearRect(0, 0, 1000, 600);
		ctx.fillStyle = p > 0.3 ? '#ffb070' : '#ffe9c8';
		motes.forEach(function (m) {
			m.s += 0.012; m.y -= m.v; m.x += Math.sin(m.s) * 0.12;
			if (m.y < 120) m.y = 470;
			ctx.globalAlpha = (0.25 + 0.25 * Math.sin(m.s)) * light;
			ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, 7); ctx.fill();
		});
	}
	function loop() {
		frame = 0;
		if (!moving()) return;
		var t = target(), next = p < 0 ? t : p + (t - p) * 0.35;
		if (Math.abs(t - next) < 0.001) next = t;
		if (next !== p) { p = next; paint(); }
		if (tick++ % 2 === 0) dust();
		if (visible) wake();
	}
	function wake() { if (!frame) frame = requestAnimationFrame(loop); }

	var cue = document.createElement('button');
	cue.type = 'button';
	cue.className = 'cue';
	cue.innerHTML = 'Scroll<span aria-hidden="true"></span>';
	cue.setAttribute('aria-label', 'Next shot');
	cue.addEventListener('click', function () { step(1); });
	stage.appendChild(cue);

	// Motion off means the still page: no pinned hero, no camera, no animation.
	var button = document.createElement('button');
	button.type = 'button';
	button.className = 'pause';
	function label() { button.textContent = moving() ? 'Turn off motion' : 'Turn on motion'; }
	button.addEventListener('click', function () {
		var on = !moving();
		root.classList.toggle('has-film', on);
		try { localStorage.setItem('motion', on ? 'on' : 'off'); } catch (e) {}
		if (!on) {
			stage.removeAttribute('style');
			beats.forEach(function (b) { b.removeAttribute('style'); });
		}
		p = -1;
		cancelAnimationFrame(glide); goal = null;
		scrollTo({ top: 0, behavior: 'instant' });
		label(); wake();
	});
	stage.appendChild(button);

	// One swipe, one shot: name, panic, ride, cards. Below the cards the page scrolls freely.
	// CSS scroll snapping springs back on a gentle swipe and skips shots on a hard one.
	var glide = 0, goal = null, held = false, began = 0, last = 0, peak = 0, low = 0, fresh = 0, way = 1, y0 = scrollY, rest = 0;
	function stops() {
		var L = film.offsetHeight - stage.offsetHeight, top = film.offsetTop;
		return [top, top + L * 0.42, top + L, top + film.offsetHeight].map(Math.round);
	}
	function glideTo(y) {
		cancelAnimationFrame(glide);
		var from = scrollY, t0 = performance.now();
		goal = y;
		(function move(now) {
			var t = Math.min(1, Math.max(0, (now - t0) / 800)), e = t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t);
			scrollTo({ top: from + (y - from) * e, behavior: 'instant' });
			if (t < 1) glide = requestAnimationFrame(move); else goal = null;
		})(t0);
	}
	function step(dir) {
		var at = goal === null ? scrollY : goal, s = stops();
		if (dir < 0) s.reverse();
		var next = s.find(function (y) { return (y - at) * dir > 2; });
		if (next !== undefined) glideTo(next);
	}
	// True while the film owns the scroll in this direction.
	function owns(dir) {
		if (!moving()) return false;
		var at = goal === null ? scrollY : goal, s = stops();
		return dir > 0 ? at < s[3] - 2 : at > s[0] + 2 && at <= s[3] + 2;
	}
	addEventListener('wheel', function (e) {
		if (!moving() || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
		var d = Math.abs(e.deltaY) * (e.deltaMode ? 16 : 1), dir = e.deltaY > 0 ? 1 : -1, now = e.timeStamp;
		if (!d) return;
		// Speed, not size: a busy browser merges several wheel events into one big one.
		var gap = now - last, speed = d / Math.max(8, Math.min(gap, 140));
		if (held) {
			// A trackpad keeps sending a fading tail after the fingers lift. Only a pause, a turn, a fresh push or a steady pull is a new swipe.
			var age = now - began;
			if (speed > peak) peak = low = speed; else low = Math.min(low, speed);
			fresh = age > 450 && (dir !== way || speed > low * 2 + 0.6) ? fresh + 1 : 0;
			if ((age > 450 && gap > 140) || fresh > 2 || (age > 1000 && speed > 0.5 && speed > peak * 0.5)) held = false;
		}
		last = now;
		if (!held) {
			if (!owns(dir)) return;
			held = true; began = now; fresh = 0; peak = low = speed; way = dir;
			step(dir);
		}
		if (e.cancelable) e.preventDefault();
	}, { passive: false });
	var finger = null;
	addEventListener('touchstart', function (e) { finger = e.touches.length === 1 ? { y: e.touches[0].clientY, used: false } : null; }, { passive: true });
	addEventListener('touchmove', function (e) {
		if (!finger || e.touches.length !== 1) return;
		var d = finger.y - e.touches[0].clientY, dir = d > 0 ? 1 : -1;
		if (!finger.used && !owns(dir)) return;
		if (e.cancelable) e.preventDefault();
		if (!finger.used && Math.abs(d) > 24) { finger.used = true; step(dir); }
	}, { passive: false });
	addEventListener('touchend', function (e) { if (!e.touches.length) finger = null; });
	addEventListener('keydown', function (e) {
		if (e.altKey || e.ctrlKey || e.metaKey || e.target.closest('button,input,textarea,select' + (e.key === ' ' ? '' : ',[contenteditable]'))) return;
		var dir = e.key === 'ArrowDown' || e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey) ? 1 : e.key === 'ArrowUp' || e.key === 'PageUp' || e.key === ' ' ? -1 : 0;
		if (!dir || !owns(dir)) return;
		e.preventDefault();
		if (!e.repeat || goal === null) step(dir);
	});
	// Anything else that stops between shots, such as the scrollbar or a fling up from the cards, settles on one.
	addEventListener('scroll', function () {
		if (scrollY !== y0) way = goal === null ? (scrollY > y0 ? 1 : -1) : way;
		y0 = scrollY;
		clearTimeout(rest);
		if (goal === null && moving()) rest = setTimeout(function () {
			var s = stops();
			if (goal !== null || finger || scrollY > s[3] || s.some(function (y) { return Math.abs(y - scrollY) < 3; })) return;
			step(way);
		}, 180);
	}, { passive: true });

	addEventListener('scroll', wake, { passive: true });
	addEventListener('resize', wake);
	new IntersectionObserver(function (e) { visible = e[0].isIntersecting; plate.classList.toggle('is-paused', !visible); wake(); }).observe(stage);
	label(); wake();
})();
