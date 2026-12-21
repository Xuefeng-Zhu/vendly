# Vendly · App Vending Machine

[Watch the 60-second demo](https://youtu.be/jPwhRjUEsqI) · [中文说明](README.zh-CN.md)

Describe a task and Vendly dispenses a small interactive app. For example, ask which days you can bike to work in Seattle, then adjust your rain limit and watch the qualifying days change. Save your app to reopen it with the same settings in this browser.

## Try it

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
- **Saved apps** and edits stay in local browser storage. Repeated requests with the same prompt, model and discovery setting reuse the running server’s result, including failures.

## Checks

Run `npm test` for the offline suite. With the server running and Chrome installed, `npm run smoke` and `node test/gallery.js` exercise the browser UI. The live test and coverage scripts call paid providers. See the [test notes](README.zh-CN.md) before running them.

Built for the OpenUI Burn the Chat buildathon.
