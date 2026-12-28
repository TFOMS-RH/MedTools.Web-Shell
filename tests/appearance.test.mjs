import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const bootstrap = html.match(/<script>([\s\S]*?)<\/script>/)[1];

function loadAppearance(saved) {
  const properties = new Map();
  const root = {
    dataset: {},
    toggleAttribute: (name, value) => properties.set(name, value),
    style: {
      setProperty: (name, value) => properties.set(name, value),
      getPropertyValue: (name) => properties.get(name) ?? "",
    },
  };
  const storage = {
    getItem: () => saved,
    setItem: (key, value) => {
      assert.equal(key, "medtools.appearance");
      saved = value;
    },
  };
  const document = { documentElement: root };
  runInNewContext(bootstrap, { document, localStorage: storage });
  return { document, storage, root, properties };
}

test("appearance bootstrap ignores broken data and bounds contrast", () => {
  assert.deepEqual(loadAppearance("{").root.dataset, {});
  const { root, properties } = loadAppearance('{"mode":"invalid","contrast":300}');
  assert.equal(root.dataset.theme, undefined);
  assert.equal(properties.get("--mt-contrast"), "100%");
  assert.equal(properties.get("data-contrast"), true);
});

test("appearance store preserves light contrast in dark mode and resets both settings", async (t) => {
  const { document, storage, root } = loadAppearance('{"mode":"dark","contrast":42}');
  for (const [key, value] of Object.entries({ document, localStorage: storage })) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, value });
    t.after(() => {
      if (previous) Object.defineProperty(globalThis, key, previous);
      else delete globalThis[key];
    });
  }
  const { useAppearanceStore } = await import("../src/shared/stores/appearanceStore.ts");
  const { mode, contrast, update, reset } = useAppearanceStore.getState();
  assert.equal(mode, "dark");
  assert.equal(contrast, 42);
  update({ mode: "light" });
  assert.equal(root.dataset.theme, "light");
  update({ contrast: 75 });
  update({ mode: "dark" });
  const restored = loadAppearance(storage.getItem());
  assert.equal(restored.root.dataset.theme, "dark");
  assert.equal(restored.properties.get("--mt-contrast"), "75%");
  reset();
  assert.deepEqual(JSON.parse(storage.getItem()), { mode: "light", contrast: 0 });
});
