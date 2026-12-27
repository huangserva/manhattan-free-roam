// The ride has many short stalls as a street first comes into view. Let
// several healthy windows pay back a drop in clarity. A failed attempt is
// local to the level that failed, never a lock on every coarser setting.
export class RideResolution {
  constructor() { this.reset(); }
  reset() {
    this.slow = this.credit = this.elapsed = 0;
    this.retry = [];
    this.delay = [];
    this.trial = -1;
  }
  // sorted holds 30 visible frame intervals in ms. Lower step = finer.
  sample(step, sorted, last) {
    const median = sorted[15];
    const seconds = Math.min(median, 33.4) * .03;
    this.elapsed += seconds;
    if (median > 21.5) {
      this.credit = 0;
      const severe = median > 38;
      // Ignore one mixed window at a crossing, but respond immediately
      // when nearly every frame misses its budget, or the GPU is swamped.
      if (++this.slow < 2 && !severe && sorted[5] <= 21.5) return step;
      this.slow = 0;
      if (this.trial === step) {
        this.delay[step] = Math.min(48, (this.delay[step] || 3) * 2);
        this.retry[step] = this.elapsed + this.delay[step];
      }
      this.trial = -1;
      return Math.min(last, step + (severe ? 2 : 1));
    }
    this.slow = 0;
    if (sorted[17] > 21.5 || sorted[23] > 34) {
      this.credit = Math.max(0, this.credit - seconds);
      return step;
    }
    this.credit += seconds;
    // Restore the actual pixel grid first. Extra MSAA at full resolution
    // can wait until a longer stretch with spare time.
    const threshold = step >= 4 ? 1.45 : step > 1 ? 1.95 : 4;
    // A quick, successful promotion must also retire an old failure here.
    if (this.credit >= Math.min(2, threshold)) {
      this.trial = -1;
      this.delay[step] = this.retry[step] = 0;
    }
    if (!step || this.elapsed < (this.retry[step - 1] || 0)) return step;
    if (this.credit < threshold) return step;
    this.trial = step - 1;
    this.credit = 0;
    return this.trial;
  }
}
