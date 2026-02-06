# @vektopay/vue

Thin Vue wrappers for Vektopay checkout. The core UI and security live in `checkout.js` served by the API Gateway.

## Install

```bash
bun add @vektopay/vue
# or
npm install @vektopay/vue
```

## Usage

```ts
import {
  VektopayCheckoutButton,
  VektopayEmbeddedCheckout,
  VektopayCardElement,
} from "@vektopay/vue";

export default {
  components: { VektopayCheckoutButton, VektopayEmbeddedCheckout, VektopayCardElement },
};
```

```vue
<template>
  <VektopayCheckoutButton token="your_token" apiBase="http://localhost:3000" />
  <VektopayEmbeddedCheckout token="your_token" apiBase="http://localhost:3000" />
  <VektopayCardElement apiBase="http://localhost:3000" />
</template>
```

## Build

```bash
bun install
bun run build
```

## Publish

```bash
npm version patch
npm publish --access public
```

## Notes
- Tokens are created server-side. Never expose secret keys in the browser.
