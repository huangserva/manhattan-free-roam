// Each visit starts a fresh attempt. All three counter instruments use the
// simulation clock, including the mill that advances the printing carriage.
export function counterGame(shop) {
  let active = false;
  let age = 0;
  let wind = 0;
  let carriage = 0;
  let attempts = 0;
  let book = 1;
  let bounce = 0;
  let won = false;

  // After two misses the platen waits on the registration mark. Players
  // can finish without a timing challenge, but must still operate the press.
  const tolerance = () => attempts ? .185 : .125;
  const ready = () => shop === 1 ? book === 2 :
    shop === 4 ? wind === 1 : Math.abs(carriage - .5) <= tolerance();
  function award() {
    active = false;
    won = true;
    age = bounce = 0;
    return 'stamp';
  }
  function miss() {
    bounce = .65;
    attempts++;
    return 'retry';
  }
  return {
    get shop() { return shop; },
    get selected() { return book; },
    get winding() { return active; },
    get wind() { return wind; },
    get position() { return carriage; },
    get tolerance() { return tolerance(); },
    get ready() { return ready(); },
    get retry() { return bounce > 0; },
    get age() { return age; },
    get won() { return won; },
    get assisted() { return attempts >= 2; },
    tick(dt) {
      age += dt;
      if (won) return;
      bounce = Math.max(0, bounce - dt);
      if (shop === 4 && active) {
        const prev = Math.floor(wind * 6);
        wind = Math.min(1, wind + dt / 1.1);
        if (Math.floor(wind * 6) > prev) return wind === 1 ? 'full' : 'step';
      }
      if (shop === 10) {
        const t = age / (attempts ? 2.5 : 2);
        carriage = attempts >= 2 ? Math.min(.5, t) : 1 - Math.abs(1 - t % 2);
      }
    },
    press(code) {
      if (won) return;
      if (shop === 1 && (code === 'ArrowLeft' || code === 'ArrowRight')) {
        book = (book + (code === 'ArrowLeft' ? 2 : 1)) % 3;
        bounce = 0;
        return 'step';
      }
      if (code !== 'KeyQ') return;
      if (shop === 4) {
        if (active) return;
        active = true;
        wind = bounce = 0;
        return 'step';
      }
      if (ready()) return award();
      if (shop === 10) carriage = age = 0;
      return miss();
    },
    release(code) {
      if (won || !active || code !== 'KeyQ') return;
      active = false;
      if (ready()) return award();
      wind = 0;
      return miss();
    }
  };
}
