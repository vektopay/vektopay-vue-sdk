import { defineComponent, h, onBeforeUnmount, onMounted, ref } from "vue";

type CheckoutHandle = { close?: () => void } | null;

type CheckoutScriptOptions = {
  apiBase?: string;
};

type CheckoutOptions = {
  token: string;
  apiBase?: string;
};

type CardElementHandle = {
  card: unknown;
  getPayload: () => unknown;
  validate: () => void;
};

type ProviderTokenResult = {
  status: "success" | "error";
  token_id?: string;
  token_type?: string;
  fingerprint_id?: string;
  error_code?: string;
  error_message?: string;
  meta?: Record<string, unknown> | null;
};

type TokenizeCardInput = {
  card_number: string;
  holder_name?: string;
  exp_month: string;
  exp_year: string;
  cvv: string;
  document_number?: string;
  document_type?: "CPF" | "CNPJ";
  email?: string;
};

type TokenizeCardOptions = {
  apiBase?: string;
  evervault?: { enabled?: boolean; js_url?: string; app_id?: string };
  selected_providers?: Array<
    "evervault" | "mercadopago" | "pagarme" | "stripe"
  >;
  providers?: {
    mercadopago?: { public_key?: string; script_url?: string; locale?: string };
    pagarme?: { app_id?: string; public_key?: string; script_url?: string };
    stripe?: {
      public_key?: string;
      script_url?: string;
      card_element?: unknown;
    };
  };
  adapters?: Record<string, (...args: unknown[]) => Promise<unknown>>;
  pix?: { provider?: "abacatepay" | "woovi" };
};

type TokenizeCardResult = {
  success: boolean;
  providers: Record<string, ProviderTokenResult>;
  provider_meta?: Record<string, unknown>;
  masked: { last4: string; brand: string };
  elapsed_ms: number;
};

declare global {
  interface Window {
    VektopayCheckout?: {
      open: (options: CheckoutOptions) => CheckoutHandle;
      embed: (options: CheckoutOptions & { mount: string }) => CheckoutHandle;
    };
    VektopayElements?: {
      createCard: (
        mountSelector: string,
        options?: CheckoutScriptOptions,
      ) => Promise<CardElementHandle>;
      tokenizeCard?: (
        input: TokenizeCardInput,
        options?: TokenizeCardOptions,
      ) => Promise<TokenizeCardResult>;
      pix?: {
        createCharge?: (
          input: Record<string, unknown>,
          options?: TokenizeCardOptions,
        ) => Promise<unknown>;
      };
    };
  }
}

const scriptCache = new Map<string, Promise<void>>();

function normalizeBase(apiBase?: string) {
  return apiBase ? apiBase.replace(/\/$/, "") : "";
}

async function loadCheckoutScript({ apiBase }: CheckoutScriptOptions) {
  const base = normalizeBase(apiBase);
  const src = `${base}/checkout.js`;
  if (scriptCache.has(src)) return scriptCache.get(src) as Promise<void>;

  const promise = new Promise<void>((resolve, reject) => {
    if (typeof window === "undefined") return resolve();
    if (window.VektopayCheckout && window.VektopayElements) return resolve();
    if (document.querySelector(`script[src=\"${src}\"]`)) return resolve();
    const script = document.createElement("script");
    script.src = src;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("checkout_script_load_failed"));
    document.head.appendChild(script);
  });

  scriptCache.set(src, promise);
  return promise;
}

export const VektopayEmbeddedCheckout = defineComponent({
  name: "VektopayEmbeddedCheckout",
  props: {
    token: { type: String, required: true },
    apiBase: { type: String, required: false },
  },
  setup(props) {
    const id = `rp-embed-${Math.random().toString(36).slice(2)}`;
    const handle = ref<CheckoutHandle>(null);

    onMounted(async () => {
      await loadCheckoutScript({ apiBase: props.apiBase });
      if (!window.VektopayCheckout) return;
      handle.value = window.VektopayCheckout.embed({
        token: props.token,
        apiBase: props.apiBase,
        mount: `#${id}`,
      });
    });

    onBeforeUnmount(() => {
      handle.value?.close?.();
    });

    return () => h("div", { id });
  },
});

export const VektopayCheckoutButton = defineComponent({
  name: "VektopayCheckoutButton",
  props: {
    token: { type: String, required: true },
    apiBase: { type: String, required: false },
    label: { type: String, default: "Open Checkout" },
  },
  setup(props) {
    const onClick = async () => {
      await loadCheckoutScript({ apiBase: props.apiBase });
      window.VektopayCheckout?.open({
        token: props.token,
        apiBase: props.apiBase,
      });
    };

    return () => h("button", { type: "button", onClick }, props.label);
  },
});

export const VektopayCardElement = defineComponent({
  name: "VektopayCardElement",
  props: {
    apiBase: { type: String, required: false },
  },
  setup(props) {
    const id = `rp-card-${Math.random().toString(36).slice(2)}`;

    onMounted(async () => {
      await loadCheckoutScript({ apiBase: props.apiBase });
      await window.VektopayElements?.createCard(`#${id}`, {
        apiBase: props.apiBase,
      });
    });

    return () => h("div", { id });
  },
});

export async function tokenizeCard(
  input: TokenizeCardInput,
  options: TokenizeCardOptions = {},
) {
  await loadCheckoutScript({ apiBase: options.apiBase });
  if (!window.VektopayElements?.tokenizeCard) {
    throw new Error("tokenize_card_not_available");
  }
  return window.VektopayElements.tokenizeCard(input, options);
}

export async function createPixCharge(
  input: Record<string, unknown>,
  options: TokenizeCardOptions = {},
) {
  await loadCheckoutScript({ apiBase: options.apiBase });
  if (!window.VektopayElements?.pix?.createCharge) {
    throw new Error("pix_create_charge_not_available");
  }
  return window.VektopayElements.pix.createCharge(input, options);
}

export { loadCheckoutScript };
