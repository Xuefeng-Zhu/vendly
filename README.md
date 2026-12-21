# Vendly · App Vending Machine

[Try Vendly](https://vendly-openui.vercel.app) · [Watch the 60-second demo](https://youtu.be/jPwhRjUEsqI) · [中文说明](README.zh-CN.md)

Describe a task and Vendly dispenses a small interactive app. For example, ask which days you can bike to work in Seattle, then adjust your rain limit and watch the qualifying days change. Save your app to reopen it with the same settings in this browser.

Select **All 13 categories** on the [Vendly homepage](https://vendly-openui.vercel.app). Try a snapshot for free, or use a prompt to generate a new app while [live credits](#hosted-demo) last. Only enter public information. Live generation sends your prompt to external providers.

While your app builds, choose **Play Vend Rush**. Match the three icons from left to right by tapping the shelves or pressing 1–9. Each consecutive order raises the multiplier up to 5×. Your app opens automatically when ready. [Play a practice round](https://vendly-openui.vercel.app/?demo=arcade) without making a generation request.

## Run locally

Use Node.js 24.14 or later in the 24.x series.

```sh
npm ci
npm run build
npm start
```

Open [Vendly](http://127.0.0.1:4199/). Try **All 13 categories → Travel** and filter flights by departure time, or select **Gen AI** and adjust the palette. These are interactive snapshots. Their data stays as recorded. The nine shelf shortcuts, saved apps and gallery work without an account or paid calls.

## Generate a custom app

Set `MONID_API_KEY` in a local, untracked `.env.local` and restart the server. Run it on your own trusted machine only. Use public data in prompts. Live generation sends your request to external providers and can incur charges. Review the quoted cap before generating.

Try this prompt from the demo.

> Seattle 7-day weather forecast for biking. Make a rain chart with weekday labels, a slider and a ride day count.

- **Monid** discovers candidate tools. Vendly checks schemas and prices, then uses Claude Haiku 5.5 by default to plan up to one public lookup. You can choose Gemini or disable tool discovery. Requests can fail or return incomplete data. The receipt lists recorded charges. The video shows a successful run with generation time compressed.
- **OpenUI** renders a MiniApp program. The Studio component evaluates generated controls in QuickJS and passes a restricted UI description to React. Use the slider, filter records or edit fields without another paid call. Open the receipt and **Under the hood** to see the tool selection and OpenUI program.
- **Saved apps** and edits stay in local browser storage. The local server reuses results for repeated requests with the same prompt, model and discovery setting, including failures. Each new generation on the hosted demo uses a slot.

## Checks

Run `npm test` for the offline suite. With the server running and Chrome installed, `npm run smoke` and `node test/gallery.js` exercise the browser UI. The live test and coverage scripts call paid providers. See the [test notes](README.zh-CN.md) before running them.

Built for the OpenUI Burn the Chat buildathon.

## Hosted demo

On Vercel, use the Vite preset and Node 24. Create a private Vercel Blob store dedicated to this project and connect it to Production only. Set a sensitive, production-only `MONID_API_KEY` with Runs create and get permissions. Redeploy after changing configuration.

The public demo allows 20 live generation attempts in total, including smoke tests, and three per IP per UTC day. Each attempt reserves up to $0.10 of the $2 Monid budget before contacting the provider. Failed or interrupted requests also consume a slot. Retries on the hosted demo count as new attempts. This cap applies to the demo's Monid requests, not Vercel resource usage. The gallery and local apps do not use the generation allowance.

The private ledger holds salted daily identifiers, not prompts or raw IP addresses. Conditional writes coordinate concurrent functions across deployments. Do not delete or replace the store or ledger while a campaign is active. Loss of that history would reset the allowance. If the ledger cannot be read or updated, new paid calls stop.
