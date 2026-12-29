# test-sites

Made-up websites for trying a browser. Nothing here is real: nothing is sold, nobody is paid, and no real name or password belongs here.

- `dabbadash/`, `postbox/`: the pages, written by `pages.mjs`. GitHub Pages shows them.
- `src/`: the shops themselves, `node build.mjs` puts them into `out/shops.js`. The same script runs on a small server (`serve.mjs`) and on the internet.
- `server/`: the server on the internet. `town.sql` is what it remembers, `town.js` answers, `index.ts` is the function that is deployed.

Try it on one computer: `node build.mjs && node pages.mjs /test-sites /town && node preview.mjs`, then open http://127.0.0.1:8098/test-sites/
Before a push: `node build.mjs && node pages.mjs`. Checks: `node test/run.mjs` and `node test/town.mjs`.
