import { LAMPS } from '../mechanics/layout.js';
import { REEF } from '../view/light.js';
// HUD, title, pause and win screens. Reads the mechanic's state and events; owns no rules.
const CSS = `
#hud{position:fixed;inset:0;pointer-events:none;color:#e9fffb;font-family:"Avenir Next","Avenir","Futura","Century Gothic",system-ui,sans-serif;text-shadow:0 1px 16px #01101fcc;-webkit-font-smoothing:antialiased}
:where(#hud) button{font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer;pointer-events:auto}
.count{position:absolute;top:24px;left:28px;display:flex;align-items:center;gap:11px;transition:opacity .6s}
.count svg{width:27px;height:31px;overflow:visible;transition:transform .7s cubic-bezier(.3,2,.5,1)}
.count .bud{fill:#0b2c4577;stroke:#bdf5ee;stroke-width:1.5;stroke-linejoin:round;opacity:.65;transition:opacity .4s}
.count .open{fill:var(--c);opacity:0;transform:scale(.3);transform-origin:13.5px 17px;transition:opacity .4s,transform .7s cubic-bezier(.3,1.8,.5,1);filter:drop-shadow(0 0 7px var(--c))}
.count .on .bud{opacity:0}.count .on .open{opacity:1;transform:none}.count .pop{transform:scale(1.4)}
.count b{font-weight:600;font-size:22px;letter-spacing:.01em;margin-left:6px;font-variant-numeric:tabular-nums}
.prompt{position:absolute;left:50%;bottom:15%;transform:translate(-50%,10px);opacity:0;transition:opacity .22s,transform .22s;font-size:20px;font-weight:600;display:flex;gap:12px;align-items:center;white-space:nowrap}
.prompt.show{opacity:1;transform:translate(-50%,0)}
.key{display:inline-grid;place-items:center;min-width:34px;height:34px;padding:0 11px;box-sizing:border-box;border-radius:17px;background:#e9fffb;color:#05304a;font-size:16px;font-weight:700;text-shadow:none}
.screen{position:absolute;inset:0;opacity:0;transition:opacity .7s;visibility:hidden}
.screen.show{opacity:1;visibility:visible}
.title h1{position:absolute;left:7vw;top:19vh;margin:0;font-weight:700;font-size:clamp(46px,8.6vw,140px);line-height:.94;letter-spacing:-.045em;max-width:6.4em}
.title .lead{position:absolute;left:7.4vw;top:calc(19vh + clamp(102px,18.4vw,300px));margin:0;font-size:clamp(17px,1.6vw,25px);line-height:1.45;max-width:24em;color:#a9efe8}
.title .go{position:absolute;left:7.4vw;bottom:15vh;font-size:clamp(20px,1.9vw,28px);font-weight:600;display:flex;gap:14px;align-items:center}
.title .keys{position:absolute;left:7.4vw;right:7vw;bottom:7.4vh;margin:0;font-size:15px;color:#9fd6dc}
.won h2,.paused h2{font-weight:700;letter-spacing:-.04em;margin:0;line-height:.96}
.title::before,.won::before{content:'';position:absolute;inset:0;z-index:-1;background:linear-gradient(74deg,#01122ac4 0,#01122a66 34%,#01122a00 62%)}
.won{display:flex;flex-direction:column;justify-content:flex-end;padding:0 7vw 12vh;box-sizing:border-box}
.won h2{font-size:clamp(42px,6.8vw,108px);max-width:6.4em}
.won p{font-size:clamp(17px,1.6vw,25px);margin:20px 0 26px;color:#a9efe8;max-width:19em;text-wrap:balance}
.won .go{font-size:clamp(20px,1.9vw,28px);font-weight:600;display:flex;gap:14px;align-items:center;align-self:flex-start}
.paused{background:#01122ab8;display:grid;place-content:center;justify-items:center;gap:22px;font-size:20px}
.paused h2{font-size:62px}
#hud button:focus-visible{outline:2px solid #3dffd8;outline-offset:8px;border-radius:18px}
@media (min-height:1500px) and (orientation:portrait){.count,.prompt{zoom:1.75}.title .lead,.won p{font-size:34px}.title .go,.won .go{font-size:36px}.title .keys{font-size:26px;line-height:1.5;right:26vw}.title h1{font-size:128px}.title .lead{top:calc(19vh + 280px)}.won h2{font-size:104px}.key{min-width:52px;height:52px;border-radius:26px;font-size:24px}.prompt .key{min-width:34px;height:34px;font-size:16px}}
@media (prefers-reduced-motion:reduce){#hud *{transition:none!important}}`;
// One small flower per lantern: a shut bud, then open in that lantern's own colour.
const LAMP = (c) => `<svg viewBox="0 0 27 31" style="--c:${c}"><path class="bud" d="M13.5 4c4.600 4.600 6 8.200 6 11.600 0 4-2.600 6.400-6 6.400s-6-2.400-6-6.400c0-3.400 1.400-7 6-11.600zM13.500 22v7"/><g class="open"><path d="M13.500 6c2.400 3.400 2.400 7 0 11-2.400-4-2.400-7.600 0-11zM2.500 10c4.400.4 7.400 2.600 9.400 7-4.600-.4-8-2.800-9.400-7zM24.500 10c-4.400.4-7.400 2.600-9.400 7 4.600-.4 8-2.800 9.400-7zM4 21.500c3-2.400 6-3 9-1.600-2.600 2.600-5.600 3.200-9 1.600zM23 21.500c-3-2.400-6-3-9-1.600 2.600 2.600 5.600 3.200 9 1.600z"/><circle cx="13.500" cy="18" r="3" fill="#fff"/></g></svg>`;

