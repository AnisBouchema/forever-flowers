// Sample one damped spring for WAAPI. Browsers interpolate the keyframes
// without a JS frame loop or per-stem layout reads.
function spring({ mass = 1, stiffness = 196, damping = 20 } = {}) {
  const samples = [0];
  let x = 0;
  let velocity = 0;
  for (let i = 1; i <= 84; i++) {
    velocity += ((1 - x) * stiffness - velocity * damping) / mass / 120;
    x += velocity / 120;
    if (i % 4 === 0) samples.push(x);
  }
  samples[samples.length - 1] = 1;
  return samples;
}
const progress = spring();
const fadeIn = [{ opacity: 0 }, { opacity: 1 }];
const fadeOut = [...fadeIn].reverse();

/** Lifetime and motion preferences belong to one stage, including its SVG CSS. */
export function stageMotion(svg, reducedMotion) {
  const media = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reduced = Boolean(reducedMotion || media.matches);
  let onScreen = true;
  const transitions = new Map();
  const sways = new Map();
  const visible = () => onScreen && !document.hidden;

  function run(node, frames, duration, done, extra) {
    if (!visible()) {
      done?.();
      return { cancel() {} };
    }
    const animation = node.animate(frames, { duration, ...extra });
    transitions.set(animation, done);
    animation.oncancel = () => transitions.delete(animation);
    animation.onfinish = () => {
      if (transitions.delete(animation)) done?.();
    };
    return { cancel() {
      if (transitions.delete(animation)) animation.cancel();
    } };
  }

  // The final transforms are already on the SVG. Commit removals synchronously
  // since browsers may defer animation events while the tab is hidden.
  function settle() {
    for (const [animation, done] of transitions) {
      transitions.delete(animation);
      animation.cancel();
      done?.();
    }
  }

  function sway(node, seed) {
    const duration = 4900 + seed % 1900;
    const angle = 1 + (seed % 8) / 10;
    const frames = [-angle, angle, -angle].map(a => ({
      transform: `rotate(${a}deg)`, easing: 'ease-in-out',
    }));
    const animation = reduced ? null : node.animate(frames,
      { duration, iterations: Infinity, delay: -(seed % duration) });
    if (!visible()) animation?.pause();
    sways.set(node, { seed, animation });
  }

  function visibility() {
    const showing = visible();
    svg.toggleAttribute('data-paused', !showing);
    if (!showing) settle();
    for (const { animation } of sways.values()) {
      if (showing) animation?.play();
      else animation?.pause();
    }
  }

  function preference() {
    reduced = Boolean(reducedMotion || media.matches);
    svg.toggleAttribute('data-reduced', reduced);
    for (const [node, entry] of sways) {
      entry.animation?.cancel();
      sway(node, entry.seed);
    }
    if (reduced) settle();
  }

  preference();
  visibility();
  media.addEventListener('change', preference);
  document.addEventListener('visibilitychange', visibility);
  const observer = typeof IntersectionObserver === 'undefined' ? null :
    new IntersectionObserver(entries => {
      onScreen = entries.at(-1).isIntersecting;
      visibility();
    });
  observer?.observe(svg);

  return {
    sway,
    forget(node) {
      const animation = sways.get(node)?.animation;
      animation?.cancel();
      sways.delete(node);
    },
    enter(node, petals, side) {
      if (reduced) return run(node, fadeIn, 120);
      const bloom = run(petals, [{ transform: 'scale(.86)' }, { transform: 'scale(1.07)', offset: 0.66 },
        { transform: 'scale(1)' }], 380, null, { delay: 235, fill: 'backwards', easing: 'ease-out' });
      const glide = run(node, progress.map(t => ({
        transform: `translate(${side * 36 * Math.sin(t * Math.PI)}px, ${(1 - t) * 480}px)`,
        opacity: Math.min(1, t * 1.9),
      })), 700);
      return { cancel() {
        bloom.cancel();
        glide.cancel();
      } };
    },
    exit(node, done) {
      return reduced ? run(node, fadeOut, 120, done) :
        run(node, [{ transform: 'translateY(0)', opacity: 1 },
          { transform: 'translateY(-44px)', opacity: 0 }], 250, done, { easing: 'ease-in' });
    },
    fade(node, leaving = false, unfold = false) {
      const frames = leaving ? fadeOut : fadeIn;
      if (!reduced && unfold) {
        node.style.transformOrigin = '260px 450px';
        return run(node, [{ opacity: 0, transform: 'scale(.85, .93)' },
          { opacity: 1, transform: 'scale(1)' }], 360, null, { easing: 'ease-out' });
      }
      return run(node, frames, reduced ? 120 : 220, leaving ? () => node.remove() : null);
    },
    /** Interpolate local transforms, keeping the heel fixed at the tie. */
    move(node, before, after, format) {
      if (reduced || before.every((v, i) => v === after[i])) return;
      const frames = progress.map(t => ({
        transform: format(...before.map((v, i) => v + (after[i] - v) * t)),
      }));
      run(node, frames, 480);
    },
    destroy() {
      observer?.disconnect();
      media.removeEventListener('change', preference);
      document.removeEventListener('visibilitychange', visibility);
      for (const a of transitions.keys()) a.cancel();
      transitions.clear();
      for (const { animation } of sways.values()) animation?.cancel();
      sways.clear();
    },
  };
}
