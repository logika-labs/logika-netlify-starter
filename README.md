# Netlify starter

[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/logika-labs/logika-netlify-starter)

A site with one Netlify Function, `orders`, with Logika's enhancer (`logika-otel/node`) started at the module's top; each request's spans are sent through `context.waitUntil` after the response, before Netlify freezes the function. The ledger, `logika.json`, declares one event, `order`, whose amount must be positive.

## Set it up

You need the `logika` CLI (`curl -fsSL https://logika.host/install.sh | sh`) and a Logika account. In a clone of this repository:

```sh
logika login      # pick or create a project: its id goes into logika.json, a token into .env
logika sync       # send the starter's ledger, so what the app sends is judged by it
logika api keys create '{"ledger": "starter", "env": "prod"}'   # its secret is the app's key
```

```sh
npm install
npx netlify init                                   # create or link the site
npx netlify env:set OTEL_EXPORTER_OTLP_HEADERS "authorization=Bearer%20ls_…" --context production
npx netlify env:set LOGIKA_COMMIT $(git rev-parse HEAD) --context production
npx netlify deploy --build --prod
```

Netlify sets `COMMIT_REF` during the build only, so a function never sees it: `LOGIKA_COMMIT`, set before each deploy, lets each issue name the commit it appeared in. Scoping a variable to Functions (`--scope functions`) needs a paid plan; on the Free plan the CLI sets nothing and says nothing, so leave the scope out.

Locally: `npx netlify dev`, with the variable in your shell.

## Try it

```sh
curl -X POST https://<your-site>.netlify.app/orders -d '{"amount": 12.5}'   # an order
curl -X POST https://<your-site>.netlify.app/orders -d '{"amount": -3}'     # an order the ledger refuses
```

Within five minutes the console shows the second as an issue, `order: amount must be > 0`, and `logika query` lists it for your coding agent. `logika init` adds the agent's hooks and skills when you build on the starter.

Guide: https://logika.host/docs/netlify/
