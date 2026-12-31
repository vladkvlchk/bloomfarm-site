# Bloomfarm site

The landing page for Bloomfarm, a Mac app that runs grid bots. It is one static page: Next.js, plain CSS, no analytics
and no requests to other servers.

```sh
pnpm install
pnpm dev         # http://localhost:4321
pnpm test
pnpm typecheck
pnpm build && pnpm start
```

The build warns that Turbopack does not support AVIF. That is fine: it copies the pictures as they are.

## Publish

The page is at https://bloomfarm-site.vercel.app. Vercel builds it again after every push to `main`.

The download button, the GitHub links and the agent prompt all use `repoUrl` in `src/site.ts`. They work for visitors
only when that repository is public and has a release with the zipped `Bloomfarm.app`. If the code stays private, put
the builds in a public repository and change `repoUrl`.

Link previews use the production domain of the Vercel project. On another host, set `SITE_URL` to the address of the
page.

## What is where

Every section is one file in `src/sections`, in the order of `src/app/page.tsx`.

| To change                                                  | Open                           |
| ---------------------------------------------------------- | ------------------------------ |
| The links to the app                                       | `src/site.ts`                  |
| The prompt for AI agents                                   | `src/prompt.ts`                |
| The four answers to "What do you think the price will do?" | `src/sections/four-markets.ts` |
| The rules for agents and their limits                      | `src/sections/policy.ts`       |
| Questions and answers                                      | `src/sections/Questions.tsx`   |
| Colors, sizes, buttons                                     | `src/app/globals.css`          |

All facts come from the `README.md` of the app. Change them here when they change there. The colors come from the app's
`assets/ui/app.css`, and the flower is its `logo.svg`.

## The app window

The window in the hero is not a screenshot. It is HTML in the app's colors with invented data (`src/app-window`), so no
real account is on the page. To show a real screenshot, put it into `src/app-window` and use it in `Hero.tsx` in place of
`<AppWindow />`.

The numbers come from one simulated day (`src/app-window/demo.ts`): a random price with a fixed seed and the small grid
in `src/grid`. The chart of the day, the backtest table and the paper card use the same day, so they always agree. This
grid has no fees and one size for all levels. It explains the idea. It is not the Bloomfarm engine.

## The motion

A part of the page moves when it has one of these attributes. There is one function for each in `src/motion/scenes.ts`,
and the times are in `src/motion/tokens.ts`. The motion uses GSAP and Lenis.

| Attribute                 | What moves                                                               | When            |
| ------------------------- | ------------------------------------------------------------------------ | --------------- |
| every `h2`                | The headline comes up line by line from under an edge                    | once            |
| `data-rise="2"`           | A paragraph or a row comes up. The number is its place in the queue      | once            |
| `data-stand`              | A card lies on the ground and stands up                                  | with the scroll |
| `data-book`               | Two cards open like a book                                               | with the scroll |
| `data-pile`, `data-plate` | The three steps of a cycle lie in one pile and are dealt to their places | once            |
| `data-page`               | A card turns to the reader like a page                                   | once            |
| `data-open`               | A block as wide as the screen opens to its sides                         | with the scroll |
| `data-drift="8"`          | A picture goes slower than the page. Below zero it goes faster           | with the scroll |
| `data-draw`               | A chart is drawn. The styles of its section say how                      | once            |
| `data-hill`               | The price goes over the hill in one stroke                               | once            |
| `data-grow`               | The name grows out of the field                                          | with the scroll |

Two rules keep the motion out of the reader's way:

- Big parts go with the scroll, so they are never late.
- Lines, numbers and text play once and end in about a second.

The page arrives complete. The library loads after the first screen, and it moves only what is still below the screen.
So the page is complete without JavaScript, in print and for readers who asked for less motion. They do not load the
library at all.

The numbers of the day stand on wheels, like in a mileage counter (`src/ui/Counter.tsx`).

The last price in the app window stays alive (`src/app-window/live.tsx`). It stays inside the newest candle and between
two levels. No order fills, so every other number in the window stays true (`src/app-window/moves.test.ts`).

## The pictures

`art/farm.py` is a Blender scene, and `art/render.sh` renders it into `src/pictures`. Phones get the smaller copies of
`far` and `near`.

| Picture | What it shows                         |
| ------- | ------------------------------------- |
| `far`   | The rows of flowers up to the horizon |
| `near`  | The flowers in front of the window    |
| `hill`  | The hill of the four markets          |

The top line of the hill is a price. Its points are in `art/ridge.json`, and the page draws its blue line from the same
file. After you change the points, run `art/render.sh hill`.

`src/app/opengraph-image.jpg` is a screenshot of the first screen at 1200 by 630. Make a new one when the headline
changes.
