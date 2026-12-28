var R = globalThis.R = globalThis.R || {};
// The clock. Never touches the page or the running game: frame(ms) says how many months passed (0 or 1), the caller ticks.
// speed: 0 pause, 1 slow, 2 normal, 3 fast (the names work too).
// hold(why)/release(why): stops time without forgetting the speed. Each reason counts once, so a sheet, an event card and a
// hidden tab can overlap: time runs again when the last one lets go. set() while held only changes the speed to go on with.
R.clock = {
  MONTH: [0, 24000, 12000, 4000], NAMES: ['pause', 'slow', 'normal', 'fast'],
  speed: 0, part: 0, holds: new Set(), // part = how much of the running month has passed; a speed change keeps it
  set(speed) {
    const i = typeof speed === 'string' ? this.NAMES.indexOf(speed) : speed;
    if (this.MONTH[i] !== undefined) this.speed = i;
    return this.speed;
  },
  hold(why = 'hold') { this.holds.add(why); },
  release(why = 'hold') { this.holds.delete(why); },
  held() { return this.holds.size > 0; },
  running() { return this.speed > 0 && !this.held(); },
  reset() { this.speed = 0; this.part = 0; this.holds.clear(); }, // a new game opens paused
  frame(ms) {
    if (!this.running() || !(ms > 0)) return 0;
    this.part += ms / this.MONTH[this.speed];
    if (this.part < 1 - 1e-9) return 0;
    this.part = Math.max(0, this.part - 1); // one step a frame at most, the rest carries over
    return 1;
  },
};