export function createHud(root, game, { visible = true, demo = false } = {}) {
  const act = (name) => () => { document.activeElement?.blur?.(); game.command(name); };
  if (!visible) { root.style.display = 'none'; return { update() {} }; }
  document.head.append(Object.assign(document.createElement('style'), { textContent: CSS }));
  root.innerHTML = `
    <div class="count" role="status" aria-label="Lanterns lit">${LAMPS.map((l) => LAMP(REEF[l.isle].lamp)).join('')}<b>0/5</b></div>
    <div class="prompt"><span class="key">E</span><span class="what"></span></div>
    <section class="screen title"><h1>Lamplighter of the Deep</h1>
      <p class="lead">Five sea lanterns are asleep. Wake them all, then light the beacon on the sunken ship.</p>
      <button class="go"><span class="key">Enter</span>Begin</button>
      <p class="keys">WASD to run. Space to jump, hold it and a jellyfish carries you. E to wake a lantern. Drag to look around.</p></section>
    <section class="screen won"><h2>The whole sea is awake</h2><p></p><button class="go"><span class="key">R</span>Play again</button></section>
    <section class="screen paused"><h2>Paused</h2><button class="resume"><span class="key">Esc</span>&ensp;Resume</button><button class="again"><span class="key">R</span>&ensp;Start over</button></section>`;
  const $ = (s) => root.querySelector(s), lamps = [...root.querySelectorAll('.count svg')];
  $('.title .go').onclick = act('start'); $('.won .go').onclick = act('restart'); $('.resume').onclick = act('pause'); $('.again').onclick = act('restart');
  let shown = '', denied = 0;
  game.on('denied', () => { denied = 2.2; });
  game.on('lamp_lit', ({ index }) => { lamps[index].classList.add('pop'); lamps[index].addEventListener('transitionend', () => lamps[index].classList.remove('pop'), { once: true }); });
  game.on('won', ({ seconds, falls }) => { $('.won p').textContent = `Five lanterns and a beacon in ${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}${falls ? `, sent back ${falls} ${falls === 1 ? 'time' : 'times'}` : ', without a stumble'}.`; });
  const set = (sel, on) => $(sel).classList.toggle('show', on);
  return {
    update(dt) {
      denied = Math.max(0, denied - dt);
      const p = game.prompt, left = 5 - game.lit;
      const text = !p ? '' : p.kind === 'lamp' ? 'Wake the lantern' : p.kind === 'beacon' ? 'Light the beacon'
        : p.index === 5 ? `${left} ${left === 1 ? 'lantern is' : 'lanterns are'} still asleep` : 'The lantern before this one is still asleep';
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
