<!-- <p align="center">
  <a href="#" target="_blank"><img src="#" width="200" alt="logo" /></a>
</p> -->

<p align="center">
  <a href="#" target="_blank">9ON9</a> built using Nest framework with Typescript & Postgres database.
</p>

## Description

See the [9ON9 ordering guide](ORDERING.md) for the API reference, local setup, simulated payment behavior and manual walkthrough.

## Local development

Use Node 24 and native PostgreSQL. Start your PostgreSQL service and create the database "9ON9" if needed. Copy `example.env` to `.env` only for a fresh setup. Set DATABASE_URL to your local login and server port (5434 in the example). Set NODE_ENV=development and follow [the secret setup](ORDERING.md#local-setup).

```sh
npm ci
npm run db:migrate:deploy
npm run start:dev
```

Run `npm run dev` for the same Nest watch command. Press Ctrl+C to stop Nest. PostgreSQL runs independently. Development uses console logging, skips mail delivery and counts authentication attempts in memory per process. Restarting clears those counters. No Docker, Redis or MongoDB service is required for development.

## Production

Configure production services and run `npm run db:migrate:deploy` before starting the built server with `npm run start:prod`. Production Compose commands remain available.

## Test

```bash
# unit tests
$ npm run test

# e2e tests
$ npm run test:e2e

# test coverage
$ npm run test:cov
```

## Migrate/Sync Database Schema

```bash
# initialize database - deploy migrations, add constraints & seed database
$ npm run db:init

# preview schema
$ npm run db:studio

# seed database
$ npm run db:seed

# No accounts are created by the default seed.

# add constraints in schema (Note: Not required, If not using `db:schema:push` on staging or production env)
$ npm run db:schema:constraints

# add constraints for the specific table
$ npm run db:schema:constraints:only <table name> # i.e. `npm run db:schema:constraints:only user` to add constraints into the user table

# generate client with schema
$ npm run db:client:generate

# push schema changes to the database without migration
$ npm run db:schema:push

# generate migration for new changes
$ npm run db:migration:create

# generate migration for new changes & deploy
$ npm run db:migrate:dev

# reset database
$ npm run db:migrate:reset

# deploy all migrations
$ npm run db:migrate:deploy
```

## API Documentation

```bash
# development
http://localhost:{PORT}/api-spec

# production
{API_URL}/api-spec
```

## Monitoring

To enable metrics server update `.env` file with below variables -

```bash
ENABLE_METRICS=true
METRICS_PORT=8080
METRICS_HOST=0.0.0.0
```

Copy `example.env` file & create `.env` file in `monitoring` directory. Then use below command to start/stop monitoring tools `Prometheus` & `Grafana`

```bash
# start
$ npm run monitoring

# stop
$ npm run monitoring:stop
```

To access `Grafana` & `Prometheus` navigate to below urls -

```bash
# Grafana
http://127.0.0.1:{GFAFANA_PORT}

# Prometheus
http://127.0.0.1:{PROMETHEUS_PORT}

```
