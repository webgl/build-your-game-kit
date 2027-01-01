// HUD, title, pause and win screens. Reads the mechanic's state and events; owns no rules.
const CSS = `
#hud{position:fixed;inset:0;pointer-events:none;color:#fff;font-family:Futura,"Avenir Next","Century Gothic","Trebuchet MS",sans-serif;text-shadow:0 1px 12px #000c;-webkit-font-smoothing:antialiased}
#hud button{font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer;pointer-events:auto}
.count{position:absolute;top:26px;left:30px;display:flex;align-items:center;gap:11px;transition:opacity .6s}
.count svg{width:28px;height:28px;overflow:visible;transition:transform .5s cubic-bezier(.3,2.2,.5,1)}
.count .petal{fill:none;stroke:#fff;stroke-width:1.4;stroke-linejoin:round;opacity:.55;transform-origin:14px 14px;transform:scale(.72);transition:transform .6s cubic-bezier(.3,1.9,.5,1),fill .4s,stroke .4s,opacity .4s}
.count .sun{fill:#fff;opacity:.3;transition:fill .4s,opacity .4s}
.count .on .petal{fill:#ffc91a;stroke:#ffc91a;opacity:1;transform:none}.count .on .sun{fill:#fff3c9;opacity:1}.count .pop{transform:scale(1.4)}
.count b{font-weight:500;font-size:23px;letter-spacing:.04em;margin-left:7px;font-variant-numeric:lining-nums tabular-nums}
.prompt{position:absolute;left:50%;bottom:15%;transform:translate(-50%,10px);opacity:0;transition:opacity .22s,transform .22s;font-size:21px;display:flex;gap:12px;align-items:center;white-space:nowrap}
.prompt.show{opacity:1;transform:translate(-50%,0)}
.key{display:inline-grid;place-items:center;min-width:32px;height:32px;padding:0 9px;box-sizing:border-box;border-radius:4px;background:#ffc91a;color:#0d0d10;font-size:17px;text-shadow:none}
.screen{position:absolute;inset:0;opacity:0;transition:opacity .7s;visibility:hidden}
.screen.show{opacity:1;visibility:visible}
.title h1{position:absolute;left:7vw;top:20vh;margin:0;font-weight:500;font-size:clamp(50px,10.6vw,172px);line-height:.94;letter-spacing:-.045em}
.title .lead{position:absolute;left:7.6vw;top:calc(20vh + clamp(66px,11.8vw,190px));margin:0;font-size:clamp(18px,1.7vw,26px);line-height:1.42;max-width:22em;color:#f3ead7}
.title .go{position:absolute;left:7.6vw;bottom:15vh;font-size:clamp(21px,2vw,30px);display:flex;gap:14px;align-items:center}
.title .keys{position:absolute;left:7.6vw;bottom:7.4vh;margin:0;font-size:16px;color:#d5d0c6}
.won h2,.paused h2{font-weight:500;letter-spacing:-.04em;margin:0;line-height:.97}
.title::before,.won::before{content:'';position:absolute;inset:0;z-index:-1;background:linear-gradient(74deg,#000000b0 0,#00000058 34%,#0000 62%)}
.won{display:flex;flex-direction:column;justify-content:flex-end;padding:0 7vw 12vh;box-sizing:border-box}
.won h2{font-size:clamp(46px,7.8vw,126px);max-width:6.2em}.won p{max-width:19em;text-wrap:balance}
.won p{font-size:clamp(18px,1.7vw,26px);margin:20px 0 26px;color:#f3ead7}
.won .go{font-size:clamp(21px,2vw,30px);display:flex;gap:14px;align-items:center;align-self:flex-start}
.paused{background:#050506c4;display:grid;place-content:center;justify-items:center;gap:22px;font-size:21px}
.paused h2{font-size:66px}
#hud button:focus-visible{outline:2px solid #ffc91a;outline-offset:8px;border-radius:4px}
@media (prefers-reduced-motion:reduce){#hud *{transition:none!important}}`;
const PETALS = Array.from({ length: 6 }, (_, i) => `<path class="petal" d="M14 9.200 11.300 4.600 14 .8 16.700 4.600z" style="rotate:${i * 60}deg"/>`).join('');
const BEACON = `<svg viewBox="0 0 28 28">${PETALS}<circle class="sun" cx="14" cy="14" r="3.600"/></svg>`;

export function createHud(root, game, { visible = true, demo = false } = {}) {
  const act = (name) => () => { document.activeElement?.blur?.(); game.command(name); };
  if (!visible) { root.style.display = 'none'; return { update() {} }; }
  document.head.append(Object.assign(document.createElement('style'), { textContent: CSS }));
  root.innerHTML = `
    <div class="count" role="status" aria-label="Beacons lit">${BEACON.repeat(5)}<b>0/5</b></div>
    <div class="prompt"><span class="key">E</span><span class="what"></span></div>
    <section class="screen title"><h1>Starlighter</h1>
      <p class="lead">Five solar beacons have gone dark. Light them all, then launch the rocket.</p>
      <button class="go"><span class="key">Enter</span>Begin</button>
      <p class="keys">WASD to run. Space to jump, hold it to fire the jetpack. E to light. Drag to look around.</p></section>
    <section class="screen won"><h2>We have liftoff</h2><p></p><button class="go"><span class="key">R</span>Play again</button></section>
    <section class="screen paused"><h2>Paused</h2><button class="resume"><span class="key">Esc</span>&ensp;Resume</button><button class="again"><span class="key">R</span>&ensp;Start over</button></section>`;
  const $ = (s) => root.querySelector(s), lamps = [...root.querySelectorAll('.count svg')];
  $('.title .go').onclick = act('start'); $('.won .go').onclick = act('restart'); $('.resume').onclick = act('pause'); $('.again').onclick = act('restart');
  let shown = '', denied = 0;
  game.on('denied', () => { denied = 2.2; });
  game.on('lamp_lit', ({ index }) => { lamps[index].classList.add('pop'); lamps[index].addEventListener('transitionend', () => lamps[index].classList.remove('pop'), { once: true }); });
  game.on('won', ({ seconds, falls }) => { $('.won p').textContent = `Five beacons and one rocket in ${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}${falls ? `, sent back ${falls} ${falls === 1 ? 'time' : 'times'}` : ', without a stumble'}.`; });
  const set = (sel, on) => $(sel).classList.toggle('show', on);
  return {
    update(dt) {
      denied = Math.max(0, denied - dt);
      const p = game.prompt, left = 5 - game.lit;
      const text = !p ? '' : p.kind === 'lamp' ? 'Light the beacon' : p.kind === 'beacon' ? 'Launch the rocket'
        : p.index === 5 ? `${left} ${left === 1 ? 'beacon is' : 'beacons are'} still dark` : 'The beacon before this one is still dark';
      if (text) $('.what').textContent = text;
      $('.prompt .key').style.display = p && p.kind === 'dark' ? 'none' : '';
      $('.prompt').style.scale = denied > 2 ? '1.08' : '1';
      const key = [game.phase, game.paused, game.lit, !!text].join();
      if (key === shown) return;
      shown = key;
      set('.prompt', !!text); set('.title', game.phase === 'title'); set('.won', game.phase === 'won'); set('.paused', game.paused);
      $('.count').style.opacity = game.phase === 'title' ? 0 : 1;
      $('.count b').textContent = `${game.lit}/5`;
      lamps.forEach((l, i) => l.classList.toggle('on', i < game.lit));
    },
  };
}
