/**
 * A small spring, integrated in fixed sub-steps, for the pieces that follow the
 * pointer (the magnetic buttons). It needs no
 * animation library, so those pieces keep working if GSAP fails to load.
 */
export class Spring {
  constructor(value = 0, { stiffness = 170, damping = 26, mass = 1 } = {}) {
    this.value = value;
    this.target = value;
    this.velocity = 0;
    this.stiffness = stiffness;
    this.damping = damping;
    this.mass = mass;
  }

  set(target) {
    this.target = target;
  }

  jump(value) {
    this.value = this.target = value;
    this.velocity = 0;
  }

  // Advances by dt seconds; returns whether the spring is still moving.
  step(dt) {
    const steps = Math.max(1, Math.ceil(dt / (1 / 240)));
    const h = dt / steps;
    for (let i = 0; i < steps; i++) {
      const force =
        -this.stiffness * (this.value - this.target) -
        this.damping * this.velocity;
      this.velocity += (force / this.mass) * h;
      this.value += this.velocity * h;
    }
    if (
      Math.abs(this.velocity) < 0.0005 &&
      Math.abs(this.value - this.target) < 0.0005
    ) {
      this.value = this.target;
      this.velocity = 0;
      return false;
    }
    return true;
  }
}

/**
 * Runs render on every frame while any of the springs is moving, then rests.
 * Returns kick(), which wakes the loop after a target changes.
 */
export function springLoop(springs, render) {
  let frame = 0;
  let last = 0;
  const tick = (time) => {
    const dt = Math.min((time - last) / 1000 || 1 / 60, 1 / 30);
    last = time;
    let moving = false;
    for (const spring of springs) moving = spring.step(dt) || moving;
    render();
    frame = moving ? requestAnimationFrame(tick) : 0;
  };
  return () => {
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };
}
