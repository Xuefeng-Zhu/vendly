# Vendly · App Vending Machine

**Code Olympics Winter Championship 2026 · Discipline: Freestyle**

[Try Vendly](https://vendly-openui.vercel.app) · [Watch the 80-second demo](https://youtu.be/tcre2H1yCQA) · [中文说明](README.zh-CN.md)

How much rain would you risk on a bike commute? In the demo, a 65% chance of rain leaves four days to ride in Seattle. Lower the limit to 20% and only Tuesday qualifies.

Vendly turns a question into a small app you can keep. The idea came from the follow-up question. If all you want to change is the rain limit, a slider lets you try ten answers in seconds. Describe the task once, collect the app from the machine, then adjust it locally.

## Try it without an account or API key

1. Open [Vendly](https://vendly-openui.vercel.app) and tap a shelf icon to dispense one of nine local apps.
2. Choose **All 13 categories → Try a snapshot → Travel**. Filter the SFO–LAX flights by departure time. The records are a snapshot of a real lookup. The controls run in your browser.
3. Select **Save**, close the app and reopen it from **My apps**. Your filter stays in place in this browser.
4. [Play Vend Rush](https://vendly-openui.vercel.app/?demo=arcade). Match the three icons in order by tapping shelves or pressing 1–9. In a live build the game ends when the machine dispenses your app.

For the same tour on your machine, follow [Run locally](#run-locally). The [video](https://youtu.be/tcre2H1yCQA) shows a custom build with the wait shortened, including [the game at 0:46](https://youtu.be/tcre2H1yCQA?t=46) and [the bike planner at 0:57](https://youtu.be/tcre2H1yCQA?t=57). The free examples remain available after the [shared live allowance](#hosted-demo) runs out.

## Design decisions

- **Keep the data and the controls together.** Each generated app carries a bounded snapshot. OpenUI renders the app, and QuickJS runs its interaction logic locally. Moving a slider costs no extra model calls. Saved data stays as recorded, so a new forecast needs a fresh lookup.
- **Make the wait visible.** The machine lights up as Vendly discovers a tool, fetches data and builds the interface. You can play Vend Rush during that wait or inspect the receipt afterward to see which calls ran and what they cost.
- **Limit external actions.** The server checks Monid tool schemas and prices before allowing at most one read-only data lookup. Generated code has no direct network access. Only a restricted set of controls and drawing instructions reaches React.

## Run locally

Use Node.js 24.14 or later in the 24.x series. From a clean checkout, run the following in the repository root. No environment file is needed for the free examples.

```sh
npm ci
npm run build
npm start
```

Open [Vendly](http://127.0.0.1:4199/) or jump to [Vend Rush](http://127.0.0.1:4199/?demo=arcade).

## How AI was used

**During development**, I used OpenAI Codex to help design and implement the vending machine, connect the APIs, write tests, debug the interaction flow and prepare the demo and documentation. The repository includes automated checks for generated interactions, tool selection, quota enforcement and the game.

**At runtime**, Vendly uses Claude Haiku 5.5 through Monid by default to plan a lookup, generate the UI and repair invalid output. Gemini is an alternative and was used for the recorded gallery examples. Open **Under the hood** to inspect the generated program. Model output can contain mistakes.

## Generate a custom app (optional)

On the hosted site, use a prompt while [live credits](#hosted-demo) last. To run live generation locally, set `MONID_API_KEY` in an untracked `.env.local` and restart the server on your own trusted machine. Use public data in prompts. Live generation sends your request to external providers and can incur charges. Review the quoted cap before generating.

Try this prompt from the demo.

> Seattle 7-day weather forecast for biking. Make a rain chart with weekday labels, a slider and a ride day count.

Select **Vend app**, review the model and tool discovery settings, then confirm. External services can fail or return incomplete data. The local server caches repeated requests with the same prompt, model and discovery setting, including failures. Each new generation on the hosted demo uses a slot.

## Checks

Run `npm test` for the offline suite. With the server running and Chrome installed, `npm run smoke` and `node test/gallery.js` exercise the browser UI. The live test and coverage scripts call paid providers. See the [test notes](README.zh-CN.md) before running them.

## Hosted demo

On Vercel, use the Vite preset and Node 24. Create a private Vercel Blob store dedicated to this project and connect it to Production only. Set a sensitive, production-only `MONID_API_KEY` with Runs create and get permissions. Redeploy after changing configuration.

The public demo allows 20 live generation attempts in total, including smoke tests, and three per IP per UTC day. Each attempt reserves up to $0.10 of the $2 Monid budget before contacting the provider. Failed or interrupted requests also consume a slot. Retries on the hosted demo count as new attempts. This cap applies to the demo's Monid requests, not Vercel resource usage. The gallery and local apps do not use the generation allowance.

The private ledger holds salted daily identifiers, not prompts or raw IP addresses. Conditional writes coordinate concurrent functions across deployments. Do not delete or replace the store or ledger while a campaign is active. Loss of that history would reset the allowance. If the ledger cannot be read or updated, new paid calls stop.
