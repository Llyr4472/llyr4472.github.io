# prashantgiri360.com.np

My site: a painted Kathmandu valley you fly through by scrolling, with my work at each stop. Built with [three.js](https://threejs.org/) and Vite. Every page is also plain HTML, so it can be read without the 3D.

Live at [www.prashantgiri360.com.np](https://www.prashantgiri360.com.np/).

## Run it

```
npm install
npm run dev
```

`npm run build` writes the finished site to `dist`. After a build, `npm test` runs the quick checks and `npm run test:browser` runs the ones that need Microsoft Edge.

## Change the words

Most of the text is in `content/*.txt`: one block per item, `key: value` on each line. The rest is in `tools/pages.mjs`.

| Folder | What is in it |
| --- | --- |
| `content` | credentials, projects, timeline, writing highlights, places |
| `src/world` | the valley: land, city, temples, light, flight path |
| `src/app.js`, `src/style.css` | the captions, menu and paper sheets |
| `tools` | builds the pages, paints the still pictures |

## Publish

Push to `source`. A workflow builds the site and puts it on `main`, which GitHub Pages serves.

The fonts, Eczar and Mukta, are under the SIL Open Font License; the licence texts are in `public/fonts`.
