# TypeScript Guide

ComputerCraft: Tweaked executes Lua, and BlockChain supports writing programs in TypeScript using [TypeScriptToLua](https://typescripttolua.github.io) (TSTL).

## Setup

The easiest way to get started is using the `cc/` workspace in this repository (see `cc/README.md` for full template details, or [cc-tstl-template](https://github.com/MCJack123/cc-tstl-template) if you want a standalone template):

1. Install dependencies in `cc/`:

   ```bash
   cd cc
   npm install
   ```

2. Create a new script (or work in an existing directory under `cc/src/scripts/`):

   ```bash
   npm run create my-app
   ```

   This creates `cc/src/scripts/my-app/main.ts` and a `tsconfig.json` extending `cc/tsconfig.base.json`.

3. Build your script(s) to Lua:

   ```bash
   npm run build
   ```

   You can also build a single script with `npm run build my-app`. Compiled `.lua` bundles are written to `cc/dist/<script-name>.lua`.

## BlockChain Types and APIs

`cc/package.json` includes `@UCYT5040/blockchain-types` (from `cc/types/blockchain`) alongside CraftOS and ComputerCraft typings, giving you type definitions for the three APIs pre-installed on every server computer:

- [`client`](/docs/client)
- [`crypto`](/docs/crypto)
- [`protocol`](/docs/protocol)

Because `@UCYT5040/blockchain-types` marks these modules with `@noResolution`, you can import them normally in TypeScript and TSTL will emit Lua `require(...)` calls against the on-computer APIs:

```ts
/** @noSelfInFile */
import { connect } from 'client';

const client = connect();

client.onP2PMessage((src, payload) => {
	print(`Message from ${src}: ${payload.content}`);
});

client.listen();
```

This compiles to calling `require("client").connect()` at runtime.

> **Tip:** Add `/** @noSelfInFile */` at the top of files (or `/** @noSelf */` on functions/interfaces) when you don't want TSTL to pass an implicit `self` argument to functions and callbacks. See `cc/README.md` for more TSTL configuration options (`luaTarget`, `luaLibImport`, etc.).

## Running Your Program

Once `npm run build` finishes, find the compiled `.lua` file in `cc/dist/` and drag and drop it onto an in-game ComputerCraft computer or the [CraftOS-PC simulator](https://www.craftos-pc.cc/online/).

You can then run it by typing its filename (without `.lua`) into the console (e.g., `my-app`).

## Resources

- [BlockChain API Docs](/docs) (`client`, `crypto`, `protocol`)
- [CC: Tweaked Documentation](https://tweaked.cc/)
- [TypeScriptToLua Docs](https://typescripttolua.github.io/docs/configuration)
