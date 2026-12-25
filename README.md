# Bricking It

A family brick-building game. It shows a random 3D model, with no instructions, and you copy it with real Lego or Duplo before time runs out.

Play it at https://moca2cv.github.io/bricking-it/

## The bricks

Each player needs these in each of red, blue, yellow and green:

- **Lego:** one 2×4, two 2×2, one 1×4 and one 1×2 (20 bricks in all)
- **Duplo:** one 2×4 and two 2×2 (12 bricks in all)

Missing some? Tap "Missing any bricks?" before a round to leave them out.

## Changing the game

There is no build step. Edit the files and push to `main`.

| To change | Edit |
| --- | --- |
| The brick kits (`KITS`) | `models.js` |
| Levels, brick counts and timers (`LEVELS`) | `models.js` |
| The models on the opening and setup screens (`SHOWPIECES`) | `models.js` |
| The silly challenges (`DARES`) | `index.html` |
| The click sound | `click.wav` |

If you add a file, also add it to the list in `sw.js` so the game still works offline.

To run it on a computer, serve the folder with `python3 -m http.server` and open http://localhost:8000.

## Credits

- Click sound: trimmed from [lego bricks](https://opengameart.org/content/lego-bricks) on OpenGameArt (CC0)
- 3D: [three.js](https://threejs.org) r128 (MIT)
- Title font: Lilita One (SIL Open Font License)

Not affiliated with the LEGO Group. LEGO and DUPLO are trademarks of the LEGO Group.
