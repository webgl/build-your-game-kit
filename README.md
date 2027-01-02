# The game playbook: one game, three worlds

![The same run in plain shapes, at dusk, under the sea and in space](preview.gif)

The same small browser game, in plain shapes first and then in three worlds. Everything we used to make it is here.

**On your phone?** Save this page for later. You need a computer with a keyboard to play the games or build your own.

## What's in the playbook

- **The repo we used:** [GameFactory-3A](https://github.com/OpenDCAI/GameFactory-3A) by OpenDCAI, a free, open-source guide for AI coding agents
- **Our prompts:** [the exact words we gave the agents](prompts)
- **Three games:** [at dusk](games/2-lamplighter), [under the sea](games/3-under-the-sea) and [in space](games/4-space)
- **The plain version:** [a red capsule and simple shapes](games/1-plain-shapes), with the same rules

## The one line to remember

> Plain shapes first, and no art until I can win.

Say that to your coding agent. While the game is only shapes, a jump that's too far is one number to change. Once it has art, you move the art too.

## Make your own

1. Download [GameFactory-3A](https://github.com/OpenDCAI/GameFactory-3A) and open your coding agent, such as Claude Code or Codex, inside that folder.
2. Paste [our first prompt](prompts/1-the-game.md), with your own game in place of ours. Say which camera you want, because changing it later changes the controls.
3. Add [the second prompt](prompts/2-follow-the-guide.md), so the agent builds the plain version first.
4. Play the plain version. Ask for changes until you can win it and it's fun.
5. Ask for the world you want. [Under the sea](prompts/3-under-the-sea.md) and [space](prompts/4-space.md) took us a few sentences each.

## Play ours

You need [Node.js](https://nodejs.org). Download this playbook (the green **Code** button, then **Download ZIP**), open a terminal in one of the game folders and run:

```bash
npm install --ignore-scripts
npm run dev
```

Open the address it prints. Add `?demo=1` to the address and the game plays itself.

## What happened when we tried it

- The first plain version fell 15 times in a minute, because the agent had slowed the running and the first jump no longer reached. It moved the island closer and finished the whole route about a minute later, before any art existed.
- We also built the game art first. That agent couldn't test a jump until minute 17. With plain shapes, it was minute 7.
- Both took about the same time to finish, and both came out looking good. This was one small test of each, so your results will differ.
- The rules live in `src/mechanics` and never touch the graphics. That's how one game can wear three worlds.

## Credit and licences

Our prompts and games are under the [MIT License](LICENSE): use them, change them and share them, and keep the licence note with them. That covers everything here except the files in each game's `src/vendor/a3game`.

GameFactory-3A is by [OpenDCAI](https://github.com/OpenDCAI), under the Apache License 2.0. Each game carries some of its code in `src/vendor/a3game`, with the licence and our one change beside it. [three.js](https://threejs.org) is under the MIT License.

AI coding agents built the games from these prompts for [webgpu.com](https://webgpu.com), where we cover the best work on the 3D web.
