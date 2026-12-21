# Nulo Type

A minimal typing speed test with live WPM, accuracy and a per-second chart.

Inspired by [Monkeytype](https://monkeytype.com). Written from scratch as part of the Nulo family of small tools.

**Live demo:** [nulo-type.vercel.app](https://nulo-type.vercel.app)

## Screenshot

Not added yet. It will go here after the first deploy.

## Features

- Timed tests (15, 30, 60 seconds) and word-count tests (25, 50 words)
- Live WPM and accuracy while you type, with a smooth caret
- Wrong letters, extra letters and missed words are marked as you go
- Results screen with WPM, raw WPM, accuracy and a speed-over-time chart with error markers
- Personal best per mode, saved in your browser
- Tab or Esc to restart instantly

## Run it locally

You need Node.js 20 or newer.

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

To check a production build:

```bash
npm run build
npm start
```

## Deploy

It is a static Next.js app with no environment variables, so it deploys on a free Vercel account as it is: import the repository at vercel.com/new and keep the defaults.

## Built with

Next.js, TypeScript and Tailwind CSS. No other dependencies; the chart is plain SVG.

## Limits

- English word list only, no punctuation or numbers mode yet.
- Made for a physical keyboard. It works on phones but is not tuned for them.
- Personal bests live in local storage, so they stay on one browser.

## Status

Working and usable. Small improvements are planned; issues and ideas are welcome.

## License

MIT. See [LICENSE](LICENSE).
