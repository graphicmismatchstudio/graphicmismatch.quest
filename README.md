# graphicmismatch.quest

The GraphicMismatch studio website. Plain static HTML and CSS, plus one small script
for the home page game. No build step: GitHub Pages serves this folder as it is.

```
index.html              home page (studio + a card per game)
style.css               the only stylesheet
assets/                 fonts, studio logo, header and background art
  mismatch.js           MISMATCH, the little game on the right edge of the home page
  mismatch/             its sprites (swap these to restyle the game)
games/<slug>/           one folder per game
  index.html            game page
  privacy.html          privacy policy
  delete-account.html   account deletion page (only if the game has accounts)
  img/                  icon, feature art, screenshots
privacy/index.html      list of every policy
templates/game/         copy this to add a game
```

## Adding a game

1. Copy `templates/game/` to `games/<slug>/` (lowercase, dashes).
2. Replace every `{{PLACEHOLDER}}` in the three files; search for `{{` to catch
   leftovers. Delete the `noindex` line in `index.html` and `privacy.html`.
   No accounts? Delete `delete-account.html` and the links to it.
3. Add images to `img/`: `icon.png`, `feature.png` (1024x500), screenshots
   (540px wide `.webp`).
4. Pick the game's three colours (base 70%, support 20%, accent 10%) in the
   `<body style="...">` line of each page; the template comment explains each one.
5. Add a card to `index.html` (copy one) and a line
   to `privacy/index.html`.

Store listings link to `games/<slug>/privacy.html` and
`games/<slug>/delete-account.html`, so don't rename those once published.

## Changing the game's sprites

The home page game draws its pictures from `assets/mismatch/`. Replace any of
these PNGs with your own, using the same file name:

| File | What it is | Shape |
|---|---|---|
| `block-a.png` | first kind of falling block | square (8x8) |
| `block-b.png` | second kind of falling block | square (8x8) |
| `catcher-a.png` | your catcher while you're matching `a` | 10 wide x 6 tall |
| `catcher-b.png` | your catcher while you're matching `b` | 10 wide x 6 tall |
| `life.png` | one life in the score panel | square (8x8) |

- Any size works as long as the shape matches: 8x8, 16x16 or 32x32 for a block.
  Bigger sprites keep their extra detail. Transparency works.
- Blocks land on the catcher's base, which starts 4 of its 6 rows down: leave
  the top 4 rows open in the middle so blocks look like they drop in.
- The sparks and your lane's glow take their colour from the middle pixel of
  `block-a.png` / `block-b.png`, so recolouring a block recolours those too.
- Making the two blocks differ in shape as well as colour (like the ring and
  cross in the defaults) helps colour-blind players.
- If a file is missing, the game draws a plain coloured block instead.
- Open the site through a web server (or GitHub Pages) to see your changes;
  opening `index.html` straight from disk can stop the sparks picking up the
  new colours.
