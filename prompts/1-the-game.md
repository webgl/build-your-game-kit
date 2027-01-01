Build a small 3D game in three.js that runs in a desktop browser.

The game is called Lamplighter. It is dusk. You are a small lamplighter crossing a chain of floating islands where five
street lamps have gone out. Run, jump and glide between the islands, light each lamp, and stay clear of the drifting
shadows that send you back to the last lamp you lit. When all five are burning, reach the lighthouse on the last island
and light it to win. Third-person camera. A title screen, a count of lamps lit from 0/5 to 5/5, a win screen and restart.

Make it look and feel as good as you can: the character, the islands, the lamps, the light, the sky and the way it moves.

Rules
- Everything is made in code. No downloaded models, textures, images or audio, no paid services and no API keys.
- npm packages allowed: three@0.185.0 and vite, plus playwright-core for your own testing. Install with --ignore-scripts.
- `npm run dev` serves the game and `npm run build` makes a static build.
- Move the game on from requestAnimationFrame's time, never from the wall clock, and seed every random number, so the same
  visit plays the same way twice.
- Opening the page with `?demo=1` skips the title and plays the whole game by itself, from the first step to the win screen,
  by feeding the same inputs a player would use. It should take 45 to 75 seconds. `&hud=0` hides all text.
- Play it in a real browser, look at what you made, and fix what looks or feels wrong before you finish.
