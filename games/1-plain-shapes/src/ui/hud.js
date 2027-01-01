// HUD, title, pause and win screens. Reads the mechanic's state and events; owns no rules.
const CSS = `
#hud{position:fixed;inset:0;pointer-events:none;color:#fff1d8;font-family:"Iowan Old Style","Palatino Linotype",Palatino,Georgia,serif;text-shadow:0 1px 14px #120c24cc;-webkit-font-smoothing:antialiased}
#hud button{font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer;pointer-events:auto}
.count{position:absolute;top:26px;left:30px;display:flex;align-items:center;gap:14px;transition:opacity .6s}
.count svg{width:19px;height:31px;overflow:visible;transition:transform .5s cubic-bezier(.3,2.2,.5,1)}
.count .frame{fill:none;stroke:#fff1d8;stroke-width:1.5;stroke-linejoin:round;opacity:.62;transition:opacity .4s}
.count .flame{fill:#ffc25e;opacity:0;transition:opacity .5s;filter:drop-shadow(0 0 7px #ff9d2e)}
.count .on .frame{opacity:1}.count .on .flame{opacity:1}.count .pop{transform:scale(1.45)}
.count b{font-weight:500;font-size:25px;letter-spacing:.02em;margin-left:5px;font-variant-numeric:lining-nums tabular-nums}
.prompt{position:absolute;left:50%;bottom:15%;transform:translate(-50%,10px);opacity:0;transition:opacity .22s,transform .22s;font-size:21px;display:flex;gap:12px;align-items:center;white-space:nowrap}
.prompt.show{opacity:1;transform:translate(-50%,0)}
.key{display:inline-grid;place-items:center;min-width:32px;height:32px;padding:0 9px;box-sizing:border-box;border-radius:8px;background:#fff1d8;color:#2a1d3d;font-size:17px;text-shadow:none;box-shadow:0 3px 0 #b99f86}
.screen{position:absolute;inset:0;opacity:0;transition:opacity .7s;visibility:hidden}
.screen.show{opacity:1;visibility:visible}
.title h1{position:absolute;left:7vw;top:21vh;margin:0;font-weight:500;font-size:clamp(56px,10.4vw,168px);line-height:.92;letter-spacing:-.035em}
.title .lead{position:absolute;left:7.6vw;top:calc(21vh + clamp(66px,11.6vw,186px));margin:0;font-size:clamp(18px,1.75vw,27px);line-height:1.42;max-width:23em;color:#ffe2bd}
.title .go{position:absolute;left:7.6vw;bottom:15vh;font-size:clamp(21px,2vw,30px);display:flex;gap:14px;align-items:center}
.title .keys{position:absolute;left:7.6vw;bottom:7.4vh;margin:0;font-size:16px;color:#e9d3cf}
.won h2,.paused h2{font-weight:500;letter-spacing:-.03em;margin:0;line-height:.95}
.title::before,.won::before{content:'';position:absolute;inset:0;z-index:-1;background:linear-gradient(74deg,#1b1436b8 0,#1b143660 34%,#1b143600 62%)}
.won{display:flex;flex-direction:column;justify-content:flex-end;padding:0 7vw 12vh;box-sizing:border-box}
.won h2{font-size:clamp(46px,7.6vw,122px);max-width:5.9em}.won p{max-width:17em;text-wrap:balance}
.won p{font-size:clamp(18px,1.75vw,27px);margin:20px 0 26px;color:#ffe2bd}
.won .go{font-size:clamp(21px,2vw,30px);display:flex;gap:14px;align-items:center;align-self:flex-start}
.paused{background:#17102bb0;display:grid;place-content:center;justify-items:center;gap:22px;font-size:21px}
.paused h2{font-size:66px}
#hud button:focus-visible{outline:2px solid #ffc25e;outline-offset:8px;border-radius:8px}
@media (prefers-reduced-motion:reduce){#hud *{transition:none!important}}`;
const LAMP = '<svg viewBox="0 0 19 31"><path class="flame" d="M9.5 11.5c2.6 3 3.6 4.7 3.6 6.6a3.6 3.6 0 0 1-7.2 0c0-1.900 1-3.600 3.600-6.600z"/><path class="frame" d="M3.500 8.500h12l-1.800 15h-8.400zM2 8.500 9.500 3 17 8.500M9.500 3V.8M4.500 27.500h10M6.300 23.500v4M12.700 23.500v4"/></svg>';

export function createHud(root, game, { visible = true, demo = false } = {}) {
  const act = (name) => () => { document.activeElement?.blur?.(); game.command(name); };
  if (!visible) { root.style.display = 'none'; return { update() {} }; }
  document.head.append(Object.assign(document.createElement('style'), { textContent: CSS }));
  root.innerHTML = `
    <div class="count" role="status" aria-label="Lamps lit">${LAMP.repeat(5)}<b>0/5</b></div>
    <div class="prompt"><span class="key">E</span><span class="what"></span></div>
    <section class="screen title"><h1>Lamplighter</h1>
      <p class="lead">Five street lamps have gone out. Light them all, then wake the lighthouse.</p>
      <button class="go"><span class="key">Enter</span>Begin</button>
      <p class="keys">WASD to run. Space to jump, hold it to glide. E to light. Drag to look around.</p></section>
    <section class="screen won"><h2>The way home is lit</h2><p></p><button class="go"><span class="key">R</span>Play again</button></section>
    <section class="screen paused"><h2>Paused</h2><button class="resume"><span class="key">Esc</span>&ensp;Resume</button><button class="again"><span class="key">R</span>&ensp;Start over</button></section>`;
  const $ = (s) => root.querySelector(s), lamps = [...root.querySelectorAll('.count svg')];
  $('.title .go').onclick = act('start'); $('.won .go').onclick = act('restart'); $('.resume').onclick = act('pause'); $('.again').onclick = act('restart');
  let shown = '', denied = 0;
  game.on('denied', () => { denied = 2.2; });
  game.on('lamp_lit', ({ index }) => { lamps[index].classList.add('pop'); lamps[index].addEventListener('transitionend', () => lamps[index].classList.remove('pop'), { once: true }); });
  game.on('won', ({ seconds, falls }) => { $('.won p').textContent = `Five lamps and a lighthouse in ${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}${falls ? `, sent back ${falls} ${falls === 1 ? 'time' : 'times'}` : ', without a stumble'}.`; });
  const set = (sel, on) => $(sel).classList.toggle('show', on);
  return {
    update(dt) {
      denied = Math.max(0, denied - dt);
      const p = game.prompt, left = 5 - game.lit;
      const text = !p ? '' : p.kind === 'lamp' ? 'Light the lamp' : p.kind === 'beacon' ? 'Wake the lighthouse'
        : p.index === 5 ? `${left} ${left === 1 ? 'lamp is' : 'lamps are'} still dark` : 'The lamp before this one is still dark';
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
