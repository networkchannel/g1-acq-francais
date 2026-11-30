"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { spawnSync } = require("node:child_process");
const { test: nodeTest } = require("node:test");

const root = path.resolve(__dirname, "..");
const ROOT = "https://one.google.com/g1-sku-report";
const ORIGIN = "https://one.google.com";
const CONFIG_KEY = "g1.sku.mappings.v1";
const SCAN_KEY = "g1.sku.scan.v1";
const TEST_KEY = "g1.pro.annual.test.v1";
const VERSION = "g1-acq-v7.13-mappings";
const REPORT_VERSION = "v7.13.0-fr.1";
const DEFAULT_REVISION = "defaults-75p-v1";
const TARGET = "g1.2tb.ai.12months_ip_90p";
const SOURCE = "g1.ios.2tb.fixture_monthly";
const OTHER_SOURCE = "g1.ios.2tb.fixture_annual";
const TWENTY = "g1.ios.20tb.m.v2";
const THIRTY = "g1.ios.30tb.ai.pro.m";
const COM_SOURCE = "com.google.one.fixture_monthly";
const CUSTOM_TARGET = "com.google.one.fixture_annual";
const NEXT_TARGET = "g1.fixture.next_offer";
const FIXED_TIME = "2026-11-23T07:40:06.325Z";
const TURKEY_TARGET = "g1.ios.30tb.m";
const TURKEY_TWENTY_TARGET = "g1.ios.20tb.m";
const TR_PRO_TARGET = "com.google.gemini.2tb.ai.m.3month_ip_99p";
const GEMINI_NAMESPACE = "com.google.gemini.";
const PRO_MONTHLY = "g1.ios.2tb.ai.m";
const AI_MONTHLY = "g1.ios.ai.2tb.m.ip_3mo_75p.acq";
// Uniquement des SKU publics ; ces données de test ne prouvent ni résultat StoreKit ni identité de produit.
const NON_PRO_MONTHLY_SOURCES = [
  "g1.ios.ai.2tb.a.ip_1yr_10p.acq", "g1.ios.2tb.ai.a",
  "g1.ios.helium.m", "g1.ios.helium.a",
  "g1.ios.helium.m.3month_ip_75p.acq", "g1.ios.helium.a.ip_1yr_10p.acq",
  "g1.ios.2tb.m.3month_ip_75p", "g1.ios.2tb.a.12month_ip_15p"
];
// Données de contrat indépendantes : les règles du catalogue n’ont volontairement aucun identifiant persistant.
const PRESETS = [
  {
    id: "pro-1yuan", title: "Pro à 1 yuan · vérification des SKU mensuels",
    description: "Associe l’ancien SKU Pro mensuel et un SKU candidat IA mensuel déjà collecté. L’offre associée à ce candidat reste à vérifier sur appareil ; consultez l’écran d’achat pour le prix et la période.",
    rules: [
      { match: "exact", from: PRO_MONTHLY, to: TR_PRO_TARGET, enabled: true },
      { match: "exact", from: AI_MONTHLY, to: TR_PRO_TARGET, enabled: true }
    ]
  },
  {
    id: "tr-ultra-20tb", title: "Turquie 20 To · prix relevé : 1 989,99 TRY",
    description: "Ancien SKU iOS 20 To. Un prix de 1 989,99 livres turques figure dans des relevés publics ; vérifiez le montant et la période dans l’App Store.",
    rules: [{ match: "exact", from: TWENTY, to: TURKEY_TWENTY_TARGET, enabled: true }]
  },
  {
    id: "tr-ultra-30tb", title: "Turquie 30 To · prix relevé : 2 949,99 TRY",
    description: "Ancien SKU iOS 30 To. Des relevés publics font état d’un prix affiché de 2 949,99 livres turques ; vérifiez le montant et la période dans l’App Store.",
    rules: [{ match: "exact", from: THIRTY, to: TURKEY_TARGET, enabled: true }]
  },
  {
    id: "ultra-75p", title: "Ultra 20 To et 30 To · 3 mois à −75 %",
    description: "Bascule ensemble les offres 20 To et 30 To vers les cibles 75p existantes : 75 % de réduction, soit 25 % du prix à payer.",
    rules: [
      { match: "exact", from: TWENTY, to: "g1.20tb.3months_ip_75p.acq", enabled: true },
      { match: "exact", from: THIRTY, to: "g1.ai.ultra.3months_ip_75p.acq", enabled: true }
    ]
  },
  {
    id: "pro-12months-90p", title: "2 To et Pro · 12 mois à −90 %",
    description: "Utilise le préfixe 2 To et la cible promotionnelle sur 12 mois existants. La période du produit est celle affichée sur l’écran d’achat de l’App Store.",
    rules: [{ match: "prefix", from: "g1.ios.2tb.", to: TARGET, enabled: true }]
  }
];
const DEFAULT_RULES = [
  { id: "default-2tb", match: "prefix", from: "g1.ios.2tb.", to: TARGET, enabled: true },
  { id: "default-20tb", match: "exact", from: TWENTY, to: "g1.20tb.3months_ip_75p.acq", enabled: true },
  { id: "default-30tb", match: "exact", from: THIRTY, to: "g1.ai.ultra.3months_ip_75p.acq", enabled: true }
];
const VARIANTS = [
  { script: "g1-acq.js", report: "g1-sku-report.js" },
  { script: "g1-acq-discount.js", report: "g1-sku-report-discount.js" }
];
const sources = Object.fromEntries(VARIANTS.flatMap(variant => [variant.script, variant.report]).map(name =>
  [name, fs.readFileSync(path.join(root, name), "utf8")]));
const scripts = Object.fromEntries(Object.entries(sources).map(([name, source]) =>
  [name, new vm.Script(source, { filename: name })]));
const FORM_HEADERS = { Origin: ORIGIN, "Content-Type": "application/x-www-form-urlencoded" };

// Exécuter les scripts distribués et leur moteur intégré avec un seul stockage persistant.
// Ce banc de test modélise uniquement les interfaces hôtes de requête, réponse et stockage, et les formulaires natifs.
function run(name, options = {}) {
  const storage = options.storage || new Map();
  const done = [];
  const reads = [];
  const writes = [];
  const logs = [];
  const context = {
    $request: {
      url: options.url || ORIGIN + "/ai?fixture=1",
      method: options.method || "GET",
      body: options.requestBody,
      headers: options.headers || {}
    },
    $response: { body: options.body },
    $done: value => done.push(JSON.parse(JSON.stringify(value))),
    console: { log: value => logs.push(String(value)) }
  };
  if (options.random) {
    context.Math = Object.create(Math);
    context.Math.random = options.random;
  }
  if (options.storageAvailable !== false) {
    context.$persistentStore = {};
    if (options.readAvailable !== false) {
      context.$persistentStore.read = key => {
        reads.push(key);
        if (options.read) return options.read(key, storage, { reads, writes });
        return storage.has(key) ? storage.get(key) : null;
      };
    }
    if (options.writeAvailable !== false) {
      context.$persistentStore.write = (value, key) => {
        writes.push({ key, value });
        if (options.write) return options.write(value, key, storage, { reads, writes });
        storage.set(key, value);
        return true;
      };
    }
  }
  scripts[name].runInNewContext(context, { timeout: 2000 });
  assert.equal(done.length, 1, name + "  doit appeler $done exactement une fois");
  return { payload: done[0], storage, reads, writes, logs };
}

function record(storage, key) {
  return JSON.parse(storage.get(key));
}

function header(response, name) {
  const key = Object.keys(response.headers || {}).find(key => key.toLowerCase() === name.toLowerCase());
  return key === undefined ? undefined : response.headers[key];
}

function htmlPage(variant, storage, options = {}) {
  const result = run(variant.report, { storage, url: ROOT, ...options });
  assert.equal(result.payload.response.status, 200);
  assert.match(header(result.payload.response, "Content-Type"), /text\/html/i);
  return result;
}

function exported(variant, storage, options = {}) {
  const result = run(variant.report, { storage, url: ROOT + "?format=json", ...options });
  assert.equal(result.payload.response.status, 200);
  assert.match(header(result.payload.response, "Content-Type"), /application\/json/i);
  assert.equal(result.writes.length, 0, "l’export doit seulement lire l’état local");
  return { ...result, data: JSON.parse(result.payload.response.body) };
}

function decodeHTML(value) {
  return value.replace(/&(?:#(x[0-9a-f]+|[0-9]+)|amp|lt|gt|quot|apos);/gi, (entity, numeric) => {
    if (numeric) return String.fromCodePoint(numeric[0].toLowerCase() === "x" ? parseInt(numeric.slice(1), 16) : Number(numeric));
    return { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&apos;": "'" }[entity.toLowerCase()];
  });
}

function attributes(text) {
  const result = Object.create(null);
  const pattern = /([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  for (const match of text.matchAll(pattern)) result[match[1].toLowerCase()] = decodeHTML(match[2] ?? match[3] ?? match[4] ?? "");
  return result;
}

function forms(html) {
  return [...html.matchAll(/<form\b([^>]*)>([\s\S]*?)<\/form\s*>/gi)].map(match => {
    const attrs = attributes(match[1]);
    const fields = Object.create(null);
    const controls = [];
    const buttons = [];
    for (const input of match[2].matchAll(/<input\b([^>]*)>/gi)) {
      const control = attributes(input[1]);
      controls.push(control);
      if (!control.name || "disabled" in control) continue;
      const type = (control.type || "text").toLowerCase();
      if (type === "submit") { buttons.push(control); continue; }
      if (["button", "reset", "file"].includes(type)) continue;
      if (["checkbox", "radio"].includes(type) && !("checked" in control)) continue;
      fields[control.name] = control.value ?? (["checkbox", "radio"].includes(type) ? "on" : "");
    }
    for (const select of match[2].matchAll(/<select\b([^>]*)>([\s\S]*?)<\/select\s*>/gi)) {
      const control = attributes(select[1]);
      controls.push(control);
      if (!control.name || "disabled" in control) continue;
      const choices = [...select[2].matchAll(/<option\b([^>]*)>([\s\S]*?)<\/option\s*>/gi)].map(option => {
        const attrs = attributes(option[1]);
        return { ...attrs, value: attrs.value ?? decodeHTML(option[2]) };
      });
      const selected = choices.find(choice => "selected" in choice) || choices[0];
      if (selected) fields[control.name] = selected.value;
    }
    for (const area of match[2].matchAll(/<textarea\b([^>]*)>([\s\S]*?)<\/textarea\s*>/gi)) {
      const control = attributes(area[1]);
      controls.push(control);
      if (control.name && !("disabled" in control)) fields[control.name] = decodeHTML(area[2]);
    }
    for (const button of match[2].matchAll(/<button\b([^>]*)>/gi)) {
      const control = attributes(button[1]);
      if (!("disabled" in control) && (!control.type || control.type.toLowerCase() === "submit")) buttons.push(control);
    }
    const actions = new Set(buttons.filter(button => button.name === "action").map(button => button.value));
    if (fields.action) actions.add(fields.action);
    const disabled = [...match[2].matchAll(/<fieldset\b([^>]*)>/gi)].some(fieldset => "disabled" in attributes(fieldset[1]));
    return { attrs, fields, controls, buttons, actions, disabled, html: match[0] };
  });
}

function formFor(html, action, id) {
  const matches = forms(html).filter(form => form.actions.has(action) &&
    (id === undefined || (action === "preset" ? form.fields.preset : form.fields.id || "") === id));
  assert.equal(matches.length, 1, "une seule entrée attendue : " + action + " formulaire pour " + (id ?? "son action"));
  assert.equal(matches[0].attrs.method.toLowerCase(), "post");
  assert.equal(new URL(matches[0].attrs.action, ROOT).href, ROOT);
  return matches[0];
}

function nativeSkuControl(form, field) {
  const control = form.controls.find(control => control.name === field);
  assert(control, "élément natif absent : " + field + " control");
  assert.equal(control.type, "text");
  assert.equal(Number(control.maxlength), 178, field + " doit accepter l’espace de noms Gemini complet et un suffixe de 160 caractères");
  assert("required" in control);
  assert(control.pattern, field + " doit exposer la validation native des SKU");
  // Les attributs pattern HTML natifs utilisent UnicodeSets (v) et reconnaissent la valeur entière.
  return { control, pattern: new RegExp("^(?:" + control.pattern + ")$(?![\\s\\S])", "v") };
}

function assertNativeSkuValue(form, field, value) {
  const { control, pattern } = nativeSkuControl(form, field);
  assert(value.length <= Number(control.maxlength), field + " doit tenir sans troncature dans le navigateur");
  assert(pattern.test(value), field + " doit respecter le motif natif affiché");
}

function formBody(form, action, changes = {}) {
  assert.equal(form.disabled, false, "l’envoi natif exige un groupe de champs actif");
  assert(form.actions.has(action), "envoyer une action proposée par le vrai formulaire HTML");
  const fields = { ...form.fields, action, ...changes };
  for (const key of Object.keys(fields)) if (fields[key] === undefined) delete fields[key];
  return new URLSearchParams(fields).toString();
}

function post(variant, storage, body, options = {}) {
  return run(variant.report, { storage, url: ROOT, method: "POST", headers: FORM_HEADERS, requestBody: body, ...options });
}

function submit(variant, storage, form, action, changes = {}, options = {}) {
  return post(variant, storage, formBody(form, action, changes), options);
}

function assertRedirect(variant, result, notice) {
  const response = result.payload.response;
  assert.equal(response.status, 303);
  assert.equal(header(response, "Location"), ROOT + "?notice=" + notice);
  assert.deepEqual(result.writes.map(write => write.key), [CONFIG_KEY]);
  const before = [...result.storage];
  // Le suivi natif d’une redirection 303 est un GET sans le corps du POST précédent.
  const follow = htmlPage(variant, result.storage, { url: header(response, "Location"), method: "GET" });
  assert.deepEqual(follow.writes, []);
  assert.deepEqual([...result.storage], before);
  return follow.payload.response.body;
}

function change(variant, storage, action, id, changes = {}) {
  const page = htmlPage(variant, storage);
  assert.deepEqual(page.writes, []);
  const form = formFor(page.payload.response.body, action, id);
  const result = submit(variant, storage, form, action, changes);
  const html = assertRedirect(variant, result, { upsert: "saved", delete: "deleted", reset: "reset", preset: "preset" }[action]);
  return { result, html, config: exported(variant, storage).data.mappingConfig };
}

function storedConfig(rules, overrides = {}) {
  return { schemaVersion: 1, revision: "a".repeat(48), updatedAt: FIXED_TIME, customized: true, rules, ...overrides };
}

function withConfig(rules, overrides = {}) {
  return new Map([[CONFIG_KEY, JSON.stringify(storedConfig(rules, overrides))]]);
}

function exactRule(overrides = {}) {
  return { id: "fixture-rule", match: "exact", from: COM_SOURCE, to: CUSTOM_TARGET, enabled: true, ...overrides };
}

function legacyProStorage(rules, version = "g1-acq-v7.11-mappings") {
  const storage = withConfig(rules);
  storage.set(SCAN_KEY, JSON.stringify({
    schemaVersion: 1, version, mode: "custom", updatedAt: FIXED_TIME,
    scannedResponses: 4, matchedResponses: 4, nonTextResponses: 0, limit: 300, truncated: false,
    skus: [{ id: TWENTY, count: 4, lastSeen: FIXED_TIME }],
    recentResponses: [{ at: FIXED_TIME, path: "/ai", bodyType: "text", status: "known-skus",
      candidateCount: 1, addedCount: 0, omittedCount: 0 }]
  }));
  storage.set(TEST_KEY, JSON.stringify({
    schemaVersion: 1, version, mode: "custom", updatedAt: FIXED_TIME,
    target: TARGET, targetOrigin: "user-configured", status: "rewritten", hitCount: 1, annualHitCount: 0,
    mappingRevision: "a".repeat(48), mappingUpdatedAt: FIXED_TIME, mappingStatus: "custom",
    matchedFrom: [{ id: TWENTY, to: TR_PRO_TARGET, count: 1, fallback: false }]
  }));
  return storage;
}

function assertISO(value) {
  assert.match(value, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
  assert.equal(new Date(value).toISOString(), value);
}

function assertStored(storage, expectedRules, customized = true) {
  const value = record(storage, CONFIG_KEY);
  assert.deepEqual(Object.keys(value).sort(), ["schemaVersion", "revision", "updatedAt", "customized", "rules"].sort());
  assert.equal(value.schemaVersion, 1);
  assert.equal(value.customized, customized);
  assert.match(value.revision, /^[a-f0-9]{48}$/);
  assertISO(value.updatedAt);
  assert.deepEqual(value.rules, expectedRules);
  for (const rule of value.rules) assert.deepEqual(Object.keys(rule).sort(), ["id", "match", "from", "to", "enabled"].sort());
  return value;
}

function assertRejected(result, status, before) {
  assert.equal(result.payload.response.status, status);
  assert.equal(header(result.payload.response, "Location"), undefined);
  assert.deepEqual(result.writes, []);
  if (before) assert.deepEqual([...result.storage], before);
}

function assertNoScript(response) {
  assert(!/<(?:script|iframe|img|object|embed)\b/i.test(response.body));
  for (const tag of response.body.matchAll(/<[a-z][a-z0-9-]*\b([^>]*)>/gi)) {
    const attrs = attributes(tag[1]);
    assert(!Object.keys(attrs).some(name => /^on[a-z]+$/i.test(name)), "le HTML ne doit contenir aucun gestionnaire d’événement intégré");
    for (const name of ["src", "href", "action"]) if (attrs[name]) assert(!/^javascript:/i.test(attrs[name]));
  }
  const csp = header(response, "Content-Security-Policy");
  const directives = new Map(csp.split(";").map(value => value.trim().split(/\s+/)).filter(parts => parts[0]).map(([name, ...values]) => [name, values]));
  assert.deepEqual(directives.get("default-src"), ["'none'"]);
  assert.deepEqual(directives.get("style-src"), ["'unsafe-inline'"]);
  assert.deepEqual(directives.get("base-uri"), ["'none'"]);
  assert.deepEqual(directives.get("frame-ancestors"), ["'none'"]);
  assert.deepEqual(directives.get("form-action"), [ROOT]);
}

function presetById(id) {
  const preset = PRESETS.find(entry => entry.id === id);
  assert(preset, "modèle inconnu dans les données de test : " + id);
  return preset;
}

function presetSection(html) {
  const section = [...html.matchAll(/<section\b([^>]*)>([\s\S]*?)<\/section\s*>/gi)]
    .find(match => attributes(match[1]).id === "mapping-presets");
  assert(section, "le rapport doit afficher une section mapping-presets");
  return section[2];
}

function presetCardText(html, id) {
  const text = decodeHTML(presetSection(html).replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ");
  const preset = presetById(id);
  const start = text.indexOf(preset.title);
  assert(start >= 0, "titre de modèle absent : " + id);
  const next = PRESETS.map(entry => text.indexOf(entry.title, start + preset.title.length)).filter(index => index >= 0);
  return text.slice(start, next.length ? Math.min(...next) : text.length);
}

function assertPresetExecution(html, id, expected, sourceCounts = []) {
  const card = presetCardText(html, id);
  if (typeof expected === "string") {
    assert(card.includes(expected), id + " doit afficher " + expected);
    assert(!card.includes("Dernière réponse : remplacements pour ce modèle :"), id + " ne doit pas afficher un ancien total");
    assert(!/:\s*\d+\s*fois/.test(card), id + " ne doit pas afficher d’anciens compteurs de source");
    return;
  }
  assert(card.includes("Dernière réponse : remplacements pour ce modèle : " + expected + " fois."), id + " total=" + expected);
  assert(!card.includes("Ce modèle n’est pas appliqué aux règles actuelles."));
  assert(!card.includes("En attente d’une nouvelle réponse utilisant la configuration actuelle."));
  assert.equal(sourceCounts.length, presetById(id).rules.length, "vérifier chaque source, y compris les compteurs à zéro");
  for (const [from, count] of sourceCounts) {
    const escaped = from.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    assert.match(card, new RegExp(escaped + "\\s*:\\s*" + count + "\\s*fois(?:\\s|.|$)"), id + " source=" + from);
  }
}

function executionRecord(config, matchedFrom, overrides = {}) {
  return {
    schemaVersion: 1, version: VERSION, mode: config.mode, updatedAt: FIXED_TIME,
    status: matchedFrom.length ? "rewritten" : "no-match",
    target: config.target, targetOrigin: config.targetOrigin,
    mappingRevision: config.revision, mappingUpdatedAt: config.updatedAt, mappingStatus: config.status,
    hitCount: matchedFrom.reduce((sum, row) => sum + row.count, 0),
    annualHitCount: matchedFrom.filter(row => row.id.startsWith("g1.ios.2tb.")).reduce((sum, row) => sum + row.count, 0),
    matchedFrom, ...overrides
  };
}

function withoutIds(rules) {
  return rules.map(({ match, from, to, enabled }) => ({ match, from, to, enabled }));
}

function assertPresetRules(config, preset) {
  for (const rule of preset.rules) {
    const matches = config.rules.filter(saved => saved.match === rule.match && saved.from === rule.from);
    assert.equal(matches.length, 1, preset.id + " doit fusionner chaque source une seule fois");
    assert.deepEqual(withoutIds(matches), [rule]);
    assert.match(matches[0].id, /^[a-z][a-z0-9-]{0,39}$/);
  }
}

function engineHarness(options = {}) {
  const storage = options.storage || new Map();
  const reads = [];
  const writes = [];
  const store = {};
  if (options.readAvailable !== false) store.read = key => {
    reads.push(key);
    return options.read ? options.read(key, storage, { reads, writes }) : storage.get(key) || null;
  };
  if (options.writeAvailable !== false) store.write = (value, key) => {
    writes.push({ key, value });
    if (options.write) return options.write(value, key, storage, { reads, writes });
    storage.set(key, value);
    return true;
  };
  const context = vm.createContext({ store: options.storageAvailable === false ? null : store });
  if (options.random) {
    context.Math = Object.create(Math);
    context.Math.random = options.random;
  }
  const source = fs.readFileSync(path.join(root, "lib/mapping-config.js"), "utf8");
  new vm.Script(source + "\nvar engine = createG1MappingConfig(store);", { filename: "lib/mapping-config.js" })
    .runInContext(context, { timeout: 2000 });
  return {
    storage, reads, writes,
    invoke(method, ...args) {
      context.method = method;
      context.args = args;
      return vm.runInContext("engine[method].apply(engine, args)", context, { timeout: 2000 });
    }
  };
}

function plain(value) {
  return JSON.parse(JSON.stringify(value));
}

for (const variant of VARIANTS) {
  const test = (name, fn) => nodeTest(variant.script + " éditeur de correspondances :" + name, fn);

  test("les réglages neufs ou vides exposent les formulaires natifs par défaut et le JSON en lecture seule", () => {
    for (const storage of [new Map(), new Map([[CONFIG_KEY, ""]])]) {
      const before = [...storage];
      const page = htmlPage(variant, storage);
      assert.deepEqual(page.writes, []);
      assert.match(page.payload.response.body, /Gestion des SKU Google One/);
      assert.equal(header(page.payload.response, "X-G1-Report-Version"), REPORT_VERSION);
      assert.equal(header(page.payload.response, "Cache-Control"), "no-store");
      assertNoScript(page.payload.response);
      const { data, reads } = exported(variant, storage);
      assert.deepEqual(new Set(reads), new Set([CONFIG_KEY, SCAN_KEY, TEST_KEY]));
      assert.equal(data.reportVersion, REPORT_VERSION);
      assert.equal(data.configuredMode, "discount75");
      assert.equal(data.configuredTarget, TARGET);
      assert.deepEqual(data.mappingConfig, {
        status: "default", revision: DEFAULT_REVISION, updatedAt: "", mode: "discount75", customized: false,
        rules: DEFAULT_RULES, target: TARGET, targetOrigin: "user-specified", error: "", limit: 30
      });
      for (const rule of DEFAULT_RULES) {
        const form = formFor(page.payload.response.body, "upsert", rule.id);
        assert.equal(form.fields.revision, DEFAULT_REVISION);
        assert.equal(form.fields.match, rule.match);
        assert.equal(form.fields.from, rule.from);
        assert.equal(form.fields.to, rule.to);
        assert.equal(form.fields.enabled, "1");
        assert(form.controls.some(control => control.name === "enabled" && control.type === "checkbox" && control.value === "1"));
        for (const field of ["from", "to"]) assertNativeSkuValue(form, field, rule[field]);
        const remove = formFor(page.payload.response.body, "delete", rule.id);
        const button = remove.buttons.find(button => button.name === "action" && button.value === "delete") || remove.buttons[0];
        assert(button && "formnovalidate" in button);
      }
      const add = formFor(page.payload.response.body, "upsert", "");
      assert.equal(add.fields.revision, DEFAULT_REVISION);
      assert.equal(add.fields.from, "");
      assert.equal(add.fields.to, "");
      assert.equal(formFor(page.payload.response.body, "reset").fields.revision, DEFAULT_REVISION);
      for (const form of forms(page.payload.response.body).filter(form => form.attrs.method.toLowerCase() === "post")) {
        const permitted = new Set(form.actions.has("preset") ? ["action", "revision", "preset"] :
          ["action", "revision", "id", "match", "from", "to", "enabled"]);
        for (const name of Object.keys(form.fields)) assert(permitted.has(name), "champ inattendu : " + name);
      }
      assert.deepEqual([...storage], before);
    }
  });

  test("les identifiants collectés alimentent les suggestions et liens de préremplissage sans enregistrer les réglages", () => {
    const storage = new Map();
    run(variant.script, { storage, url: ORIGIN + "/plans", body: JSON.stringify([SOURCE, COM_SOURCE, TWENTY]) });
    const before = [...storage];
    const page = htmlPage(variant, storage);
    const html = page.payload.response.body;
    const lists = [...html.matchAll(/<datalist\b([^>]*)>([\s\S]*?)<\/datalist\s*>/gi)];
    assert(lists.length > 0);
    const values = new Set(lists.flatMap(list => [...list[2].matchAll(/<option\b([^>]*)>/gi)].map(option => attributes(option[1]).value)));
    const ids = new Set(lists.map(list => attributes(list[1]).id));
    assert(formFor(html, "upsert", "").controls.some(control => control.name === "from" && ids.has(control.list)));
    const links = [...html.matchAll(/<a\b([^>]*)>/gi)].map(link => attributes(link[1]).href).filter(Boolean).map(href => new URL(href, ROOT));
    for (const id of [SOURCE, COM_SOURCE, TWENTY]) {
      assert(values.has(id));
      const link = links.find(url => url.origin + url.pathname === ROOT && [...url.searchParams.values()].includes(id));
      assert(link, "chaque SKU collecté doit avoir un lien de préremplissage de source");
      const prefilled = htmlPage(variant, storage, { url: link.href });
      assert.equal(formFor(prefilled.payload.response.body, "upsert", "").fields.from, id);
      assert.deepEqual(prefilled.writes, []);
    }
    assert.deepEqual([...storage], before);
    assert.equal(storage.has(CONFIG_KEY), false);
  });

  test("ajout, modification, désactivation, suppression et rétablissement natifs enregistrent uniquement la configuration puis changent la réponse suivante", () => {
    const storage = new Map();
    run(variant.script, { storage, body: SOURCE });
    const oldScan = storage.get(SCAN_KEY);
    const oldTest = storage.get(TEST_KEY);
    const added = change(variant, storage, "upsert", "", {
      match: "exact", from: "  " + COM_SOURCE + "  ", to: "  " + CUSTOM_TARGET + "  ", enabled: "1"
    });
    assert.equal(added.config.status, "custom");
    assert.equal(added.config.mode, "custom");
    assert.equal(added.config.customized, true);
    assert.equal(added.config.target, TARGET);
    assert.equal(added.config.targetOrigin, "user-configured");
    const addedRule = added.config.rules.find(rule => !DEFAULT_RULES.some(prior => prior.id === rule.id));
    assert(addedRule);
    assert.match(addedRule.id, /^rule-[a-f0-9]{16}$/);
    assert.deepEqual(addedRule, { id: addedRule.id, match: "exact", from: COM_SOURCE, to: CUSTOM_TARGET, enabled: true });
    const firstStored = assertStored(storage, [...DEFAULT_RULES, addedRule]);
    assert.equal(added.config.revision, firstStored.revision);
    assert.equal(added.config.updatedAt, firstStored.updatedAt);
    assert.equal(storage.get(SCAN_KEY), oldScan);
    assert.equal(storage.get(TEST_KEY), oldTest);
    let data = exported(variant, storage).data;
    assert.equal(data.configuredMode, "custom");
    assert.equal(data.scan.mode, "discount75");
    assert.equal(data.test.mode, "discount75");
    assert.equal(data.test.mappingRevision, DEFAULT_REVISION);

    const rewritten = run(variant.script, { storage, body: JSON.stringify([SOURCE, COM_SOURCE, COM_SOURCE]) });
    assert.deepEqual(JSON.parse(rewritten.payload.body), [TARGET, CUSTOM_TARGET, CUSTOM_TARGET]);
    assert.equal(rewritten.reads.filter(key => key === CONFIG_KEY).length, 1);
    assert.deepEqual(rewritten.writes.map(write => write.key), [SCAN_KEY, TEST_KEY]);
    const current = record(storage, TEST_KEY);
    assert.equal(current.version, VERSION);
    assert.equal(current.mode, "custom");
    assert.equal(current.mappingStatus, "custom");
    assert.equal(current.mappingRevision, firstStored.revision);
    assert.equal(current.mappingUpdatedAt, firstStored.updatedAt);
    assert.equal(current.target, TARGET);
    assert.equal(current.targetOrigin, "user-configured");
    assert.equal(current.hitCount, 3);
    assert.equal(current.annualHitCount, 1);
    assert(current.matchedFrom.every(row => row.fallback === false));
    assert.equal(current.matchedFrom.find(row => row.id === COM_SOURCE).to, CUSTOM_TARGET);
    assert.equal(record(storage, SCAN_KEY).mode, "custom");
    assert(!record(storage, SCAN_KEY).skus.some(row => row.id === CUSTOM_TARGET));
    assert(rewritten.logs.some(line => line.includes("mappingStatus=custom") && line.includes(firstStored.revision)));
    data = exported(variant, storage).data;
    assert.equal(data.test.mappingRevision, current.mappingRevision);
    assert.equal(data.test.mappingUpdatedAt, current.mappingUpdatedAt);
    assert.equal(data.test.mappingStatus, "custom");
    assert.equal(data.test.matchedFrom.find(row => row.id === COM_SOURCE).to, CUSTOM_TARGET);
    assert.equal(data.test.targetOrigin, "user-configured");
    const currentHTML = htmlPage(variant, storage).payload.response.body;
    assert(currentHTML.includes("Correspondances manuelles"));
    assert(currentHTML.includes(CUSTOM_TARGET));

    const history = [storage.get(SCAN_KEY), storage.get(TEST_KEY)];
    const edited = change(variant, storage, "upsert", addedRule.id, { to: NEXT_TARGET });
    assert.equal(edited.config.rules.length, 4);
    assert.equal(edited.config.rules.find(rule => rule.id === addedRule.id).to, NEXT_TARGET);
    assert.notEqual(edited.config.revision, firstStored.revision);
    assert.deepEqual([storage.get(SCAN_KEY), storage.get(TEST_KEY)], history);
    assert.equal(run(variant.script, { storage, body: COM_SOURCE }).payload.body, NEXT_TARGET);

    const disabled = change(variant, storage, "upsert", addedRule.id, { enabled: undefined });
    assert.equal(disabled.config.rules.find(rule => rule.id === addedRule.id).enabled, false);
    assert.notEqual(disabled.config.revision, edited.config.revision);
    const unchanged = run(variant.script, { storage, body: COM_SOURCE });
    assert.deepEqual(unchanged.payload, {});
    assert.equal(record(storage, TEST_KEY).status, "no-match");
    assert.equal(record(storage, TEST_KEY).mode, "custom");

    const deleted = change(variant, storage, "delete", addedRule.id, { match: "bad", from: "<invalid>", to: "<invalid>", enabled: "invalid" });
    assert.deepEqual(deleted.config.rules, DEFAULT_RULES);
    assert.equal(deleted.config.mode, "custom");
    assert.equal(deleted.config.customized, true);
    assertStored(storage, DEFAULT_RULES);
    const reset = change(variant, storage, "reset");
    const restored = assertStored(storage, [], false);
    assert.equal(reset.config.status, "default");
    assert.equal(reset.config.mode, "discount75");
    assert.equal(reset.config.revision, restored.revision);
    assert.notEqual(reset.config.revision, DEFAULT_REVISION);
    assert.deepEqual(reset.config.rules, DEFAULT_RULES);
    assert.equal(reset.config.targetOrigin, "user-specified");
    assert.equal(run(variant.script, { storage, body: SOURCE }).payload.body, TARGET);
  });

  test("désactiver toutes les règles conserve le mode custom et laisse les réponses inchangées", () => {
    const storage = new Map();
    for (const rule of DEFAULT_RULES) change(variant, storage, "upsert", rule.id, { enabled: undefined });
    const config = exported(variant, storage).data.mappingConfig;
    assert.equal(config.status, "custom");
    assert.equal(config.target, "");
    assert.equal(config.targetOrigin, "");
    assert(config.rules.every(rule => rule.enabled === false));
    assertStored(storage, DEFAULT_RULES.map(rule => ({ ...rule, enabled: false })));
    const result = run(variant.script, { storage, body: JSON.stringify([SOURCE, TWENTY, THIRTY]) });
    assert.deepEqual(result.payload, {});
    assert.equal(record(storage, TEST_KEY).mode, "custom");
    assert.equal(record(storage, TEST_KEY).status, "no-match");
    assert.equal(record(storage, TEST_KEY).hitCount, 0);
    assert.equal(record(storage, TEST_KEY).target, "");
  });

  test("supprimer toutes les règles par défaut conserve une liste explicitement vide jusqu’au rétablissement", () => {
    const storage = new Map();
    for (const rule of DEFAULT_RULES) change(variant, storage, "delete", rule.id);
    const empty = assertStored(storage, []);
    const config = exported(variant, storage).data.mappingConfig;
    assert.equal(config.mode, "custom");
    assert.equal(config.customized, true);
    assert.deepEqual(config.rules, []);
    assert.equal(config.target, "");
    assert.equal(config.targetOrigin, "");
    const result = run(variant.script, { storage, body: SOURCE + " " + TWENTY + " " + THIRTY });
    assert.deepEqual(result.payload, {});
    assert.equal(record(storage, TEST_KEY).mappingRevision, empty.revision);
    assert.equal(record(storage, TEST_KEY).status, "no-match");
    change(variant, storage, "reset");
    assertStored(storage, [], false);
    const restored = run(variant.script, { storage, body: JSON.stringify([SOURCE, TWENTY, THIRTY]) });
    assert.deepEqual(JSON.parse(restored.payload.body), DEFAULT_RULES.map(rule => rule.to));
  });

  test("les règles exactes priment, le plus long préfixe actif gagne et les remplacements restent en un seul passage", () => {
    const rules = [
      { id: "broad", match: "prefix", from: "g1.ios.", to: "g1.fixture.broad", enabled: true },
      { id: "two-tb", match: "prefix", from: "g1.ios.2tb.", to: CUSTOM_TARGET, enabled: true },
      exactRule({ id: "exact", from: SOURCE, to: "g1.fixture.exact" }),
      exactRule({ id: "disabled-exact", from: OTHER_SOURCE, to: "g1.fixture.disabled", enabled: false }),
      { id: "disabled-prefix", match: "prefix", from: "g1.ios.2tb.deep.", to: "g1.fixture.disabled", enabled: false },
      { id: "com-prefix", match: "prefix", from: "com.google.one.family.", to: "g1.fixture.com", enabled: true },
      exactRule({ id: "next-pass", from: "g1.fixture.exact", to: "g1.fixture.chained" })
    ];
    const values = [SOURCE, OTHER_SOURCE, "g1.ios.2tb.deep.member", TWENTY, "com.google.one.family.member", "g1.fixture.exact", "com.google.one.family."];
    for (const order of [rules, [...rules].reverse()]) {
      const storage = withConfig(order);
      const result = run(variant.script, { storage, body: JSON.stringify(values) });
      assert.deepEqual(JSON.parse(result.payload.body), ["g1.fixture.exact", CUSTOM_TARGET, CUSTOM_TARGET, "g1.fixture.broad", "g1.fixture.com", "g1.fixture.chained", "com.google.one.family."]);
      const saved = record(storage, TEST_KEY);
      assert.equal(saved.hitCount, 6);
      assert.equal(saved.annualHitCount, 3);
      assert.equal(saved.target, CUSTOM_TARGET);
      assert.equal(saved.targetOrigin, "user-configured");
      assert.equal(saved.mappingRevision, "a".repeat(48));
      assert.equal(saved.matchedFrom.find(row => row.id === SOURCE).to, "g1.fixture.exact");
      assert.equal(saved.matchedFrom.find(row => row.id === OTHER_SOURCE).to, CUSTOM_TARGET);
      assert(saved.matchedFrom.every(row => row.fallback === false));
      assert(!result.logs.some(line => line.includes("fallback=")));
      assert.deepEqual(record(storage, SCAN_KEY).skus.map(row => row.id), [...values].sort());
      const data = exported(variant, storage).data;
      assert.equal(data.configuredTarget, CUSTOM_TARGET);
      assert.equal(data.test.matchedFrom.find(row => row.id === SOURCE).to, "g1.fixture.exact");
    }
  });

  test("les règles personnalisées respectent les identifiants complets, les deux espaces de noms et la limite d’URL ai avec paramètres", () => {
    const rules = [exactRule({ from: SOURCE, to: CUSTOM_TARGET }), exactRule({ id: "com-exact", from: COM_SOURCE, to: NEXT_TARGET })];
    const untouched = [SOURCE + ".extra", COM_SOURCE + "_extra", COM_SOURCE + "-extra", SOURCE + ".", COM_SOURCE + "."];
    for (const id of [SOURCE, COM_SOURCE]) for (const before of ["x.", "prefix", "person@", "%", "-", "_"]) untouched.push(before + id);
    const storage = withConfig(rules);
    const result = run(variant.script, { storage, body: JSON.stringify([SOURCE, COM_SOURCE, ...untouched]) });
    assert.deepEqual(JSON.parse(result.payload.body), [CUSTOM_TARGET, NEXT_TARGET, ...untouched]);
    assert.equal(record(storage, TEST_KEY).annualHitCount, 1);
    assert.equal(record(storage, TEST_KEY).target, "", "une exception 2 To exacte n’est pas la cible du préfixe");
    const historical = storage.get(TEST_KEY);
    for (const url of [ORIGIN + "/ai", ORIGIN + "/ai/other?x=1", ORIGIN + "/plans?x=1", ORIGIN + ".evil/ai?x=1", "http://one.google.com/ai?x=1", ROOT, ROOT + "?format=json"]) {
      const next = run(variant.script, { storage, url, body: SOURCE + " " + COM_SOURCE });
      assert.deepEqual(next.payload, {});
      assert.equal(storage.get(TEST_KEY), historical);
      assert(!next.writes.some(write => write.key === CONFIG_KEY));
    }
    const prefixOnly = withConfig([{ id: "only-prefix", match: "prefix", from: "g1.fixture.only.", to: TARGET, enabled: true }]);
    assert.deepEqual(run(variant.script, { storage: prefixOnly, body: "g1.fixture.only." }).payload, {});
    assert.equal(run(variant.script, { storage: prefixOnly, body: "g1.fixture.only.member" }).payload.body, TARGET);
  });

  test("les exceptions 2 To exactes gardent une cible générale vide dans les données actuelles, le HTML et le JSON", () => {
    for (const rules of [
      [exactRule({ from: SOURCE })],
      [exactRule({ from: SOURCE }), { ...DEFAULT_RULES[0], enabled: false }]
    ]) {
      const storage = withConfig(rules);
      const result = run(variant.script, { storage, body: SOURCE });
      assert.equal(result.payload.body, CUSTOM_TARGET);
      const saved = record(storage, TEST_KEY);
      assert.equal(saved.mappingRevision, "a".repeat(48));
      assert.equal(saved.target, "");
      assert.equal(saved.targetOrigin, "");
      assert.equal(saved.annualHitCount, 1);
      assert.equal(saved.matchedFrom[0].to, CUSTOM_TARGET);
      const data = exported(variant, storage).data;
      assert.equal(data.configuredTarget, "");
      assert.equal(data.mappingConfig.target, "");
      assert.equal(data.test.target, "");
      assert.equal(data.test.targetOrigin, "");
      assert.equal(data.test.mappingRevision, saved.mappingRevision);
      assert.equal(data.test.matchedFrom[0].to, CUSTOM_TARGET);
      const html = htmlPage(variant, storage).payload.response.body;
      assert(html.includes(CUSTOM_TARGET + "</code></td>"));
      assert(!html.includes("Cible 2 To de cette exécution :<code>" + CUSTOM_TARGET + "</code>"));
      assert.equal(storage.get(TEST_KEY), JSON.stringify(saved));
    }
  });

  test("une seule lecture de configuration régit la collecte, la réécriture et les métadonnées de révision", () => {
    const initial = storedConfig([exactRule({ from: SOURCE })]);
    const later = storedConfig([exactRule({ from: SOURCE, to: NEXT_TARGET })], { revision: "b".repeat(48) });
    const storage = new Map([[CONFIG_KEY, JSON.stringify(initial)]]);
    let configReads = 0;
    const result = run(variant.script, {
      storage, body: SOURCE,
      read(key, current) {
        if (key === CONFIG_KEY) return JSON.stringify(++configReads === 1 ? initial : later);
        return current.get(key) || null;
      }
    });
    assert.equal(configReads, 1);
    assert.equal(result.payload.body, CUSTOM_TARGET);
    assert.equal(record(storage, SCAN_KEY).mode, "custom");
    assert.equal(record(storage, TEST_KEY).mappingRevision, initial.revision);
    assert.equal(record(storage, TEST_KEY).mappingUpdatedAt, initial.updatedAt);
    assert.equal(storage.get(CONFIG_KEY), JSON.stringify(initial));
  });

  test("trente règles sont acceptées, une trente et unième est refusée et les règles existantes restent modifiables", () => {
    const rules = Array.from({ length: 29 }, (_, index) => exactRule({ id: "fixture-" + index, from: "g1.fixture.source_" + index }));
    const storage = withConfig(rules);
    const thirtieth = change(variant, storage, "upsert", "", { match: "exact", from: "g1.fixture.source_29", to: NEXT_TARGET, enabled: "1" });
    assert.equal(thirtieth.config.rules.length, 30);
    const before = [...storage];
    const form = formFor(thirtieth.html, "upsert", "");
    assert.equal(form.disabled, true);
    // Contourner le contrôle natif désactivé pour tester la validation serveur de référence.
    const rejected = post(variant, storage, new URLSearchParams({
      action: "upsert", revision: thirtieth.config.revision, id: "", match: "exact",
      from: "g1.fixture.source_30", to: TARGET, enabled: "1"
    }).toString());
    assertRejected(rejected, 400, before);
    assert.equal(formFor(rejected.payload.response.body, "upsert", "").fields.from, "g1.fixture.source_30");
    const edited = change(variant, storage, "upsert", "fixture-0", { to: NEXT_TARGET });
    assert.equal(edited.config.rules.length, 30);
    assert.equal(edited.config.rules[0].id, "fixture-0");
    assert.equal(edited.config.rules[0].to, NEXT_TARGET);
    assert.equal(run(variant.script, { storage, body: "g1.fixture.source_0" }).payload.body, NEXT_TARGET);
  });

  test("les doublons de type et source sont refusés même si la règle existante est désactivée", () => {
    for (const enabled of [true, false]) {
      const storage = withConfig([exactRule({ enabled })]);
      const before = [...storage];
      const form = formFor(htmlPage(variant, storage).payload.response.body, "upsert", "");
      const result = submit(variant, storage, form, "upsert", { match: "exact", from: COM_SOURCE, to: NEXT_TARGET, enabled: "1" });
      assertRejected(result, 400, before);
      const retained = formFor(result.payload.response.body, "upsert", "");
      assert.equal(retained.fields.from, COM_SOURCE);
      assert.equal(retained.fields.to, NEXT_TARGET);
    }
  });

  test("la validation du formulaire impose les formats de SKU, types de correspondance, identifiants et valeurs de case reconnus", () => {
    const base = { match: "exact", from: COM_SOURCE, to: CUSTOM_TARGET, enabled: "1" };
    const invalid = [
      { from: "" }, { to: "" }, { from: "g1." }, { from: "com.google.one." }, { to: "g1." },
      { from: "g1.fixture." }, { to: "com.google.one.fixture." }, { from: "G1.fixture" }, { to: "other.fixture" },
      { from: "g1.fixture space" }, { to: "g1.fixture/part" }, { from: "g1.fixture?query=1" }, { to: "g1.fixture#part" },
      { from: "g1.fixture\u0000tail" }, { to: "g1.\u5546\u54c1" }, { to: COM_SOURCE },
      { from: "g1." + "a".repeat(161) }, { to: "com.google.one." + "b".repeat(161) },
      { match: "prefix", from: "g1.fixture" }, { match: "prefix", from: "g1." },
      { match: "prefix", from: "com.google.one." }, { match: "prefix", from: "g1." + "a".repeat(160) + "." },
      { match: "Prefix" }, { match: "regex" }, { match: "" },
      { id: "_bad" }, { id: "Uppercase" }, { id: "a".repeat(41) }, { id: "__proto__" },
      { id: "supplied-new-id" }, { enabled: "0" }, { enabled: "true" }, { enabled: "2" }
    ];
    for (const fields of invalid) {
      const storage = new Map();
      const form = formFor(htmlPage(variant, storage).payload.response.body, "upsert", "");
      const result = submit(variant, storage, form, "upsert", { ...base, ...fields });
      assertRejected(result, 400, []);
    }
    for (const id of ["", "_bad", "a".repeat(41), "constructor", "../default-2tb"]) {
      const storage = new Map();
      const form = formFor(htmlPage(variant, storage).payload.response.body, "delete", "default-2tb");
      assertRejected(submit(variant, storage, form, "delete", { id }), 400, []);
    }
  });

  test("la limite de suffixe à 160 caractères fonctionne dans les trois espaces de noms pour les sources exactes et préfixes", () => {
    for (const namespace of ["g1.", "com.google.one.", GEMINI_NAMESPACE]) {
      for (const match of ["exact", "prefix"]) {
        const from = namespace + "a".repeat(match === "prefix" ? 159 : 160) + (match === "prefix" ? "." : "");
        const to = (namespace === "g1." ? "com.google.one." : "g1.") + "b".repeat(160);
        const storage = new Map();
        const added = change(variant, storage, "upsert", "", { match, from, to, enabled: "1" });
        assert(added.config.rules.some(rule => rule.match === match && rule.from === from && rule.to === to));
        if (match === "exact") assert.equal(run(variant.script, { storage, body: from }).payload.body, to);
      }
    }
  });

  test("les sources et cibles Gemini exactes de 178 caractères sont conservées dans POST natif, exécution, JSON et HTML", () => {
    const from = GEMINI_NAMESPACE + "s".repeat(160);
    const to = GEMINI_NAMESPACE + "t".repeat(160);
    assert.equal(from.length, 178);
    assert.equal(to.length, 178);
    const storage = withConfig([]);
    const form = formFor(htmlPage(variant, storage).payload.response.body, "upsert", "");
    assertNativeSkuValue(form, "from", from);
    assertNativeSkuValue(form, "to", to);
    const html = assertRedirect(variant, submit(variant, storage, form, "upsert", { match: "exact", from, to, enabled: "1" }), "saved");
    const saved = record(storage, CONFIG_KEY);
    assert.equal(saved.rules.length, 1);
    assert.deepEqual(saved.rules[0], exactRule({ id: saved.rules[0].id, from, to }));
    const edit = formFor(html, "upsert", saved.rules[0].id);
    assert.equal(edit.fields.from, from);
    assert.equal(edit.fields.to, to);
    assertNativeSkuValue(edit, "from", from);
    assertNativeSkuValue(edit, "to", to);
    const body = JSON.stringify({ products: [from, from, to], price: "178.00", cycle: "fixture-cycle" });
    const runtime = run(variant.script, { storage, body });
    assert.equal(runtime.payload.body, JSON.stringify({ products: [to, to, to], price: "178.00", cycle: "fixture-cycle" }));
    const data = exported(variant, storage).data;
    assert.deepEqual(data.mappingConfig.rules, saved.rules);
    assert.equal(data.test.version, VERSION);
    assert.equal(data.test.mappingRevision, saved.revision);
    assert.equal(data.test.hitCount, 2);
    assert.deepEqual(data.test.matchedFrom, [{ id: from, to, count: 2, fallback: false }]);
    assert.deepEqual(data.scan.skus.map(row => [row.id, row.count]), [[from, 2], [to, 1]].sort());
    const rendered = htmlPage(variant, storage).payload.response.body;
    assert.equal(formFor(rendered, "upsert", saved.rules[0].id).fields.from, from);
    assert.equal(formFor(rendered, "upsert", saved.rules[0].id).fields.to, to);
    assert(rendered.includes("<code>" + from + "</code>"));
    assert(rendered.includes("<code>" + to + "</code>"));
    assert.equal(storage.get(CONFIG_KEY), JSON.stringify(saved));
  });

  test("le préfixe Gemini et la cible de 178 caractères conservent leurs valeurs natives complètes et reconnaissent un identifiant entier en limite", () => {
    const from = GEMINI_NAMESPACE + "p".repeat(158) + ".";
    const source = from + "x";
    const to = GEMINI_NAMESPACE + "t".repeat(160);
    assert.equal(source.length, 178);
    const storage = withConfig([]);
    const form = formFor(htmlPage(variant, storage).payload.response.body, "upsert", "");
    assertNativeSkuValue(form, "from", from);
    assertNativeSkuValue(form, "to", to);
    const html = assertRedirect(variant, submit(variant, storage, form, "upsert", { match: "prefix", from, to, enabled: "1" }), "saved");
    const saved = record(storage, CONFIG_KEY);
    const edit = formFor(html, "upsert", saved.rules[0].id);
    assert.equal(edit.fields.match, "prefix");
    assert.equal(edit.fields.from, from);
    assert.equal(edit.fields.to, to);
    assertNativeSkuValue(edit, "from", from);
    assertNativeSkuValue(edit, "to", to);
    const runtime = run(variant.script, { storage, body: JSON.stringify([source, from, source + "x"]) });
    assert.deepEqual(JSON.parse(runtime.payload.body), [to, from, source + "x"]);
    const data = exported(variant, storage).data;
    assert.deepEqual(data.mappingConfig.rules, saved.rules);
    assert.deepEqual(data.test.matchedFrom, [{ id: source, to, count: 1, fallback: false }]);
    assert.equal(data.test.mappingRevision, saved.revision);
    assert(data.scan.skus.some(row => row.id === source));
    const rendered = htmlPage(variant, storage).payload.response.body;
    assert.equal(formFor(rendered, "upsert", saved.rules[0].id).fields.from, from);
    assert.equal(formFor(rendered, "upsert", saved.rules[0].id).fields.to, to);
    assert(rendered.includes("<code>" + source + "</code>"));
    assert(rendered.includes("<code>" + to + "</code>"));
  });

  test("le préfixe Gemini complet de 178 caractères est conservé ; son extension à suffixe de 161 caractères ne correspond pas", () => {
    const from = GEMINI_NAMESPACE + "p".repeat(159) + ".";
    const to = GEMINI_NAMESPACE + "t".repeat(160);
    assert.equal(from.length, 178);
    const storage = withConfig([]);
    const form = formFor(htmlPage(variant, storage).payload.response.body, "upsert", "");
    assertNativeSkuValue(form, "from", from);
    assertNativeSkuValue(form, "to", to);
    const html = assertRedirect(variant, submit(variant, storage, form, "upsert", { match: "prefix", from, to, enabled: "1" }), "saved");
    const saved = record(storage, CONFIG_KEY);
    assert.equal(formFor(html, "upsert", saved.rules[0].id).fields.from, from);
    assert.equal(formFor(html, "upsert", saved.rules[0].id).fields.to, to);
    assert.deepEqual(exported(variant, storage).data.mappingConfig.rules, saved.rules);
    const runtime = run(variant.script, { storage, body: JSON.stringify([from, from + "x"]) });
    assert.deepEqual(runtime.payload, {});
    const data = exported(variant, storage).data;
    assert.equal(data.test.status, "no-match");
    assert.deepEqual(data.test.matchedFrom, []);
    assert.deepEqual(data.mappingConfig.rules, saved.rules);
    assert.equal(formFor(htmlPage(variant, storage).payload.response.body, "upsert", saved.rules[0].id).fields.from, from);
  });

  test("un suffixe Gemini de 161 caractères est refusé par les motifs natifs et le POST de référence sans changer configuration ni historique", () => {
    const tooLong = GEMINI_NAMESPACE + "s".repeat(161);
    const prefixTooLong = GEMINI_NAMESPACE + "p".repeat(160) + ".";
    assert.equal(tooLong.length, 179);
    assert.equal(prefixTooLong.length, 179);
    const storage = legacyProStorage(DEFAULT_RULES);
    const before = [...storage];
    const form = formFor(htmlPage(variant, storage).payload.response.body, "upsert", "");
    const base = { match: "exact", from: COM_SOURCE, to: CUSTOM_TARGET, enabled: "1" };
    for (const [field, fields] of [
      ["from", { from: tooLong }], ["to", { to: tooLong }],
      ["from", { match: "prefix", from: prefixTooLong }]
    ]) {
      const { control, pattern } = nativeSkuControl(form, field);
      assert(fields[field].length > Number(control.maxlength));
      assert.equal(pattern.test(fields[field]), false, field + " doit refuser un suffixe de 161 caractères indépendamment de maxlength");
      // Contourner la validation native pour tester aussi les limites du POST.
      const rejected = submit(variant, storage, form, "upsert", { ...base, ...fields });
      assertRejected(rejected, 400, before);
      const draft = formFor(rejected.payload.response.body, "upsert", "");
      assert.equal(draft.fields[field], fields[field], "les valeurs d’un formulaire en échec restent complètes pour correction");
    }
    assert.deepEqual(exported(variant, storage).data.mappingConfig.rules, DEFAULT_RULES);
    assert.deepEqual([...storage], before);
  });

  test("deux formulaires ouverts refusent un enregistrement périmé et affichent les dernières révision et valeurs", () => {
    const storage = new Map();
    const first = formFor(htmlPage(variant, storage).payload.response.body, "upsert", "");
    const second = formFor(htmlPage(variant, storage).payload.response.body, "upsert", "default-2tb");
    assert.equal(first.fields.revision, second.fields.revision);
    assertRedirect(variant, submit(variant, storage, first, "upsert", { match: "exact", from: COM_SOURCE, to: CUSTOM_TARGET, enabled: "1" }), "saved");
    const before = [...storage];
    const stale = submit(variant, storage, second, "upsert", { to: NEXT_TARGET });
    assertRejected(stale, 409, before);
    const latest = formFor(stale.payload.response.body, "upsert", "default-2tb");
    assert.equal(latest.fields.to, TARGET);
    assert.equal(latest.fields.revision, record(storage, CONFIG_KEY).revision);
    assert.notEqual(latest.fields.revision, second.fields.revision);
    assert.equal(exported(variant, storage).data.mappingConfig.rules.find(rule => rule.id === "default-2tb").to, TARGET);
    const fresh = formFor(htmlPage(variant, storage).payload.response.body, "upsert", "default-2tb");
    for (const revision of [undefined, "", DEFAULT_REVISION, "not-a-revision"]) {
      assertRejected(submit(variant, storage, fresh, "upsert", { revision, to: NEXT_TARGET }), 409, before);
    }
  });

  test("les formulaires périmés de suppression et rétablissement ne peuvent écraser un enregistrement intervenu entre-temps", () => {
    const storage = new Map();
    const html = htmlPage(variant, storage).payload.response.body;
    const remove = formFor(html, "delete", "default-20tb");
    const reset = formFor(html, "reset");
    change(variant, storage, "upsert", "default-2tb", { to: CUSTOM_TARGET });
    const before = [...storage];
    assertRejected(submit(variant, storage, remove, "delete"), 409, before);
    assertRejected(submit(variant, storage, reset, "reset"), 409, before);
    assert.equal(exported(variant, storage).data.mappingConfig.target, CUSTOM_TARGET);
  });

  test("l’enregistrement relit la configuration et détecte un changement après la première lecture du contrôleur", () => {
    const storage = withConfig([exactRule()]);
    const form = formFor(htmlPage(variant, storage).payload.response.body, "upsert", "fixture-rule");
    const concurrent = storedConfig([exactRule({ to: NEXT_TARGET })], { revision: "b".repeat(48) });
    let configReads = 0;
    const result = submit(variant, storage, form, "upsert", { to: TARGET }, {
      read(key, current) {
        if (key === CONFIG_KEY && ++configReads === 2) current.set(CONFIG_KEY, JSON.stringify(concurrent));
        return current.get(key) || null;
      }
    });
    assertRejected(result, 409, [[CONFIG_KEY, JSON.stringify(concurrent)]]);
    assert(configReads >= 2);
    const latest = formFor(result.payload.response.body, "upsert", "fixture-rule");
    assert.equal(latest.fields.revision, concurrent.revision);
    assert.equal(latest.fields.to, NEXT_TARGET);
  });

  test("POST accepte uniquement Origin exact et le contexte same-origin avec noms d’en-têtes insensibles à la casse", () => {
    const invalidOrigins = [undefined, "", "null", "https://example.test", "https://one.google.com.evil", "http://one.google.com", ORIGIN + "/", ORIGIN + ":443", ORIGIN + " " ];
    for (const origin of invalidOrigins) {
      const storage = new Map();
      const form = formFor(htmlPage(variant, storage).payload.response.body, "reset");
      const headers = { "Content-Type": FORM_HEADERS["Content-Type"] };
      if (origin !== undefined) headers.Origin = origin;
      assertRejected(submit(variant, storage, form, "reset", {}, { headers }), 403, []);
    }
    for (const site of ["cross-site", "same-site", "none", "", "null"]) {
      const storage = new Map();
      const form = formFor(htmlPage(variant, storage).payload.response.body, "reset");
      assertRejected(submit(variant, storage, form, "reset", {}, { headers: { ...FORM_HEADERS, "Sec-Fetch-Site": site } }), 403, []);
    }
    for (const headers of [
      { origin: ORIGIN, "content-type": "application/x-www-form-urlencoded" },
      { oRiGiN: ORIGIN, "CoNtEnT-TyPe": "application/x-www-form-urlencoded; charset=UTF-8", "sEc-FeTcH-sItE": "same-origin" }
    ]) {
      const storage = new Map();
      const form = formFor(htmlPage(variant, storage).payload.response.body, "reset");
      assertRedirect(variant, submit(variant, storage, form, "reset", {}, { headers }), "reset");
    }
  });

  test("le contrôleur lit uniquement les trois en-têtes autorisés, jamais les cookies ni l’authentification", () => {
    const storage = new Map();
    const headers = { ...FORM_HEADERS, "Sec-Fetch-Site": "same-origin" };
    const touched = [];
    for (const key of ["Cookie", "Authorization", "X-Private-Fixture"]) Object.defineProperty(headers, key, {
      enumerable: true,
      get() { touched.push(key); throw new Error("private-header-fixture"); }
    });
    const form = formFor(htmlPage(variant, storage).payload.response.body, "reset");
    const result = submit(variant, storage, form, "reset", {}, { headers });
    assertRedirect(variant, result, "reset");
    assert.deepEqual(touched, []);
    assert(!JSON.stringify([...storage]).includes("private-header-fixture"));
    assert(!result.logs.some(line => line.includes("private-header-fixture")));
  });

  test("type de contenu, limites du corps et décodage strict refusent les requêtes avant toute persistance", () => {
    const body = new URLSearchParams({ action: "reset", revision: DEFAULT_REVISION }).toString();
    for (const contentType of [undefined, "", "application/json", "text/plain", "multipart/form-data; boundary=fixture", "application/x-www-form-urlencodedx"]) {
      const headers = { Origin: ORIGIN };
      if (contentType !== undefined) headers["Content-Type"] = contentType;
      assertRejected(post(variant, new Map(), body, { headers }), 415, []);
    }
    for (const invalidBody of [undefined, null, 42, {}, "", "action=reset&revision=%", "action=reset&revision=%GG", "action=reset&revision=%E0%A4%A", "action=reset&revision=%C0%AF", "action=reset&revision=%ED%A0%80", "act%GGion=reset&revision=" + DEFAULT_REVISION]) {
      assertRejected(post(variant, new Map(), invalidBody), 400, []);
    }
    assertRejected(post(variant, new Map(), body + "&from=" + "a".repeat(20 * 1024)), 413, []);
    assertRejected(post(variant, new Map(), body + "&from=" + "\u4e2d".repeat(7000)), 413, []);
    assertRejected(post(variant, new Map(), body + "&from=\ud800"), 400, []);
  });

  test("les paramètres d’action dupliqués, inconnus ou invalides ne changent ni réglages ni historique", () => {
    const base = new URLSearchParams({ action: "upsert", revision: DEFAULT_REVISION, id: "", match: "exact", from: COM_SOURCE, to: CUSTOM_TARGET, enabled: "1" }).toString();
    for (const suffix of ["&action=reset", "&revision=" + DEFAULT_REVISION, "&id=default-2tb", "&from=" + SOURCE, "&fr%6Fm=" + SOURCE, "&enabled=1", "&unknown=1", "&__proto__=fixture", "&constructor=fixture", "&token=fixture"]) {
      assertRejected(post(variant, new Map(), base + suffix), 400, []);
    }
    for (const action of [undefined, "", "clear", "constructor", "UPSERT", "remove"]) {
      const fields = { revision: DEFAULT_REVISION };
      if (action !== undefined) fields.action = action;
      assertRejected(post(variant, new Map(), new URLSearchParams(fields).toString()), 400, []);
    }
    const storage = new Map([[SCAN_KEY, "fixture-scan"], [TEST_KEY, "fixture-test"]]);
    const before = [...storage];
    assertRejected(post(variant, storage, "action=clear&revision=" + DEFAULT_REVISION, { url: ROOT + "?clear=1" }), 400, before);
  });

  test("paramètres action en GET, export JSON et méthodes non prises en charge n’enregistrent jamais la configuration", () => {
    const storage = withConfig([exactRule()]);
    const before = [...storage];
    for (const action of ["upsert", "delete", "reset"]) {
      const fields = new URLSearchParams({ action, revision: "a".repeat(48), id: "fixture-rule", match: "exact", from: COM_SOURCE, to: NEXT_TARGET, enabled: "1" });
      for (const suffix of ["", "&format=json"]) {
        const result = run(variant.report, { storage, url: ROOT + "?" + fields + suffix, method: "GET", headers: FORM_HEADERS, requestBody: fields.toString() });
        assert([200, 405].includes(result.payload.response.status));
        assert.deepEqual(result.writes, []);
        assert.deepEqual([...storage], before);
      }
    }
    for (const method of ["HEAD", "PUT", "PATCH", "DELETE"]) {
      const result = post(variant, storage, "action=reset&revision=" + "a".repeat(48), { method });
      assert.deepEqual(result.writes, []);
      assert.deepEqual([...storage], before);
    }
    for (const url of [ROOT + "-other", ROOT + "/other", "https://example.test/g1-sku-report"]) {
      const result = post(variant, storage, "action=reset&revision=" + "a".repeat(48), { url });
      assert.deepEqual(result.payload, {});
      assert.deepEqual(result.reads, []);
      assert.deepEqual(result.writes, []);
    }
  });

  test("les saisies invalides restent échappées en HTML sans script, avec la CSP exacte des formulaires", () => {
    const storage = new Map();
    const draft = {
      match: "exact", from: 'g1.fixture.<img src=x onerror="draft-marker">&\'',
      to: 'com.google.one.fixture.\"><script>draft-marker</script>&\'', enabled: undefined
    };
    const form = formFor(htmlPage(variant, storage).payload.response.body, "upsert", "");
    const result = submit(variant, storage, form, "upsert", draft);
    assertRejected(result, 400, []);
    assertNoScript(result.payload.response);
    const retained = formFor(result.payload.response.body, "upsert", "");
    assert.equal(retained.fields.from, draft.from);
    assert.equal(retained.fields.to, draft.to);
    assert.equal(retained.fields.enabled, undefined);
    assert(!result.payload.response.body.includes(draft.from));
    assert(!result.payload.response.body.includes(draft.to));
    const data = exported(variant, storage).data;
    assert.equal(data.mappingConfig.status, "default");
    assert.deepEqual(data.mappingConfig.rules, DEFAULT_RULES);
  });

  test("les configurations par défaut stockées conservent révision et heure en dérivant les règles intégrées", () => {
    const storage = withConfig([], { customized: false, extra: "private-config-extension" });
    const before = [...storage];
    const data = exported(variant, storage).data;
    assert.equal(data.mappingConfig.status, "default");
    assert.equal(data.mappingConfig.revision, "a".repeat(48));
    assert.equal(data.mappingConfig.updatedAt, FIXED_TIME);
    assert.equal(data.mappingConfig.mode, "discount75");
    assert.equal(data.mappingConfig.targetOrigin, "user-specified");
    assert.deepEqual(data.mappingConfig.rules, DEFAULT_RULES);
    assert(!JSON.stringify(data).includes("private-config-extension"));
    assert.deepEqual([...storage], before);
    const result = run(variant.script, { storage, body: SOURCE });
    assert.equal(result.payload.body, TARGET);
    assert.equal(record(storage, TEST_KEY).mappingRevision, "a".repeat(48));
    assert.equal(record(storage, TEST_KEY).mappingUpdatedAt, FIXED_TIME);
    assert.equal(record(storage, TEST_KEY).mappingStatus, "default");
    assert.equal(storage.get(CONFIG_KEY), before[0][1]);
  });

  test("les enregistrements et règles mal formés restent invalides sans repli par défaut ni réparation automatique", () => {
    const badRecords = [
      "private-invalid-json", "null", "[]", "42", "\"private-invalid-string\"",
      JSON.stringify(storedConfig([], { schemaVersion: 2 })),
      JSON.stringify(storedConfig([], { schemaVersion: "1" })),
      JSON.stringify(storedConfig([], { revision: "private-invalid-revision" })),
      JSON.stringify(storedConfig([], { revision: "A".repeat(48) })),
      JSON.stringify(storedConfig([], { updatedAt: "2026-02-30T00:00:00.000Z" })),
      JSON.stringify(storedConfig([], { updatedAt: "2026-11-23T07:40:06Z" })),
      JSON.stringify(storedConfig([], { updatedAt: "2026-11-23T15:40:06.325+08:00" })),
      JSON.stringify(storedConfig([], { customized: "true" })),
      JSON.stringify(storedConfig([], { customized: undefined })),
      JSON.stringify(storedConfig(undefined)), JSON.stringify(storedConfig({})), JSON.stringify(storedConfig(null)),
      JSON.stringify(storedConfig(DEFAULT_RULES, { customized: false }))
    ];
    const invalidRules = [
      [null], [42], [[]], [{}],
      [exactRule({ id: "_bad" })], [exactRule({ id: "a".repeat(41) })], [exactRule({ id: 42 })],
      [exactRule({ match: "Prefix" })], [exactRule({ match: null })],
      [exactRule({ from: 42 })], [exactRule({ to: {} })], [exactRule({ enabled: "true" })], [exactRule({ enabled: undefined })],
      [exactRule({ extra: "private-rule-extension" })],
      [exactRule({ from: "g1.fixture." })], [exactRule({ to: "com.google.one.fixture." })],
      [exactRule({ from: "g1." })], [exactRule({ to: "other.fixture" })],
      [exactRule({ from: "g1." + "a".repeat(161) })],
      [exactRule({ match: "prefix", from: "g1.fixture" })],
      [exactRule({ match: "prefix", from: "g1." })],
      [exactRule({ match: "prefix", from: "com.google.one." })],
      [exactRule({ from: CUSTOM_TARGET })],
      [exactRule(), exactRule({ from: SOURCE })],
      [exactRule({ enabled: false }), exactRule({ id: "second-rule", to: NEXT_TARGET })],
      Array.from({ length: 31 }, (_, index) => exactRule({ id: "fixture-" + index, from: "g1.fixture." + index }))
    ];
    badRecords.push(...invalidRules.map(rules => JSON.stringify(storedConfig(rules))));
    for (const raw of badRecords) {
      const storage = new Map([[CONFIG_KEY, raw]]);
      const { data } = exported(variant, storage);
      const config = data.mappingConfig;
      assert.equal(config.status, "invalid", raw);
      assert.equal(config.revision, "invalid");
      assert.equal(config.mode, "");
      assert.deepEqual(config.rules, []);
      assert.equal(config.target, "");
      assert.equal(config.targetOrigin, "");
      assert.equal(typeof config.error, "string");
      assert(config.error.length > 0);
      assert(!config.error.includes("private-"));
      assert.equal(storage.get(CONFIG_KEY), raw);
      const result = run(variant.script, { storage, body: SOURCE + " " + COM_SOURCE });
      assert.deepEqual(result.payload, {});
      const saved = record(storage, TEST_KEY);
      assert.equal(saved.status, "config-error");
      assert.equal(saved.mappingStatus, "invalid");
      assert.equal(saved.mappingRevision, "invalid");
      assert.equal(saved.mode, "");
      assert.equal(saved.hitCount, 0);
      assert.deepEqual(saved.matchedFrom, []);
      assert.equal(storage.get(CONFIG_KEY), raw);
      assert(!result.writes.some(write => write.key === CONFIG_KEY));
    }
  });

  test("seul un rétablissement explicite récupère une configuration corrompue", () => {
    const storage = new Map([[CONFIG_KEY, "private-corrupt-settings"]]);
    const page = htmlPage(variant, storage);
    const reset = formFor(page.payload.response.body, "reset");
    assert.equal(reset.fields.revision, "invalid");
    for (const action of ["upsert", "delete"]) {
      const body = new URLSearchParams({ action, revision: "invalid", id: action === "delete" ? "default-2tb" : "", match: "exact", from: COM_SOURCE, to: CUSTOM_TARGET, enabled: "1" }).toString();
      const rejected = post(variant, storage, body);
      assert([400, 409].includes(rejected.payload.response.status));
      assertRejected(rejected, rejected.payload.response.status, [[CONFIG_KEY, "private-corrupt-settings"]]);
    }
    assertRedirect(variant, submit(variant, storage, reset, "reset"), "reset");
    assertStored(storage, [], false);
    assert.equal(exported(variant, storage).data.mappingConfig.mode, "discount75");
    assert.equal(run(variant.script, { storage, body: SOURCE }).payload.body, TARGET);
  });

  test("une lecture indisponible préserve la réponse et indique config-error si l’écriture du diagnostic fonctionne encore", () => {
    const faults = [
      { storageAvailable: false },
      { readAvailable: false },
      { read(key, storage) { if (key === CONFIG_KEY) throw new Error("private-read-fixture"); return storage.get(key) || null; } }
    ];
    for (const fault of faults) {
      const storage = withConfig([exactRule({ from: SOURCE })]);
      const original = storage.get(CONFIG_KEY);
      const data = exported(variant, storage, fault).data;
      assert.equal(data.mappingConfig.status, "unavailable");
      assert.equal(data.mappingConfig.revision, "unavailable");
      assert.equal(data.mappingConfig.mode, "");
      assert.deepEqual(data.mappingConfig.rules, []);
      assert(!data.mappingConfig.error.includes("private-read-fixture"));
      const result = run(variant.script, { storage, body: SOURCE, ...fault });
      assert.deepEqual(result.payload, {});
      assert(!result.writes.some(write => write.key === CONFIG_KEY));
      if (fault.storageAvailable !== false) {
        const saved = record(storage, TEST_KEY);
        assert.equal(saved.status, "config-error");
        assert.equal(saved.mappingStatus, "unavailable");
        assert.equal(saved.mappingRevision, "unavailable");
        assert.equal(saved.hitCount, 0);
      }
      assert.equal(storage.get(CONFIG_KEY), original);
      const save = post(variant, storage, "action=reset&revision=unavailable", fault);
      assertRejected(save, 503);
      assert(!save.payload.response.body.includes("private-read-fixture"));
    }
  });

  test("écritures fausses, en exception ou absentes et relectures échouées renvoient 503 sans annoncer d’enregistrement", () => {
    const faults = [
      { writeAvailable: false },
      { write() { return false; } },
      { write() { throw new Error("private-write-fixture"); } },
      { write() { return true; } },
      { read(key, storage, calls) { if (key === CONFIG_KEY && calls.writes.length) throw new Error("private-readback-fixture"); return storage.get(key) || null; } },
      { read(key, storage, calls) { if (key === CONFIG_KEY && calls.writes.length) return JSON.stringify(storedConfig([], { revision: "b".repeat(48) })); return storage.get(key) || null; } },
      { read(key, storage, calls) {
        if (key === CONFIG_KEY && calls.writes.length) {
          const changed = record(storage, CONFIG_KEY);
          changed.rules[0].to = TARGET;
          return JSON.stringify(changed);
        }
        return storage.get(key) || null;
      } }
    ];
    for (const fault of faults) {
      const storage = withConfig([exactRule()]);
      storage.set(SCAN_KEY, "fixture-history-scan");
      storage.set(TEST_KEY, "fixture-history-test");
      const before = storage.get(CONFIG_KEY);
      const form = formFor(htmlPage(variant, storage).payload.response.body, "upsert", "fixture-rule");
      const result = submit(variant, storage, form, "upsert", { to: NEXT_TARGET }, fault);
      assert.equal(result.payload.response.status, 503);
      assert.equal(header(result.payload.response, "Location"), undefined);
      const draft = forms(result.payload.response.body).find(form => form.fields.from === COM_SOURCE && form.fields.to === NEXT_TARGET);
      assert(draft, "un échec de persistance doit conserver les valeurs tentées de la ligne existante");
      assert.equal(draft.fields.match, "exact");
      assert.equal(draft.fields.enabled, "1");
      assert(result.writes.every(write => write.key === CONFIG_KEY));
      assert.equal(storage.get(SCAN_KEY), "fixture-history-scan");
      assert.equal(storage.get(TEST_KEY), "fixture-history-test");
      assert(!result.payload.response.body.includes("private-write-fixture"));
      assert(!result.payload.response.body.includes("private-readback-fixture"));
      if (!fault.read) assert.equal(storage.get(CONFIG_KEY), before);
    }
  });

  test("les écritures de collecte et d’exécution restent indépendantes et n’écrivent jamais les correspondances", () => {
    for (const failedKey of [SCAN_KEY, TEST_KEY]) {
      for (const throws of [false, true]) {
        const storage = withConfig([exactRule({ from: SOURCE })]);
        const mappingBefore = storage.get(CONFIG_KEY);
        const result = run(variant.script, {
          storage, body: SOURCE,
          write(value, key, current) {
            if (key === failedKey) {
              if (throws) throw new Error("fixture-record-write");
              return false;
            }
            current.set(key, value);
            return true;
          }
        });
        assert.equal(result.payload.body, CUSTOM_TARGET);
        assert.deepEqual(result.writes.map(write => write.key), [SCAN_KEY, TEST_KEY]);
        assert.equal(storage.has(failedKey), false);
        assert.equal(storage.has(failedKey === SCAN_KEY ? TEST_KEY : SCAN_KEY), true);
        assert.equal(storage.get(CONFIG_KEY), mappingBefore);
      }
    }
  });

  test("effacer l’historique conserve les réglages sans changer la réécriture suivante", () => {
    const storage = withConfig([exactRule({ from: SOURCE })]);
    storage.set("other-tool", "fixture-untouched");
    run(variant.script, { storage, body: SOURCE });
    const configBefore = storage.get(CONFIG_KEY);
    const beforeExport = [...storage];
    const readonly = exported(variant, storage, { url: ROOT + "?format=json&clear=1" });
    assert.equal(readonly.data.scan.skus.length, 1);
    assert.equal(readonly.data.test.matchedFrom.length, 1);
    assert.deepEqual([...storage], beforeExport);
    const result = htmlPage(variant, storage, { url: ROOT + "?clear=1" });
    assert.deepEqual(result.writes.map(write => write.key), [SCAN_KEY, TEST_KEY]);
    assert.equal(storage.get(CONFIG_KEY), configBefore);
    assert.equal(storage.get("other-tool"), "fixture-untouched");
    const data = exported(variant, storage).data;
    assert.equal(data.configuredMode, "custom");
    assert.equal(data.mappingConfig.revision, "a".repeat(48));
    assert.deepEqual(data.scan.skus, []);
    assert.deepEqual(data.test.matchedFrom, []);
    assert.equal(data.test.mappingRevision, "");
    assert.equal(data.test.mappingUpdatedAt, "");
    assert.equal(data.test.mappingStatus, "");
    assert.equal(run(variant.script, { storage, body: SOURCE }).payload.body, CUSTOM_TARGET);
  });

  test("modes, cibles et métadonnées de révision enregistrés restent historiques après modification de configuration", () => {
    const labels = {
      trial: "Ultra : essai gratuit d’un mois prioritaire (ancien mode)",
      discount: "Ultra : 3 mois à −90 % prioritaires (ancien mode)",
      discount75: "Ultra : 3 mois à −75 % (25 % à payer)",
      custom: "Correspondances manuelles"
    };
    for (const mode of Object.keys(labels)) {
      const storage = withConfig(DEFAULT_RULES.map(rule => rule.id === "default-2tb" ? { ...rule, to: CUSTOM_TARGET } : rule));
      const scan = { schemaVersion: 1, version: "g1-acq-fixture-history", mode, skus: [{ id: SOURCE, count: 2, lastSeen: FIXED_TIME }] };
      const test = {
        schemaVersion: 1, version: "g1-acq-fixture-history", mode, target: mode === "custom" ? CUSTOM_TARGET : TARGET,
        targetOrigin: mode === "custom" ? "user-configured" : "user-specified", updatedAt: FIXED_TIME,
        hitCount: 2, annualHitCount: 2, status: "rewritten", mappingRevision: "b".repeat(48), mappingUpdatedAt: FIXED_TIME,
        mappingStatus: mode === "custom" ? "custom" : "default",
        matchedFrom: [{ id: SOURCE, to: mode === "custom" ? CUSTOM_TARGET : TARGET, count: 2, fallback: false }]
      };
      storage.set(SCAN_KEY, JSON.stringify(scan));
      storage.set(TEST_KEY, JSON.stringify(test));
      const before = [storage.get(SCAN_KEY), storage.get(TEST_KEY)];
      change(variant, storage, "upsert", "default-2tb", { to: NEXT_TARGET });
      const data = exported(variant, storage).data;
      assert.equal(data.configuredMode, "custom");
      assert.equal(data.configuredTarget, NEXT_TARGET);
      assert.equal(data.scan.mode, mode);
      assert.equal(data.test.mode, mode);
      assert.equal(data.test.target, test.target);
      assert.equal(data.test.targetOrigin, test.targetOrigin);
      assert.equal(data.test.mappingRevision, test.mappingRevision);
      assert.equal(data.test.mappingUpdatedAt, test.mappingUpdatedAt);
      assert.equal(data.test.mappingStatus, test.mappingStatus);
      assert.deepEqual(data.test.matchedFrom, test.matchedFrom);
      assert(htmlPage(variant, storage).payload.response.body.includes(labels[mode]));
      assert.deepEqual([storage.get(SCAN_KEY), storage.get(TEST_KEY)], before);
    }
  });

  test("les cartes de modèles exposent descriptions ordonnées, cibles exactes, champs natifs et suggestions", () => {
    const storage = new Map();
    const page = htmlPage(variant, storage);
    const html = page.payload.response.body;
    const section = presetSection(html);
    assert(section.includes("Modèles de correspondances prédéfinis"));
    assert(html.indexOf(section) < html.indexOf(formFor(html, "upsert", "default-2tb").html));
    assertNoScript(page.payload.response);
    const presetForms = forms(section).filter(form => form.actions.has("preset"));
    assert.deepEqual(presetForms.map(form => form.fields.preset), PRESETS.map(preset => preset.id));
    const lists = [...html.matchAll(/<datalist\b[^>]*>([\s\S]*?)<\/datalist\s*>/gi)];
    const candidates = new Set(lists.flatMap(list => [...list[1].matchAll(/<option\b([^>]*)>/gi)]
      .map(option => attributes(option[1]).value)));
    for (const preset of PRESETS) {
      const form = formFor(html, "preset", preset.id);
      assert(form.controls.some(control => control.type === "hidden" && control.name === "preset" && control.value === preset.id));
      assert.equal(form.fields.revision, DEFAULT_REVISION);
      const submitted = new URLSearchParams(formBody(form, "preset"));
      assert.deepEqual([...submitted.keys()].sort(), ["action", "preset", "revision"]);
      assert.equal(submitted.get("preset"), preset.id);
      assert(form.html.includes("Appliquer le modèle"));
      const card = presetCardText(html, preset.id);
      assert(card.includes(preset.description));
      for (const rule of preset.rules) {
        assert(card.includes(rule.from));
        assert(card.includes(rule.to));
        assert(card.includes(rule.match === "exact" ? "SKU complet" : "Préfixe"));
        assert(candidates.has(rule.to), "la cible du modèle doit figurer dans les suggestions");
      }
      assert.equal(card.includes("Règles actuelles conformes"), ["ultra-75p", "pro-12months-90p"].includes(preset.id));
    }
    assert(!section.includes("1month_eft"));
    assert(!section.includes("3months_ip_90p"));
    assert(!html.includes("La dernière exécution a utilisé la configuration actuelle"));
    assert.deepEqual(page.writes, []);
    assert.equal(storage.size, 0, "afficher des valeurs intégrées conformes ne constitue pas un enregistrement");
  });

  for (const preset of PRESETS) {
    test("le modèle natif " + preset.id + " enregistre une clé, redirige en lecture seule et régit la réponse suivante", () => {
      const storage = withConfig([]);
      run(variant.script, { storage, body: JSON.stringify([SOURCE, TWENTY, THIRTY]) });
      const history = [storage.get(SCAN_KEY), storage.get(TEST_KEY)];
      const original = exported(variant, storage).data;
      const page = htmlPage(variant, storage);
      const form = formFor(page.payload.response.body, "preset", preset.id);
      const result = submit(variant, storage, form, "preset");
      const html = assertRedirect(variant, result, "preset");
      assert(html.includes("Le modèle a été enregistré sur cet appareil"));
      assert.match(html, /La prochaine réponse[^<]*utilisera/);
      assert(presetCardText(html, preset.id).includes("Règles actuelles conformes"));
      assert(html.includes("En attente de la prochaine réponse d’une page d’offres utilisant la configuration actuelle"));
      assert(!html.includes("La dernière exécution a utilisé la configuration actuelle"));
      const current = exported(variant, storage).data;
      assert.deepEqual(Object.keys(current).sort(), Object.keys(original).sort());
      assert.equal(current.configuredMode, "custom");
      assert.equal(current.mappingConfig.status, "custom");
      assert.equal(current.mappingConfig.customized, true);
      assert.equal(current.mappingConfig.rules.length, preset.rules.length);
      assert.deepEqual(withoutIds(current.mappingConfig.rules), preset.rules);
      assertPresetRules(current.mappingConfig, preset);
      const saved = assertStored(storage, current.mappingConfig.rules);
      assert.notEqual(saved.revision, form.fields.revision);
      assert.deepEqual([storage.get(SCAN_KEY), storage.get(TEST_KEY)], history);
      assert.deepEqual(current.scan, original.scan);
      assert.deepEqual(current.test, original.test);
      const values = [PRO_MONTHLY, AI_MONTHLY, SOURCE, OTHER_SOURCE, TWENTY, THIRTY, COM_SOURCE];
      const expected = values.map(id => {
        const match = preset.rules.find(rule => rule.match === "exact" ? id === rule.from : id.startsWith(rule.from));
        return match ? match.to : id;
      });
      const body = JSON.stringify({ products: values, price: "2949.99", currency: "TRY", period: "fixture-period", renewAt: FIXED_TIME });
      const runtime = run(variant.script, { storage, body });
      assert.equal(runtime.payload.body, JSON.stringify({ products: expected, price: "2949.99", currency: "TRY", period: "fixture-period", renewAt: FIXED_TIME }));
      assert.deepEqual(runtime.writes.map(write => write.key), [SCAN_KEY, TEST_KEY]);
      assert.equal(storage.get(CONFIG_KEY), JSON.stringify(saved));
      const data = exported(variant, storage).data;
      assert.equal(data.reportVersion, REPORT_VERSION);
      assert.equal(data.scan.version, VERSION);
      assert.equal(data.test.version, VERSION);
      assert.equal(data.test.mappingRevision, saved.revision);
      assert.equal(data.test.mappingUpdatedAt, saved.updatedAt);
      assert.equal(data.test.mappingStatus, "custom");
      assert.equal(data.test.mode, "custom");
      assert.equal(data.test.hitCount, expected.filter((value, index) => value !== values[index]).length);
      assert.equal(data.test.annualHitCount, preset.id === "pro-1yuan" ? 1 : preset.id === "pro-12months-90p" ? 3 : 0);
      assert(data.test.matchedFrom.every(row => row.fallback === false));
      assert.deepEqual(data.test.matchedFrom.map(row => [row.id, row.to]).sort(),
        values.flatMap((id, index) => id === expected[index] ? [] : [[id, expected[index]]]).sort());
      assert.deepEqual(data.scan.skus.map(row => row.id), [...values].sort());
      assert(!JSON.stringify(data).includes("fixture-period"));
      const executed = htmlPage(variant, storage).payload.response.body;
      assert(executed.includes("La dernière exécution a utilisé la configuration actuelle"));
      assert(presetCardText(executed, preset.id).includes("Règles actuelles conformes"));
    });
  }

  test("Pro et TR20 coexistent dans les deux ordres ; Ultra75p et Pro12 ne changent que leurs propres sources", () => {
    const twenty75 = DEFAULT_RULES[1].to;
    const thirty75 = DEFAULT_RULES[2].to;
    const sequences = [
      [
        { id: "pro-1yuan", pro: true, twenty: twenty75 },
        { id: "tr-ultra-20tb", pro: true, twenty: TURKEY_TWENTY_TARGET },
        { id: "ultra-75p", pro: true, twenty: twenty75 },
        { id: "pro-1yuan", pro: true, twenty: twenty75 }
      ],
      [
        { id: "tr-ultra-20tb", pro: false, twenty: TURKEY_TWENTY_TARGET },
        { id: "pro-1yuan", pro: true, twenty: TURKEY_TWENTY_TARGET },
        { id: "pro-12months-90p", pro: true, twenty: TURKEY_TWENTY_TARGET }
      ]
    ];
    for (const sequence of sequences) {
      const storage = new Map();
      run(variant.script, { storage, body: JSON.stringify([SOURCE, TWENTY, THIRTY]) });
      let previousRevision = DEFAULT_REVISION;
      let previousRules = DEFAULT_RULES;
      for (const step of sequence) {
        const history = [storage.get(SCAN_KEY), storage.get(TEST_KEY)];
        const changed = change(variant, storage, "preset", step.id);
        assertPresetRules(changed.config, presetById(step.id));
        assert.deepEqual(changed.config.rules.slice(0, 3), [DEFAULT_RULES[0], { ...DEFAULT_RULES[1], to: step.twenty }, DEFAULT_RULES[2]]);
        assert.deepEqual(changed.config.rules.slice(0, previousRules.length).map(rule => rule.id), previousRules.map(rule => rule.id));
        assert.equal(changed.config.rules.length, step.pro ? 5 : 3);
        if (step.pro) assertPresetRules(changed.config, presetById("pro-1yuan"));
        assert.notEqual(changed.config.revision, previousRevision);
        assert.deepEqual([storage.get(SCAN_KEY), storage.get(TEST_KEY)], history);
        assert(changed.html.includes("En attente de la prochaine réponse d’une page d’offres utilisant la configuration actuelle"));
        assert(!changed.html.includes("La dernière exécution a utilisé la configuration actuelle"));
        const badges = {
          "pro-1yuan": step.pro,
          "tr-ultra-20tb": step.twenty === TURKEY_TWENTY_TARGET,
          "tr-ultra-30tb": false,
          "ultra-75p": step.twenty === twenty75,
          "pro-12months-90p": true
        };
        for (const [id, matches] of Object.entries(badges)) {
          assert.equal(presetCardText(changed.html, id).includes("Règles actuelles conformes"), matches, step.id + " -> " + id);
        }
        const values = [PRO_MONTHLY, AI_MONTHLY, SOURCE, OTHER_SOURCE, TWENTY, THIRTY];
        const expected = [step.pro ? TR_PRO_TARGET : TARGET, step.pro ? TR_PRO_TARGET : AI_MONTHLY, TARGET, TARGET, step.twenty, thirty75];
        const runtime = run(variant.script, { storage, body: JSON.stringify(values) });
        assert.deepEqual(JSON.parse(runtime.payload.body), expected, "Pro12 conserve les exceptions mensuelles exactes");
        const data = exported(variant, storage).data;
        assert.equal(data.configuredTarget, TARGET);
        assert.equal(data.test.target, TARGET);
        assert.equal(data.test.targetOrigin, "user-configured");
        assert.equal(data.test.version, VERSION);
        assert.equal(data.test.mappingRevision, changed.config.revision);
        assert.equal(data.test.hitCount, step.pro ? 6 : 5);
        assert.equal(data.test.annualHitCount, 3);
        assert.deepEqual(data.test.matchedFrom.map(row => [row.id, row.to]).sort(),
          values.flatMap((id, index) => id === expected[index] ? [] : [[id, expected[index]]]).sort());
        assert(htmlPage(variant, storage).payload.response.body.includes("La dernière exécution a utilisé la configuration actuelle"));
        previousRevision = changed.config.revision;
        previousRules = changed.config.rules;
      }
    }
  });

  test("l’ancienne règle v7.11 20 To vers Gemini reste historique en GET et configurée jusqu’à l’application de Pro", () => {
    const rules = DEFAULT_RULES.map(rule => rule.from === TWENTY ? { ...rule, to: TR_PRO_TARGET } : rule);
    const storage = legacyProStorage(rules);
    const before = [...storage];
    const page = htmlPage(variant, storage);
    const data = exported(variant, storage).data;
    assert.deepEqual(data.mappingConfig.rules, rules);
    assert.equal(data.scan.version, "g1-acq-v7.11-mappings");
    assert.equal(data.test.version, "g1-acq-v7.11-mappings");
    assert.deepEqual(data.test.matchedFrom, [{ id: TWENTY, to: TR_PRO_TARGET, count: 1, fallback: false }]);
    assert(page.payload.response.body.includes("Anciens enregistrements de collecte"));
    assert(page.payload.response.body.includes("La dernière exécution enregistrée provient de <code>g1-acq-v7.11-mappings</code>"));
    assert(!page.payload.response.body.includes("La dernière exécution a utilisé la configuration actuelle"));
    assert(!presetCardText(page.payload.response.body, "pro-1yuan").includes("Règles actuelles conformes"));
    assert.deepEqual(page.writes, []);
    assert.deepEqual([...storage], before);
    const runtime = run(variant.script, { storage, body: JSON.stringify([SOURCE, TWENTY]) });
    assert.deepEqual(JSON.parse(runtime.payload.body), [TARGET, TR_PRO_TARGET]);
    assert.equal(storage.get(CONFIG_KEY), before.find(([key]) => key === CONFIG_KEY)[1]);
    assert.deepEqual(runtime.writes.map(write => write.key), [SCAN_KEY, TEST_KEY]);
    assert.equal(record(storage, TEST_KEY).version, VERSION);
    assert.equal(record(storage, TEST_KEY).matchedFrom.find(row => row.id === TWENTY).to, TR_PRO_TARGET);
    assert.deepEqual(exported(variant, storage).data.mappingConfig.rules, rules);
  });

  test("Pro désactive atomiquement les deux anciennes routes, conserve identifiants et historique ; TR20 réutilise sa ligne", () => {
    for (const twentyEnabled of [true, false]) for (const prefixEnabled of [true, false]) {
      for (const existingSources of [[], [PRO_MONTHLY], [AI_MONTHLY], [AI_MONTHLY, PRO_MONTHLY]]) {
        const legacy = exactRule({ id: "legacy-pro-entry", from: TWENTY, to: TR_PRO_TARGET, enabled: twentyEnabled });
        const prefix = { ...DEFAULT_RULES[0], id: "existing-pro-prefix", to: TR_PRO_TARGET, enabled: prefixEnabled };
        const existing = existingSources.map((from, index) => exactRule({ id: "existing-monthly-" + index, from, to: NEXT_TARGET, enabled: false }));
        const rules = [exactRule({ id: "other-rule", enabled: false }), legacy, DEFAULT_RULES[2], prefix, ...existing];
        const storage = legacyProStorage(rules);
        const history = [storage.get(SCAN_KEY), storage.get(TEST_KEY)];
        const historical = exported(variant, storage).data;
        const initialHTML = htmlPage(variant, storage).payload.response.body;
        assert(!presetCardText(initialHTML, "pro-1yuan").includes("Règles actuelles conformes"));
        const changed = change(variant, storage, "preset", "pro-1yuan");
        assertPresetRules(changed.config, presetById("pro-1yuan"));
        assert.deepEqual(changed.config.rules.slice(0, rules.length).map(rule => rule.id), rules.map(rule => rule.id));
        assert.deepEqual(changed.config.rules.slice(0, 4), [rules[0], { ...legacy, enabled: false }, rules[2], { ...prefix, enabled: false }]);
        assert.equal(changed.config.rules.length, 6);
        for (const prior of existing) {
          assert.deepEqual(changed.config.rules.find(rule => rule.id === prior.id), { ...prior, to: TR_PRO_TARGET, enabled: true });
        }
        assert.deepEqual(withoutIds(changed.config.rules.slice(rules.length)),
          presetById("pro-1yuan").rules.filter(rule => !existingSources.includes(rule.from)));
        assert.deepEqual([storage.get(SCAN_KEY), storage.get(TEST_KEY)], history);
        const afterSave = exported(variant, storage).data;
        assert.deepEqual(afterSave.scan, historical.scan);
        assert.deepEqual(afterSave.test, historical.test);
        assert(presetCardText(changed.html, "pro-1yuan").includes("Règles actuelles conformes"));
        assert(!changed.html.includes("La dernière exécution a utilisé la configuration actuelle"));
        assert(changed.html.includes("La dernière exécution enregistrée provient de <code>g1-acq-v7.11-mappings</code>"));
        const repeated = change(variant, storage, "preset", "pro-1yuan");
        assert.notEqual(repeated.config.revision, changed.config.revision);
        assert.deepEqual(repeated.config.rules, changed.config.rules);
        assert.deepEqual([storage.get(SCAN_KEY), storage.get(TEST_KEY)], history);
        const runtime = run(variant.script, { storage, body: JSON.stringify([PRO_MONTHLY, AI_MONTHLY, SOURCE, TWENTY, THIRTY, COM_SOURCE]) });
        assert.deepEqual(JSON.parse(runtime.payload.body), [TR_PRO_TARGET, TR_PRO_TARGET, SOURCE, TWENTY, DEFAULT_RULES[2].to, COM_SOURCE]);
        const executed = exported(variant, storage).data;
        assert.equal(executed.test.version, VERSION);
        assert.equal(executed.test.mappingRevision, repeated.config.revision);
        assert.equal(executed.test.target, "");
        assert.deepEqual(executed.test.matchedFrom.map(row => [row.id, row.to]).sort(),
          [[PRO_MONTHLY, TR_PRO_TARGET], [AI_MONTHLY, TR_PRO_TARGET], [THIRTY, DEFAULT_RULES[2].to]].sort());
        const currentHTML = htmlPage(variant, storage).payload.response.body;
        assert(currentHTML.includes("La dernière exécution a utilisé la configuration actuelle"));
        assert(!currentHTML.includes("La dernière exécution enregistrée provient de <code>g1-acq-v7.11-mappings</code>"));
        const beforeTR20 = [storage.get(SCAN_KEY), storage.get(TEST_KEY)];
        const turkey = change(variant, storage, "preset", "tr-ultra-20tb");
        assert.deepEqual(turkey.config.rules.map(rule => rule.id), changed.config.rules.map(rule => rule.id));
        assert.deepEqual(turkey.config.rules.find(rule => rule.id === legacy.id), { ...legacy, to: TURKEY_TWENTY_TARGET, enabled: true });
        assertPresetRules(turkey.config, presetById("pro-1yuan"));
        assertPresetRules(turkey.config, presetById("tr-ultra-20tb"));
        assert.deepEqual([storage.get(SCAN_KEY), storage.get(TEST_KEY)], beforeTR20);
        assert(presetCardText(turkey.html, "pro-1yuan").includes("Règles actuelles conformes"));
        assert(presetCardText(turkey.html, "tr-ultra-20tb").includes("Règles actuelles conformes"));
        const combined = run(variant.script, { storage, body: JSON.stringify([PRO_MONTHLY, AI_MONTHLY, TWENTY]) });
        assert.deepEqual(JSON.parse(combined.payload.body), [TR_PRO_TARGET, TR_PRO_TARGET, TURKEY_TWENTY_TARGET]);
        assert.equal(exported(variant, storage).data.test.mappingRevision, turkey.config.revision);
      }
    }
  });

  test("Pro conserve les autres cibles 20 To et préfixes, et les règles Gemini de source ou type différent", () => {
    for (const twentyTarget of [TURKEY_TWENTY_TARGET, DEFAULT_RULES[1].to, NEXT_TARGET]) {
      for (const prefixEnabled of [true, false]) {
        const rules = [
          exactRule({ id: "twenty-manual", from: TWENTY, to: twentyTarget }),
          exactRule({ id: "twenty-prefix", match: "prefix", from: "g1.ios.20tb.", to: TR_PRO_TARGET }),
          exactRule({ id: "twenty-extra", from: TWENTY + ".extra", to: TR_PRO_TARGET }),
          exactRule({ id: "thirty-gemini", from: THIRTY, to: TR_PRO_TARGET }),
          exactRule(),
          { ...DEFAULT_RULES[0], to: CUSTOM_TARGET, enabled: prefixEnabled },
          exactRule({ id: "ordinary-exact", from: "g1.ios.2tb.m.3month_ip_75p", to: TR_PRO_TARGET }),
          exactRule({ id: "other-prefix", match: "prefix", from: "g1.ios.2tb.ai.", to: TR_PRO_TARGET })
        ];
        const storage = legacyProStorage(rules);
        const history = [storage.get(SCAN_KEY), storage.get(TEST_KEY)];
        const changed = change(variant, storage, "preset", "pro-1yuan");
        assert.deepEqual(changed.config.rules.slice(0, rules.length), rules);
        assert.equal(changed.config.rules.length, rules.length + 2);
        assertPresetRules(changed.config, presetById("pro-1yuan"));
        assert(presetCardText(changed.html, "pro-1yuan").includes("Règles actuelles conformes"));
        assert.deepEqual([storage.get(SCAN_KEY), storage.get(TEST_KEY)], history);
        const values = [PRO_MONTHLY, AI_MONTHLY, SOURCE, TWENTY, "g1.ios.20tb.other", TWENTY + ".extra", THIRTY, COM_SOURCE];
        const runtime = run(variant.script, { storage, body: JSON.stringify(values) });
        assert.deepEqual(JSON.parse(runtime.payload.body), [TR_PRO_TARGET, TR_PRO_TARGET, prefixEnabled ? CUSTOM_TARGET : SOURCE,
          twentyTarget, TR_PRO_TARGET, TR_PRO_TARGET, TR_PRO_TARGET, CUSTOM_TARGET]);
        assert.equal(exported(variant, storage).data.test.matchedFrom.find(row => row.id === TWENTY).to, twentyTarget);
      }
    }
  });

  test("la migration Pro remplit la trentième place, actualise à capacité et échoue sans désactivation partielle si pleine", () => {
    for (const scenario of [
      { count: 28, monthly: [], status: 303 },
      { count: 29, monthly: [PRO_MONTHLY], status: 303 },
      { count: 29, monthly: [AI_MONTHLY], status: 303 },
      { count: 30, monthly: [AI_MONTHLY, PRO_MONTHLY], status: 303 },
      { count: 29, monthly: [], status: 400 },
      { count: 30, monthly: [PRO_MONTHLY], status: 400 },
      { count: 30, monthly: [], status: 400 }
    ]) {
      const legacy = exactRule({ id: "legacy-pro-entry", from: TWENTY, to: TR_PRO_TARGET });
      const prefix = { ...DEFAULT_RULES[0], to: TR_PRO_TARGET };
      const base = [legacy, prefix, ...scenario.monthly.map((from, index) =>
        exactRule({ id: "monthly-existing-" + index, from, to: NEXT_TARGET, enabled: false }))];
      const fillers = Array.from({ length: scenario.count - base.length }, (_, index) =>
        exactRule({ id: "filler-" + index, from: "g1.fixture.filler_" + index }));
      const rules = [...base, ...fillers];
      const storage = legacyProStorage(rules);
      const before = [...storage];
      const form = formFor(htmlPage(variant, storage).payload.response.body, "preset", "pro-1yuan");
      const result = submit(variant, storage, form, "preset");
      if (scenario.status === 400) {
        assertRejected(result, 400, before);
        assert.deepEqual(exported(variant, storage).data.mappingConfig.rules, rules);
        assert.equal(formFor(result.payload.response.body, "upsert", legacy.id).fields.enabled, "1");
        assert.equal(formFor(result.payload.response.body, "upsert", prefix.id).fields.enabled, "1");
      } else {
        const html = assertRedirect(variant, result, "preset");
        const config = exported(variant, storage).data.mappingConfig;
        assert.equal(config.rules.length, 30);
        assert.deepEqual(config.rules.slice(0, rules.length).map(rule => rule.id), rules.map(rule => rule.id));
        assert.deepEqual(config.rules[0], { ...legacy, enabled: false });
        assert.deepEqual(config.rules[1], { ...prefix, enabled: false });
        assert.deepEqual(config.rules.slice(base.length, scenario.count), fillers);
        assertPresetRules(config, presetById("pro-1yuan"));
        assert(presetCardText(html, "pro-1yuan").includes("Règles actuelles conformes"));
        assert.deepEqual([storage.get(SCAN_KEY), storage.get(TEST_KEY)], before.slice(1).map(([, value]) => value));
      }
    }
  });

  test("les formulaires Pro périmés et les deux conflits fusion-enregistrement conservent les anciennes routes actives et l’historique sur 409", () => {
    const rules = [{ ...DEFAULT_RULES[0], to: TR_PRO_TARGET }, exactRule({ id: "legacy-pro-entry", from: TWENTY, to: TR_PRO_TARGET }), DEFAULT_RULES[2]];
    const storage = legacyProStorage(rules);
    const old = formFor(htmlPage(variant, storage).payload.response.body, "preset", "pro-1yuan");
    const latest = change(variant, storage, "upsert", "default-30tb", { to: CUSTOM_TARGET });
    const before = [...storage];
    const stale = submit(variant, storage, old, "preset");
    assertRejected(stale, 409, before);
    assert.equal(formFor(stale.payload.response.body, "preset", "pro-1yuan").fields.revision, latest.config.revision);
    assert.equal(formFor(stale.payload.response.body, "upsert", "legacy-pro-entry").fields.enabled, "1");
    assert.equal(formFor(stale.payload.response.body, "upsert", "default-2tb").fields.enabled, "1");
    for (const changedRead of [2, 3]) {
      const racedStorage = legacyProStorage(rules);
      const form = formFor(htmlPage(variant, racedStorage).payload.response.body, "preset", "pro-1yuan");
      const concurrent = storedConfig([...rules, exactRule({ id: "concurrent-rule" })], { revision: "b".repeat(48) });
      const expected = [...racedStorage].map(([key, value]) => [key, key === CONFIG_KEY ? JSON.stringify(concurrent) : value]);
      let configReads = 0;
      const raced = submit(variant, racedStorage, form, "preset", {}, {
        read(key, current) {
          if (key === CONFIG_KEY && ++configReads === changedRead) current.set(key, JSON.stringify(concurrent));
          return current.get(key) || null;
        }
      });
      assertRejected(raced, 409, expected);
      assert(configReads >= changedRead);
      assert.equal(formFor(raced.payload.response.body, "preset", "pro-1yuan").fields.revision, concurrent.revision);
      assert.equal(formFor(raced.payload.response.body, "upsert", "legacy-pro-entry").fields.enabled, "1");
      assert.equal(formFor(raced.payload.response.body, "upsert", "default-2tb").fields.enabled, "1");
      assert.deepEqual(exported(variant, racedStorage).data.mappingConfig.rules, concurrent.rules);
      assert(!presetCardText(raced.payload.response.body, "pro-1yuan").includes("Règles actuelles conformes"));
    }
  });

  test("Pro, Turquie, Ultra 75p et Pro12 restaurent les cibles actuelles sans réactiver les offres historiques", () => {
    const oldTargets = ["g1.2tb.ai.annual", "g1.20tb.1month_eft.acq", "g1.ai.ultra.3months_ip_90p.acq"];
    const rules = DEFAULT_RULES.map((rule, index) => ({ ...rule, to: oldTargets[index], enabled: false }));
    const unrelated = exactRule();
    const storage = withConfig([...rules, unrelated]);
    const expectedById = {
      "pro-1yuan": [TR_PRO_TARGET, TR_PRO_TARGET, SOURCE, TWENTY, THIRTY, CUSTOM_TARGET],
      "tr-ultra-20tb": [TR_PRO_TARGET, TR_PRO_TARGET, SOURCE, TURKEY_TWENTY_TARGET, THIRTY, CUSTOM_TARGET],
      "tr-ultra-30tb": [TR_PRO_TARGET, TR_PRO_TARGET, SOURCE, TURKEY_TWENTY_TARGET, TURKEY_TARGET, CUSTOM_TARGET],
      "ultra-75p": [TR_PRO_TARGET, TR_PRO_TARGET, SOURCE, DEFAULT_RULES[1].to, DEFAULT_RULES[2].to, CUSTOM_TARGET],
      "pro-12months-90p": [TR_PRO_TARGET, TR_PRO_TARGET, TARGET, DEFAULT_RULES[1].to, DEFAULT_RULES[2].to, CUSTOM_TARGET]
    };
    let monthlyIds;
    for (const preset of PRESETS) {
      const changed = change(variant, storage, "preset", preset.id);
      assertPresetRules(changed.config, preset);
      assert.deepEqual(changed.config.rules.slice(0, 4).map(rule => rule.id), [...rules, unrelated].map(rule => rule.id));
      assert.deepEqual(changed.config.rules[3], unrelated);
      monthlyIds ??= changed.config.rules.slice(4).map(rule => rule.id);
      assert.deepEqual(changed.config.rules.slice(4).map(rule => rule.id), monthlyIds);
      assert.deepEqual(withoutIds(changed.config.rules.slice(4)), presetById("pro-1yuan").rules);
      const response = run(variant.script, { storage, body: JSON.stringify([PRO_MONTHLY, AI_MONTHLY, SOURCE, TWENTY, THIRTY, COM_SOURCE]) });
      assert.deepEqual(JSON.parse(response.payload.body), expectedById[preset.id]);
    }
    const config = exported(variant, storage).data.mappingConfig;
    assert.deepEqual(config.rules.slice(0, 4), [...DEFAULT_RULES, unrelated]);
    assert(config.rules.every(rule => !oldTargets.includes(rule.to) && rule.to !== TURKEY_TARGET));
    assertPresetRules(config, presetById("pro-1yuan"));
    const reset = change(variant, storage, "reset");
    assert.deepEqual(reset.config.rules, DEFAULT_RULES);
    assertStored(storage, [], false);
  });

  test("les fusions de modèles conservent identifiants et ordre, activent les correspondances et gardent les exceptions plus précises", () => {
    const rules = [
      exactRule({ id: "unrelated-disabled", enabled: false }),
      exactRule({ id: "two-exact", from: SOURCE, to: "g1.fixture.exact_override" }),
      { id: "two-narrow", match: "prefix", from: "g1.ios.2tb.deep.", to: "g1.fixture.narrow_override", enabled: true },
      { ...DEFAULT_RULES[2], id: "existing-thirty", to: NEXT_TARGET, enabled: false },
      { ...DEFAULT_RULES[1], id: "existing-twenty", to: NEXT_TARGET, enabled: false },
      { id: "broad-custom", match: "prefix", from: "g1.ios.", to: "g1.fixture.broad_override", enabled: true },
      { ...DEFAULT_RULES[0], id: "existing-pro", to: CUSTOM_TARGET, enabled: false }
    ];
    const storage = withConfig(rules);
    const unrelatedIndexes = [0, 1, 2, 5];
    let monthlyIds;
    for (const id of ["pro-1yuan", "tr-ultra-20tb", "ultra-75p", "pro-12months-90p"]) {
      const preset = presetById(id);
      const changed = change(variant, storage, "preset", id);
      assertPresetRules(changed.config, preset);
      assert.deepEqual(changed.config.rules.slice(0, rules.length).map(rule => rule.id), rules.map(rule => rule.id));
      monthlyIds ??= changed.config.rules.slice(rules.length).map(rule => rule.id);
      assert.deepEqual(changed.config.rules.slice(rules.length).map(rule => rule.id), monthlyIds);
      assert.deepEqual(withoutIds(changed.config.rules.slice(rules.length)), presetById("pro-1yuan").rules);
      for (const index of unrelatedIndexes) assert.equal(JSON.stringify(changed.config.rules[index]), JSON.stringify(rules[index]));
    }
    const values = [SOURCE, OTHER_SOURCE, "g1.ios.2tb.deep.member", TWENTY, THIRTY, COM_SOURCE, "g1.ios.12tb.fixture", PRO_MONTHLY, AI_MONTHLY];
    const response = run(variant.script, { storage, body: JSON.stringify(values) });
    assert.deepEqual(JSON.parse(response.payload.body), ["g1.fixture.exact_override", TARGET, "g1.fixture.narrow_override",
      DEFAULT_RULES[1].to, DEFAULT_RULES[2].to, COM_SOURCE, "g1.fixture.broad_override", TR_PRO_TARGET, TR_PRO_TARGET]);
    assert(record(storage, TEST_KEY).matchedFrom.every(row => row.fallback === false));
    assert(presetCardText(htmlPage(variant, storage).payload.response.body, "pro-12months-90p").includes("Règles actuelles conformes"));
  });

  test("les modèles actualisent les correspondances existantes à trente règles et remplissent exactement une place restante", () => {
    const fillers = Array.from({ length: 27 }, (_, index) => exactRule({ id: "filler-" + index, from: "g1.fixture.filler_" + index }));
    const existing = [...DEFAULT_RULES, ...presetById("pro-1yuan").rules.map((rule, index) => ({ ...rule, id: "monthly-" + index }))]
      .map(rule => ({ ...rule, to: NEXT_TARGET, enabled: false }));
    const storage = withConfig([...existing, ...fillers.slice(0, 25)]);
    for (const preset of PRESETS) {
      const changed = change(variant, storage, "preset", preset.id);
      assert.equal(changed.config.rules.length, 30);
      assertPresetRules(changed.config, preset);
      assert.deepEqual(changed.config.rules.slice(0, 5).map(rule => rule.id), existing.map(rule => rule.id));
      assert.deepEqual(changed.config.rules.slice(5), fillers.slice(0, 25));
    }
    assert.equal(run(variant.script, { storage, body: THIRTY }).payload.body, DEFAULT_RULES[2].to);
    const oneSlot = withConfig([DEFAULT_RULES[1], ...fillers,
      exactRule({ id: "last-filler", from: "g1.fixture.last_filler", enabled: false })]);
    const added = change(variant, oneSlot, "preset", "ultra-75p");
    assert.equal(added.config.rules.length, 30);
    assertPresetRules(added.config, presetById("ultra-75p"));
    assert.equal(added.config.rules[0].id, "default-20tb");
    assert.equal(added.config.rules.at(-1).from, THIRTY);
    assert.equal(new Set(added.config.rules.map(rule => rule.id)).size, 30);
  });

  test("une fusion dépassant la limite échoue atomiquement même si elle aurait modifié une règle existante", () => {
    for (const existing of [true, false]) {
      const fillers = Array.from({ length: 29 }, (_, index) => exactRule({ id: "filler-" + index, from: "g1.fixture.filler_" + index }));
      const rules = existing ? [{ ...DEFAULT_RULES[1], to: NEXT_TARGET, enabled: false }, ...fillers] : fillers;
      const storage = withConfig(rules);
      storage.set(SCAN_KEY, "fixture-scan-history");
      storage.set(TEST_KEY, "fixture-test-history");
      const before = [...storage];
      const form = formFor(htmlPage(variant, storage).payload.response.body, "preset", "ultra-75p");
      // Conserver les champs cachés affichés tout en contournant les contrôles facultatifs désactivés.
      const body = new URLSearchParams({ ...form.fields, action: "preset" }).toString();
      assertRejected(post(variant, storage, body), 400, before);
      assert.deepEqual(record(storage, CONFIG_KEY).rules, rules);
    }
  });

  test("réappliquer chaque modèle conforme crée une nouvelle révision custom sans doublon de règle", () => {
    for (const preset of PRESETS) {
      const storage = new Map();
      const first = change(variant, storage, "preset", preset.id);
      const expectedRules = DEFAULT_RULES.map(rule => {
        const replacement = preset.rules.find(candidate => candidate.match === rule.match && candidate.from === rule.from);
        return replacement ? { ...rule, ...replacement } : rule;
      });
      for (const rule of preset.rules.filter(rule => !DEFAULT_RULES.some(saved => saved.match === rule.match && saved.from === rule.from))) {
        const added = first.config.rules.find(saved => saved.match === rule.match && saved.from === rule.from);
        assert(added);
        assert.match(added.id, /^rule-[a-f0-9]{16}(?:-[0-9]+)?$/);
        expectedRules.push({ id: added.id, ...rule });
      }
      assert.deepEqual(first.config.rules, expectedRules);
      assertStored(storage, expectedRules);
      assert.equal(first.config.mode, "custom");
      const source = preset.rules[0].match === "prefix" ? SOURCE : preset.rules[0].from;
      run(variant.script, { storage, body: source });
      const history = [storage.get(SCAN_KEY), storage.get(TEST_KEY)];
      const second = change(variant, storage, "preset", preset.id);
      assert.notEqual(second.config.revision, first.config.revision);
      assert.deepEqual(second.config.rules, first.config.rules);
      assert.equal(new Set(second.config.rules.map(rule => rule.id)).size, expectedRules.length);
      assert.deepEqual([storage.get(SCAN_KEY), storage.get(TEST_KEY)], history);
      assert(second.html.includes("En attente de la prochaine réponse d’une page d’offres utilisant la configuration actuelle"));
      assert(!second.html.includes("La dernière exécution a utilisé la configuration actuelle"));
      assert.equal(run(variant.script, { storage, body: source }).payload.body, preset.rules[0].to);
      assert.equal(record(storage, TEST_KEY).mappingRevision, second.config.revision);
    }
  });

  test("les anciens formulaires renvoient 409 après un autre modèle enregistré et exposent la dernière révision", () => {
    const storage = new Map();
    const old = formFor(htmlPage(variant, storage).payload.response.body, "preset", "tr-ultra-30tb");
    const latest = change(variant, storage, "preset", "ultra-75p");
    const before = [...storage];
    const stale = submit(variant, storage, old, "preset");
    assertRejected(stale, 409, before);
    assert.equal(formFor(stale.payload.response.body, "preset", "tr-ultra-30tb").fields.revision, latest.config.revision);
    assert.equal(record(storage, CONFIG_KEY).rules.find(rule => rule.from === THIRTY).to, DEFAULT_RULES[2].to);
  });

  test("les lectures de fusion et la lecture finale d’enregistrement refusent chacune les révisions intervenues entre-temps", () => {
    for (const changedRead of [2, 3]) {
      const storage = withConfig(DEFAULT_RULES);
      const form = formFor(htmlPage(variant, storage).payload.response.body, "preset", "tr-ultra-30tb");
      const concurrent = storedConfig([...DEFAULT_RULES, exactRule()], { revision: "b".repeat(48) });
      let configReads = 0;
      const result = submit(variant, storage, form, "preset", {}, {
        read(key, current) {
          if (key === CONFIG_KEY && ++configReads === changedRead) current.set(key, JSON.stringify(concurrent));
          return current.get(key) || null;
        }
      });
      assertRejected(result, 409, [[CONFIG_KEY, JSON.stringify(concurrent)]]);
      assert(configReads >= changedRead);
      assert.equal(formFor(result.payload.response.body, "preset", "tr-ultra-30tb").fields.revision, concurrent.revision);
      assert.deepEqual(record(storage, CONFIG_KEY).rules, concurrent.rules);
    }
  });

  test("les échecs de lecture, écriture et relecture d’un modèle renvoient 503 sans redirection de succès ni modification d’historique", () => {
    const faults = [
      { storageAvailable: false },
      { readAvailable: false },
      { read() { throw new Error("private-preset-read"); } },
      ...[2, 3].map(at => ({ read(key, storage, calls) {
        if (key === CONFIG_KEY && calls.reads.filter(value => value === CONFIG_KEY).length === at) throw new Error("private-preset-read");
        return storage.get(key) || null;
      } })),
      { writeAvailable: false },
      { write() { return false; } },
      { write() { throw new Error("private-preset-write"); } },
      { write() { return true; } },
      { read(key, storage, calls) {
        if (key === CONFIG_KEY && calls.writes.length) throw new Error("private-preset-readback");
        return storage.get(key) || null;
      } },
      { read(key, storage, calls) {
        if (key === CONFIG_KEY && calls.writes.length) return JSON.stringify(storedConfig(DEFAULT_RULES, { revision: "b".repeat(48) }));
        return storage.get(key) || null;
      } },
      { read(key, storage, calls) {
        if (key === CONFIG_KEY && calls.writes.length) {
          const changed = record(storage, CONFIG_KEY);
          changed.rules.find(rule => rule.from === THIRTY).to = NEXT_TARGET;
          return JSON.stringify(changed);
        }
        return storage.get(key) || null;
      } }
    ];
    for (const fault of faults) {
      const storage = withConfig(DEFAULT_RULES);
      storage.set(SCAN_KEY, "fixture-scan-history");
      storage.set(TEST_KEY, "fixture-test-history");
      const previous = storage.get(CONFIG_KEY);
      const form = formFor(htmlPage(variant, storage).payload.response.body, "preset", "tr-ultra-30tb");
      const result = submit(variant, storage, form, "preset", {}, fault);
      assert.equal(result.payload.response.status, 503);
      assert.equal(header(result.payload.response, "Location"), undefined);
      assert(result.writes.length <= 1);
      assert(result.writes.every(write => write.key === CONFIG_KEY));
      assert.equal(storage.get(SCAN_KEY), "fixture-scan-history");
      assert.equal(storage.get(TEST_KEY), "fixture-test-history");
      assert(!result.payload.response.body.includes("Le modèle a été enregistré sur cet appareil"));
      assert(!result.payload.response.body.includes("private-preset-"));
      if (!result.writes.length || !fault.read) assert.equal(storage.get(CONFIG_KEY), previous);
    }
  });

  test("les modèles ne touchent pas aux réglages invalides avant réparation par le vrai formulaire de rétablissement", () => {
    const storage = new Map([[CONFIG_KEY, "fixture-invalid-config"]]);
    const page = htmlPage(variant, storage);
    for (const preset of PRESETS) {
      const form = formFor(page.payload.response.body, "preset", preset.id);
      assert.equal(form.fields.revision, "invalid");
      assert.equal(form.disabled, true);
      const body = new URLSearchParams({ ...form.fields, action: "preset" }).toString();
      assertRejected(post(variant, storage, body), 400, [[CONFIG_KEY, "fixture-invalid-config"]]);
    }
    const reset = formFor(page.payload.response.body, "reset");
    assertRedirect(variant, submit(variant, storage, reset, "reset"), "reset");
    assertStored(storage, [], false);
    const applied = change(variant, storage, "preset", "tr-ultra-30tb");
    assertPresetRules(applied.config, presetById("tr-ultra-30tb"));
    assert.equal(run(variant.script, { storage, body: THIRTY }).payload.body, TURKEY_TARGET);
  });

  test("les formulaires de modèles refusent les champs absents, dupliqués, supplémentaires, mal formés ou non autorisés", () => {
    const storage = new Map();
    const form = formFor(htmlPage(variant, storage).payload.response.body, "preset", "tr-ultra-30tb");
    const body = formBody(form, "preset");
    const changes = [
      { action: undefined }, { revision: undefined }, { preset: undefined },
      { action: "Preset" }, { preset: "" }, { preset: "constructor" }, { preset: "__proto__" },
      { preset: "toString" }, { preset: "hasOwnProperty" }, { preset: "unknown" },
      { preset: "tr-ultra-30tb " }, { preset: " tr-ultra-30tb" }, { preset: "TR-ULTRA-30TB" },
      { preset: "tr-ultra-30tb\n" }, { preset: "tr-ultra-30tb\u0000" },
      { preset: '<img src=x onerror="preset-marker">' }
    ];
    for (const fields of changes) assertRejected(post(variant, storage, formBody(form, "preset", fields)), 400, []);
    for (const suffix of [
      "&preset=ultra-75p", "&pres%65t=tr-ultra-30tb", "&action=preset", "&revision=" + DEFAULT_REVISION,
      "&id=default-30tb", "&match=exact", "&from=" + THIRTY, "&to=" + NEXT_TARGET, "&enabled=1",
      "&rules=%5B%5D", "&unknown=1", "&__proto__=tr-ultra-30tb", "&constructor=ultra-75p", "&clear=1"
    ]) assertRejected(post(variant, storage, body + suffix), 400, []);
    for (const value of ["%", "%GG", "%E0%A4%A", "%C0%AF", "%ED%A0%80"]) {
      assertRejected(post(variant, storage, body.replace("preset=tr-ultra-30tb", "preset=" + value)), 400, []);
    }
    assertRejected(post(variant, storage, body + "&preset=" + "a".repeat(20000)), 413, []);
    const valid = submit(variant, storage, form, "preset");
    assertRedirect(variant, valid, "preset");
    assert.equal(record(storage, CONFIG_KEY).rules.find(rule => rule.from === THIRTY).to, TURKEY_TARGET);
  });

  test("les actions upsert, delete et reset refusent un champ preset supplémentaire", () => {
    const storage = withConfig(DEFAULT_RULES);
    const html = htmlPage(variant, storage).payload.response.body;
    const before = [...storage];
    for (const action of ["upsert", "delete", "reset"]) {
      const form = formFor(html, action, action === "reset" ? undefined : "default-20tb");
      assertRejected(submit(variant, storage, form, action, { preset: "tr-ultra-30tb" }), 400, before);
    }
  });

  test("les requêtes GET de modèle, liens du rapport et formulaire réel d’export JSON restent en lecture seule", () => {
    const storage = new Map();
    run(variant.script, { storage, body: THIRTY });
    const page = htmlPage(variant, storage);
    const baseline = exported(variant, storage).data;
    const form = formFor(page.payload.response.body, "preset", "tr-ultra-30tb");
    const body = formBody(form, "preset");
    const before = [...storage];
    for (const suffix of ["", "&format=json", "&clear=1", "&format=json&clear=1"]) {
      const result = run(variant.report, { storage, url: ROOT + "?" + body + suffix, method: "GET", headers: FORM_HEADERS, requestBody: body });
      assertRejected(result, 405, before);
    }
    for (const suffix of ["?preset=tr-ultra-30tb", "?preset=tr-ultra-30tb&revision=" + DEFAULT_REVISION, "?notice=preset", "?format=json&preset=tr-ultra-30tb"]) {
      const result = run(variant.report, { storage, url: ROOT + suffix });
      assert.equal(result.payload.response.status, 200);
      assert.deepEqual(result.writes, []);
      assert.deepEqual([...storage], before);
    }
    for (const link of page.payload.response.body.matchAll(/<a\b([^>]*)>/gi)) {
      const href = attributes(link[1]).href;
      if (!href || !new URL(href, ROOT).href.startsWith(ROOT)) continue;
      const result = htmlPage(variant, storage, { url: new URL(href, ROOT).href });
      assert.deepEqual(result.writes, []);
      assert.deepEqual([...storage], before);
    }
    const exportForm = forms(page.payload.response.body).find(form => form.attrs.method.toLowerCase() === "get" &&
      form.buttons.some(button => button.name === "format" && button.value === "json"));
    assert(exportForm);
    const url = new URL(exportForm.attrs.action, ROOT);
    for (const [key, value] of Object.entries(exportForm.fields)) url.searchParams.set(key, value);
    url.searchParams.set("format", "json");
    const exportedData = exported(variant, storage, { url: url.href }).data;
    assert.deepEqual(exportedData, baseline);
    assert.deepEqual([...storage], before);
    assert.equal(storage.has(CONFIG_KEY), false);
  });

  test("le POST de modèle conserve les contrôles exacts Origin, fetch-site, content-type et CSP", () => {
    const storage = new Map();
    const page = htmlPage(variant, storage);
    const form = formFor(page.payload.response.body, "preset", "tr-ultra-30tb");
    assertNoScript(page.payload.response);
    for (const origin of [undefined, "", "null", "https://example.test", ORIGIN + ".evil", "http://one.google.com", ORIGIN + "/", ORIGIN + ":443"]) {
      const headers = { "Content-Type": FORM_HEADERS["Content-Type"] };
      if (origin !== undefined) headers.Origin = origin;
      assertRejected(submit(variant, storage, form, "preset", {}, { headers }), 403, []);
    }
    for (const site of ["cross-site", "same-site", "none", "", "null"]) {
      assertRejected(submit(variant, storage, form, "preset", {}, { headers: { ...FORM_HEADERS, "Sec-Fetch-Site": site } }), 403, []);
    }
    for (const contentType of [undefined, "application/json", "text/plain", "application/x-www-form-urlencodedx"]) {
      const headers = { Origin: ORIGIN };
      if (contentType !== undefined) headers["Content-Type"] = contentType;
      assertRejected(submit(variant, storage, form, "preset", {}, { headers }), 415, []);
    }
    const headers = { origin: ORIGIN, "content-type": "application/x-www-form-urlencoded; charset=UTF-8", "sec-fetch-site": "same-origin" };
    const touched = [];
    for (const key of ["Cookie", "Authorization"]) Object.defineProperty(headers, key, {
      enumerable: true, get() { touched.push(key); throw new Error("private-preset-header"); }
    });
    const result = submit(variant, storage, form, "preset", {}, { headers });
    const html = assertRedirect(variant, result, "preset");
    assertNoScript(result.payload.response);
    assert(html.includes("Règles actuelles conformes"));
    assert.deepEqual(touched, []);
  });

  test("les badges de conformité exigent chaque paire activée et restent distincts des preuves d’exécution", () => {
    for (const rules of [
      [DEFAULT_RULES[1]],
      [DEFAULT_RULES[1], { ...DEFAULT_RULES[2], enabled: false }],
      [DEFAULT_RULES[1], { ...DEFAULT_RULES[2], to: TURKEY_TARGET }],
      [DEFAULT_RULES[1], DEFAULT_RULES[2]]
    ]) {
      const storage = withConfig(rules);
      const html = htmlPage(variant, storage).payload.response.body;
      const matches = rules.length === 2 && rules[1].enabled && rules[1].to === DEFAULT_RULES[2].to;
      assert.equal(presetCardText(html, "ultra-75p").includes("Règles actuelles conformes"), matches);
      assert(!html.includes("La dernière exécution a utilisé la configuration actuelle"));
    }
    const storage = withConfig([exactRule({ from: SOURCE }), { ...DEFAULT_RULES[0], enabled: false }]);
    const changed = change(variant, storage, "preset", "pro-12months-90p");
    assert(presetCardText(changed.html, "pro-12months-90p").includes("Règles actuelles conformes"));
    assert(!changed.html.includes("La dernière exécution a utilisé la configuration actuelle"));
    assert.equal(run(variant.script, { storage, body: SOURCE }).payload.body, CUSTOM_TARGET);
    const html = htmlPage(variant, storage).payload.response.body;
    assert(presetCardText(html, "pro-12months-90p").includes("Règles actuelles conformes"));
    assert(html.includes("La dernière exécution a utilisé la configuration actuelle"));
    assert.equal(record(storage, TEST_KEY).matchedFrom[0].to, CUSTOM_TARGET, "un préfixe conforme respecte toujours une exception exacte");
  });

  test("les contrôles de modèle sont désactivés pour des réglages invalides ou indisponibles et en l’absence d’API d’écriture", () => {
    const scenarios = [
      { storage: new Map([[CONFIG_KEY, "fixture-invalid-config"]]) },
      { storage: new Map(), options: { storageAvailable: false } },
      { storage: new Map(), options: { readAvailable: false } },
      { storage: new Map(), options: { read() { throw new Error("private-disabled-read"); } } },
      { storage: new Map(), options: { writeAvailable: false } }
    ];
    for (const scenario of scenarios) {
      const before = [...scenario.storage];
      const page = htmlPage(variant, scenario.storage, scenario.options);
      for (const preset of PRESETS) {
        const form = formFor(page.payload.response.body, "preset", preset.id);
        assert(form.disabled || form.buttons.length === 0, "chaque bouton d’envoi de modèle doit être désactivé");
      }
      assert.deepEqual(page.writes, []);
      assert.deepEqual([...scenario.storage], before);
      assertNoScript(page.payload.response);
    }
  });

  test("appliquer chaque modèle conserve les modes historiques, cibles de secours, 300 identifiants et dix arrivées", () => {
    for (const mode of ["trial", "discount", "discount75"]) {
      const version = mode === "discount75" ? "g1-acq-v7.9-mappings" : "g1-acq-v7.7-" + mode;
      const scan = {
        schemaVersion: 1, version, mode, updatedAt: FIXED_TIME, scannedResponses: 40, matchedResponses: 35,
        nonTextResponses: 5, truncated: true, limit: 300,
        skus: Array.from({ length: 300 }, (_, index) => ({ id: "g1.fixture.history_" + index, count: index + 1, lastSeen: FIXED_TIME })),
        recentResponses: Array.from({ length: 10 }, () => ({ at: FIXED_TIME, path: "/plans", bodyType: "text",
          status: "known-skus", candidateCount: 2, addedCount: 0, omittedCount: 0 }))
      };
      const test = {
        schemaVersion: 1, version, mode, updatedAt: FIXED_TIME, target: TARGET, targetOrigin: "user-specified",
        status: "rewritten", hitCount: 3, annualHitCount: 1, mappingRevision: "b".repeat(48), mappingUpdatedAt: FIXED_TIME,
        mappingStatus: "default", matchedFrom: [
          { id: SOURCE, to: TARGET, count: 1, fallback: false },
          { id: TWENTY, to: "g1.20tb.1month_eft.acq", count: 1, fallback: false },
          { id: THIRTY, to: "g1.ai.ultra.3months_ip_90p.acq", count: 1, fallback: true }
        ]
      };
      const storage = new Map([[SCAN_KEY, JSON.stringify(scan)], [TEST_KEY, JSON.stringify(test)]]);
      const history = [storage.get(SCAN_KEY), storage.get(TEST_KEY)];
      const baseline = exported(variant, storage).data;
      for (const preset of PRESETS) {
        change(variant, storage, "preset", preset.id);
        const data = exported(variant, storage).data;
        assert.deepEqual(data.scan, baseline.scan);
        assert.deepEqual(data.test, baseline.test);
        assert.deepEqual([storage.get(SCAN_KEY), storage.get(TEST_KEY)], history);
        assert.equal(data.scan.skus.length, 300);
        assert.equal(data.scan.recentResponses.length, 10);
        assert.deepEqual([...storage.keys()].sort(), [CONFIG_KEY, SCAN_KEY, TEST_KEY].sort());
        const html = htmlPage(variant, storage).payload.response.body;
        assert(html.includes("g1.ai.ultra.3months_ip_90p.acq</code></td><td>90p</td>"));
      }
    }
  });

  test("les sources mensuelles publiques sont remplacées exactement ; les routes annuelles, helium, 2 To ordinaires et Ultra manuelles gardent leurs cibles", () => {
    const ultra = [
      exactRule({ id: "manual-twenty", from: TWENTY, to: TURKEY_TWENTY_TARGET }),
      exactRule({ id: "manual-thirty", from: THIRTY, to: TURKEY_TARGET })
    ];
    const storage = withConfig(ultra);
    const changed = change(variant, storage, "preset", "pro-1yuan");
    assert.deepEqual(changed.config.rules.slice(0, 2), ultra);
    assert.deepEqual(withoutIds(changed.config.rules.slice(2)), presetById("pro-1yuan").rules);
    const values = [PRO_MONTHLY, AI_MONTHLY, PRO_MONTHLY, AI_MONTHLY, AI_MONTHLY, ...NON_PRO_MONTHLY_SOURCES, TWENTY, THIRTY];
    const body = JSON.stringify({ products: values, amount: "17.25", currency: "TWD", period: "fixture-period" }, null, 2);
    const result = run(variant.script, { storage, body });
    const expected = body.replaceAll(PRO_MONTHLY, TR_PRO_TARGET).replaceAll(AI_MONTHLY, TR_PRO_TARGET)
      .replaceAll(TWENTY, TURKEY_TWENTY_TARGET).replaceAll(THIRTY, TURKEY_TARGET);
    assert.equal(result.payload.body, expected);
    const data = exported(variant, storage).data;
    assert.deepEqual(data.test.matchedFrom, [
      { id: TWENTY, to: TURKEY_TWENTY_TARGET, count: 1, fallback: false },
      { id: PRO_MONTHLY, to: TR_PRO_TARGET, count: 2, fallback: false },
      { id: THIRTY, to: TURKEY_TARGET, count: 1, fallback: false },
      { id: AI_MONTHLY, to: TR_PRO_TARGET, count: 3, fallback: false }
    ].sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    assert.equal(data.test.hitCount, 7);
    assert.equal(data.test.annualHitCount, 2);
    assert.deepEqual(data.scan.skus.map(row => row.id), [...new Set(values)].sort());
    assert(!data.scan.skus.some(row => row.id === TR_PRO_TARGET));
    const html = htmlPage(variant, storage).payload.response.body;
    assertPresetExecution(html, "pro-1yuan", 5, [[PRO_MONTHLY, 2], [AI_MONTHLY, 3]]);
    assert(/HTTP/.test(presetSection(html)) && /StoreKit/.test(presetSection(html)));
    assert(!/Achat réussi|Transaction réussie|Abonnement réussi/.test(presetSection(html)));
  });

  test("appliquer Pro conserve les trois défauts et sépare l’ancien préfixe des sources mensuelles exactes", () => {
    const storage = new Map();
    const changed = change(variant, storage, "preset", "pro-1yuan");
    assert.deepEqual(changed.config.rules.slice(0, 3), DEFAULT_RULES);
    assert.equal(changed.config.rules.length, 5);
    const values = [PRO_MONTHLY, AI_MONTHLY, ...NON_PRO_MONTHLY_SOURCES, TWENTY, THIRTY];
    const result = run(variant.script, { storage, body: JSON.stringify(values) });
    assert.deepEqual(JSON.parse(result.payload.body), [
      TR_PRO_TARGET, TR_PRO_TARGET,
      "g1.ios.ai.2tb.a.ip_1yr_10p.acq", TARGET,
      "g1.ios.helium.m", "g1.ios.helium.a", "g1.ios.helium.m.3month_ip_75p.acq", "g1.ios.helium.a.ip_1yr_10p.acq",
      TARGET, TARGET, DEFAULT_RULES[1].to, DEFAULT_RULES[2].to
    ]);
    const html = htmlPage(variant, storage).payload.response.body;
    assertPresetExecution(html, "pro-1yuan", 2, [[PRO_MONTHLY, 1], [AI_MONTHLY, 1]]);
    assertPresetExecution(html, "pro-12months-90p", 3, [["g1.ios.2tb.", 3]]);
    assertPresetExecution(html, "ultra-75p", 2, [[TWENTY, 1], [THIRTY, 1]]);
  });

  test("les données Pro à préfixe large v7.12 restent historiques et en lecture seule avant migration explicite des deux sources", () => {
    const rules = [{ ...DEFAULT_RULES[0], to: TR_PRO_TARGET }, { ...DEFAULT_RULES[1], to: TR_PRO_TARGET }, DEFAULT_RULES[2]];
    const storage = legacyProStorage(rules, "g1-acq-v7.12-mappings");
    const old = record(storage, TEST_KEY);
    old.matchedFrom = [{ id: "g1.ios.2tb.m.3month_ip_75p", to: TR_PRO_TARGET, count: 2, fallback: false }];
    old.hitCount = 2;
    old.annualHitCount = 2;
    storage.set(TEST_KEY, JSON.stringify(old));
    const before = [...storage];
    const page = htmlPage(variant, storage);
    const data = exported(variant, storage).data;
    assert.deepEqual(data.mappingConfig.rules, rules);
    assert.equal(data.test.version, "g1-acq-v7.12-mappings");
    assert.deepEqual(data.test.matchedFrom, old.matchedFrom);
    assert(page.payload.response.body.includes("Anciens enregistrements de collecte"));
    assert(page.payload.response.body.includes("La dernière exécution enregistrée provient de <code>g1-acq-v7.12-mappings</code>"));
    assertPresetExecution(page.payload.response.body, "pro-1yuan", "Ce modèle n’est pas appliqué aux règles actuelles.");
    assert.deepEqual(page.writes, []);
    assert.deepEqual([...storage], before);
    const originalRuntime = run(variant.script, { storage, body: JSON.stringify([PRO_MONTHLY, AI_MONTHLY, "g1.ios.2tb.m.3month_ip_75p", TWENTY]) });
    assert.deepEqual(JSON.parse(originalRuntime.payload.body), [TR_PRO_TARGET, AI_MONTHLY, TR_PRO_TARGET, TR_PRO_TARGET]);
    assert.equal(storage.get(CONFIG_KEY), before[0][1]);
    const history = [storage.get(SCAN_KEY), storage.get(TEST_KEY)];
    const changed = change(variant, storage, "preset", "pro-1yuan");
    assert.deepEqual(changed.config.rules.slice(0, 3), [{ ...rules[0], enabled: false }, { ...rules[1], enabled: false }, rules[2]]);
    assert.deepEqual([storage.get(SCAN_KEY), storage.get(TEST_KEY)], history);
    assertPresetExecution(changed.html, "pro-1yuan", "En attente d’une nouvelle réponse utilisant la configuration actuelle.");
    const next = run(variant.script, { storage, body: JSON.stringify([PRO_MONTHLY, AI_MONTHLY, "g1.ios.2tb.m.3month_ip_75p", TWENTY]) });
    assert.deepEqual(JSON.parse(next.payload.body), [TR_PRO_TARGET, TR_PRO_TARGET, "g1.ios.2tb.m.3month_ip_75p", TWENTY]);
    assertPresetExecution(htmlPage(variant, storage).payload.response.body, "pro-1yuan", 2, [[PRO_MONTHLY, 1], [AI_MONTHLY, 1]]);
  });

  test("la conformité et les compteurs Pro excluent toute ancienne route active même si les deux règles mensuelles exactes correspondent", () => {
    for (const twentyEnabled of [false, true]) for (const prefixEnabled of [false, true]) {
      const rules = [
        ...presetById("pro-1yuan").rules.map((rule, index) => ({ ...rule, id: "monthly-" + index })),
        exactRule({ id: "legacy-twenty", from: TWENTY, to: TR_PRO_TARGET, enabled: twentyEnabled }),
        { ...DEFAULT_RULES[0], to: TR_PRO_TARGET, enabled: prefixEnabled }
      ];
      const storage = withConfig(rules);
      run(variant.script, { storage, body: JSON.stringify([PRO_MONTHLY, AI_MONTHLY, TWENTY, "g1.ios.2tb.m.3month_ip_75p"]) });
      const html = htmlPage(variant, storage).payload.response.body;
      const matches = !twentyEnabled && !prefixEnabled;
      assert.equal(presetCardText(html, "pro-1yuan").includes("Règles actuelles conformes"), matches);
      if (matches) assertPresetExecution(html, "pro-1yuan", 2, [[PRO_MONTHLY, 1], [AI_MONTHLY, 1]]);
      else assertPresetExecution(html, "pro-1yuan", "Ce modèle n’est pas appliqué aux règles actuelles.");
    }
  });

  test("les cinq cartes comptent leurs répétitions de sources réelles indépendamment du total global", () => {
    for (const preset of PRESETS) {
      const storage = withConfig([exactRule()]);
      change(variant, storage, "preset", preset.id);
      const ids = preset.rules[0].match === "prefix" ? ["g1.ios.2tb.m.3month_ip_75p", "g1.ios.2tb.a.12month_ip_15p"] : preset.rules.map(rule => rule.from);
      const values = [...Array(7).fill(COM_SOURCE), ...ids.flatMap((id, index) => Array(index + 2).fill(id))];
      run(variant.script, { storage, body: JSON.stringify(values) });
      const data = exported(variant, storage).data;
      const total = ids.length === 1 ? 2 : 5;
      assert.equal(data.test.hitCount, total + 7);
      const sourceCounts = preset.rules.map((rule, index) => [rule.from, rule.match === "prefix" ? total : index + 2]);
      const html = htmlPage(variant, storage).payload.response.body;
      assertPresetExecution(html, preset.id, total, sourceCounts);
      for (const other of PRESETS.filter(other => other.id !== preset.id)) {
        assertPresetExecution(html, other.id, "Ce modèle n’est pas appliqué aux règles actuelles.");
      }
    }
  });

  test("les cinq cartes exigent la concordance de version d’exécution, révision, heure et état de correspondances", () => {
    const stale = [
      null,
      { version: "g1-acq-v7.12-mappings" }, { version: VERSION + "-extra" }, { version: undefined },
      { mappingRevision: "b".repeat(48) }, { mappingRevision: undefined },
      { mappingUpdatedAt: "2034-02-03T04:05:06.789Z" }, { mappingUpdatedAt: undefined },
      { mappingStatus: "default" }, { mappingStatus: "invalid" }, { mappingStatus: "unavailable" }, { mappingStatus: undefined }
    ];
    for (const preset of PRESETS) {
      const storage = withConfig(preset.rules.map((rule, index) => ({ ...rule, id: "current-" + index })));
      const config = exported(variant, storage).data.mappingConfig;
      const rows = preset.rules.map((rule, index) => ({ id: rule.match === "prefix" ? "g1.ios.2tb.m.3month_ip_75p" : rule.from, to: rule.to, count: index + 2, fallback: false }));
      for (const fields of stale) {
        if (fields === null) storage.delete(TEST_KEY);
        else storage.set(TEST_KEY, JSON.stringify(executionRecord(config, rows, fields)));
        const before = [...storage];
        const page = htmlPage(variant, storage);
        assert(presetCardText(page.payload.response.body, preset.id).includes("Règles actuelles conformes"));
        assertPresetExecution(page.payload.response.body, preset.id, "En attente d’une nouvelle réponse utilisant la configuration actuelle.");
        assert.deepEqual(page.writes, []);
        assert.deepEqual([...storage], before);
      }
      storage.set(TEST_KEY, JSON.stringify(executionRecord(config, rows)));
      assertPresetExecution(htmlPage(variant, storage).payload.response.body, preset.id,
        rows.reduce((sum, row) => sum + row.count, 0), preset.rules.map((rule, index) => [rule.from, index + 2]));
    }
  });

  test("les cinq cartes exigent les règles actuelles du modèle même si les métadonnées d’exécution sont actuelles", () => {
    for (const preset of PRESETS) {
      const base = preset.rules.map((rule, index) => ({ ...rule, id: "current-" + index }));
      const first = base[0];
      const states = [base.slice(1), [{ ...first, enabled: false }, ...base.slice(1)],
        [{ ...first, to: NEXT_TARGET }, ...base.slice(1)],
        [{ ...first, from: first.match === "prefix" ? "g1.ios.helium." : "g1.ios.helium.m" }, ...base.slice(1)]];
      if (first.match === "exact") states.push([{ ...first, match: "prefix", from: first.from.slice(0, first.from.lastIndexOf(".") + 1) }, ...base.slice(1)]);
      for (const rules of states) {
        const storage = withConfig(rules);
        const config = exported(variant, storage).data.mappingConfig;
        assert.equal(config.status, "custom");
        const rows = [{ id: first.match === "prefix" ? "g1.ios.2tb.m.3month_ip_75p" : first.from, to: first.to, count: 3, fallback: false }];
        storage.set(TEST_KEY, JSON.stringify(executionRecord(config, rows)));
        const html = htmlPage(variant, storage).payload.response.body;
        assert(!presetCardText(html, preset.id).includes("Règles actuelles conformes"));
        assertPresetExecution(html, preset.id, "Ce modèle n’est pas appliqué aux règles actuelles.");
      }
    }
  });

  test("les exécutions actuelles no-match et non-text affichent explicitement zéro pour chaque modèle appliqué", () => {
    for (const preset of PRESETS) for (const body of ["g1.ios.helium.m", undefined]) {
      const storage = withConfig(preset.rules.map((rule, index) => ({ ...rule, id: "current-" + index })));
      const result = run(variant.script, { storage, body });
      assert.deepEqual(result.payload, {});
      assert.equal(record(storage, TEST_KEY).status, body === undefined ? "non-text" : "no-match");
      assertPresetExecution(htmlPage(variant, storage).payload.response.body, preset.id, 0, preset.rules.map(rule => [rule.from, 0]));
    }
  });

  test("les totaux des modèles exigent une source correspondante et une cible effective explicite, sans lignes inférées ou sans rapport", () => {
    for (const preset of PRESETS) {
      const storage = withConfig(preset.rules.map((rule, index) => ({ ...rule, id: "current-" + index })));
      const config = exported(variant, storage).data.mappingConfig;
      const first = preset.rules[0];
      const id = first.match === "prefix" ? "g1.ios.2tb.m.3month_ip_75p" : first.from;
      const unrelated = preset.id === "pro-12months-90p" ? AI_MONTHLY : preset.id === "pro-1yuan" ? "g1.ios.2tb.m.3month_ip_75p" : PRO_MONTHLY;
      const rows = [
        { id, to: first.to, count: 2, fallback: false },
        { id, to: NEXT_TARGET, count: 11, fallback: false },
        { id, count: 13, fallback: false },
        { id, to: "invalid-target", count: 17, fallback: false },
        { id: unrelated, to: first.to, count: 7, fallback: false },
        { id: first.match === "prefix" ? first.from : first.from + ".extra", to: first.to, count: 19, fallback: false }
      ];
      storage.set(TEST_KEY, JSON.stringify(executionRecord(config, rows, { hitCount: 97 })));
      const before = [...storage];
      const html = htmlPage(variant, storage).payload.response.body;
      assertPresetExecution(html, preset.id, 2, preset.rules.map((rule, index) => [rule.from, index === 0 ? 2 : 0]));
      assert.deepEqual([...storage], before);
    }
  });

  test("les compteurs Pro à une, deux ou zéro source ignorent les lignes 2 To ordinaires ajoutées dynamiquement avec la même cible", () => {
    for (const [oldCount, candidateCount] of [[0, 0], [2, 0], [0, 3], [2, 3]]) {
      const storage = withConfig([]);
      change(variant, storage, "preset", "pro-1yuan");
      const ordinary = "g1.ios.2tb.m.3month_ip_75p";
      change(variant, storage, "upsert", "", { match: "exact", from: ordinary, to: TR_PRO_TARGET, enabled: "1" });
      const values = [...Array(oldCount).fill(PRO_MONTHLY), ...Array(candidateCount).fill(AI_MONTHLY), ...Array(7).fill(ordinary)];
      const runtime = run(variant.script, { storage, body: JSON.stringify(values) });
      assert.deepEqual(JSON.parse(runtime.payload.body), Array(values.length).fill(TR_PRO_TARGET));
      assert.equal(record(storage, TEST_KEY).hitCount, oldCount + candidateCount + 7);
      const html = htmlPage(variant, storage).payload.response.body;
      assertPresetExecution(html, "pro-1yuan", oldCount + candidateCount, [[PRO_MONTHLY, oldCount], [AI_MONTHLY, candidateCount]]);
      assertPresetExecution(html, "pro-12months-90p", "Ce modèle n’est pas appliqué aux règles actuelles.");
    }
  });

  test("les cartes Pro, Turquie et ancien préfixe coexistantes calculent des totaux indépendants depuis une même réponse", () => {
    const storage = new Map();
    for (const id of ["pro-1yuan", "tr-ultra-20tb", "tr-ultra-30tb"]) change(variant, storage, "preset", id);
    const values = [...Array(2).fill(PRO_MONTHLY), ...Array(3).fill(AI_MONTHLY),
      ...Array(4).fill("g1.ios.2tb.m.3month_ip_75p"), ...Array(5).fill(TWENTY), ...Array(6).fill(THIRTY)];
    run(variant.script, { storage, body: JSON.stringify(values) });
    assert.equal(record(storage, TEST_KEY).hitCount, 20);
    const html = htmlPage(variant, storage).payload.response.body;
    assertPresetExecution(html, "pro-1yuan", 5, [[PRO_MONTHLY, 2], [AI_MONTHLY, 3]]);
    assertPresetExecution(html, "tr-ultra-20tb", 5, [[TWENTY, 5]]);
    assertPresetExecution(html, "tr-ultra-30tb", 6, [[THIRTY, 6]]);
    assertPresetExecution(html, "pro-12months-90p", 4, [["g1.ios.2tb.", 4]]);
    assertPresetExecution(html, "ultra-75p", "Ce modèle n’est pas appliqué aux règles actuelles.");
  });

  test("une nouvelle exécution des défauts intégrés donne des compteurs par modèle sans enregistrer de configuration", () => {
    const storage = new Map();
    run(variant.script, { storage, body: JSON.stringify(["g1.ios.2tb.m.3month_ip_75p", TWENTY, TWENTY, THIRTY]) });
    assert.equal(storage.has(CONFIG_KEY), false);
    const html = htmlPage(variant, storage).payload.response.body;
    assertPresetExecution(html, "ultra-75p", 3, [[TWENTY, 2], [THIRTY, 1]]);
    assertPresetExecution(html, "pro-12months-90p", 1, [["g1.ios.2tb.", 1]]);
    for (const id of ["pro-1yuan", "tr-ultra-20tb", "tr-ultra-30tb"]) assertPresetExecution(html, id, "Ce modèle n’est pas appliqué aux règles actuelles.");
    const before = [...storage];
    const data = exported(variant, storage).data;
    assert.equal(data.mappingConfig.revision, DEFAULT_REVISION);
    assert.equal(data.test.mappingUpdatedAt, "");
    assert.deepEqual([...storage], before);
  });

  test("les configurations invalides ou indisponibles masquent les compteurs même si les métadonnées stockées semblent concorder", () => {
    for (const status of ["invalid", "unavailable"]) {
      const storage = new Map([[CONFIG_KEY, "fixture-invalid-config"]]);
      storage.set(TEST_KEY, JSON.stringify(executionRecord({ status, revision: status, updatedAt: "", mode: "" },
        [{ id: PRO_MONTHLY, to: TR_PRO_TARGET, count: 3, fallback: false }])));
      const before = [...storage];
      const options = status === "unavailable" ? { read(key, current) { if (key === CONFIG_KEY) throw new Error("fixture-unavailable"); return current.get(key) || null; } } : {};
      const page = htmlPage(variant, storage, options);
      for (const preset of PRESETS) {
        const card = presetCardText(page.payload.response.body, preset.id);
        assert(!card.includes("Règles actuelles conformes"));
        assert(!card.includes("Dernière réponse : remplacements pour ce modèle :"));
        assert(!/:\s*\d+\s*fois/.test(card));
      }
      assert.deepEqual(page.writes, []);
      assert.deepEqual([...storage], before);
    }
  });

  test("l’inférence historique de l’origine des cibles 2 To utilise les défauts fixes plutôt que le préfixe modifié", () => {
    for (const previous of [
      { version: "g1-acq-v7.8-75p", target: TARGET, expected: TARGET, origin: "user-specified" },
      { version: "pro-annual-test-v1", expected: "g1.2tb.ai.annual", origin: "legacy" },
      { version: "g1-acq-v7.1", expected: "g1.2tb.ai.annual", origin: "legacy" }
    ]) {
      const storage = withConfig(DEFAULT_RULES.map(rule => rule.id === "default-2tb" ? { ...rule, to: CUSTOM_TARGET } : rule));
      const saved = JSON.stringify({ schemaVersion: 1, version: previous.version, target: previous.target, hitCount: 2, matchedFrom: [{ id: SOURCE, count: 2 }] });
      storage.set(TEST_KEY, saved);
      const data = exported(variant, storage).data;
      assert.equal(data.configuredTarget, CUSTOM_TARGET);
      assert.equal(data.test.target, previous.expected);
      assert.equal(data.test.targetOrigin, previous.origin);
      assert.equal(data.test.matchedFrom[0].to, previous.expected);
      assert.equal(data.test.mappingRevision, "");
      assert.equal(data.test.mappingUpdatedAt, "");
      assert.equal(data.test.mappingStatus, "");
      assert.equal(storage.get(TEST_KEY), saved);
    }
  });
}

nodeTest("le catalogue de modèles respecte exactement le format public et renvoie objets, tableaux et règles isolés", () => {
  const harness = engineHarness();
  const first = harness.invoke("presets");
  const second = harness.invoke("presets");
  assert.deepEqual(plain(first), PRESETS);
  assert.deepEqual(plain(second), PRESETS);
  assert.notEqual(first, second);
  for (let index = 0; index < first.length; index++) {
    assert.notEqual(first[index], second[index]);
    assert.notEqual(first[index].rules, second[index].rules);
    assert.deepEqual(Object.keys(first[index]).sort(), ["description", "id", "rules", "title"]);
    for (let ruleIndex = 0; ruleIndex < first[index].rules.length; ruleIndex++) {
      assert.notEqual(first[index].rules[ruleIndex], second[index].rules[ruleIndex]);
      assert.deepEqual(Object.keys(first[index].rules[ruleIndex]).sort(), ["enabled", "from", "match", "to"]);
    }
  }
  const pro = first.find(preset => preset.id === "pro-1yuan");
  pro.id = "changed-id";
  pro.title = "changed-title";
  pro.description = "changed-description";
  pro.rules[0].to = NEXT_TARGET;
  first.find(preset => preset.id === "tr-ultra-30tb").rules.pop();
  first.find(preset => preset.id === "ultra-75p").rules = [];
  first.push({ id: "injected-preset", rules: [] });
  assert.deepEqual(plain(harness.invoke("presets")), PRESETS);
  assert.deepEqual(plain(second), PRESETS);
  assert.deepEqual(harness.reads, []);
  assert.deepEqual(harness.writes, []);
});

nodeTest("applyPreset accepte uniquement les identifiants intégrés et ignore les règles fournies par l’appelant", () => {
  const harness = engineHarness({ storage: withConfig([]) });
  for (const id of [undefined, null, "", "unknown", "constructor", "__proto__", "toString", "hasOwnProperty",
    "tr-ultra-30tb ", "tr-ultra-30tb\n", 0, true, ["tr-ultra-30tb"], { id: "tr-ultra-30tb" },
    { toString() { return "tr-ultra-30tb"; } }]) {
    const result = plain(harness.invoke("applyPreset", "a".repeat(48), id));
    assert.deepEqual(Object.keys(result).sort(), ["config", "error", "ok", "status"]);
    assert.equal(result.ok, false);
    assert.equal(result.status, 400);
    assert.equal(typeof result.error, "string");
    assert(result.error.length > 0);
    assert.deepEqual(result.config.rules, []);
    assert.deepEqual(harness.writes, []);
  }
  const catalog = harness.invoke("presets");
  catalog.find(preset => preset.id === "tr-ultra-30tb").rules[0].to = NEXT_TARGET;
  const result = plain(harness.invoke("applyPreset", "a".repeat(48), "tr-ultra-30tb", [exactRule({ from: THIRTY, to: NEXT_TARGET })]));
  assert.equal(result.ok, true);
  assert.equal(result.status, 200);
  assert.equal(result.error, "");
  assert.deepEqual(withoutIds(result.config.rules), presetById("tr-ultra-30tb").rules);
  assert.deepEqual(harness.writes.map(write => write.key), [CONFIG_KEY]);
  assertStored(harness.storage, result.config.rules);
});

nodeTest("l’insertion de modèle reste unique et bornée quand chaque valeur aléatoire se répète", () => {
  const base = "rule-" + "0".repeat(16);
  const rules = Array.from({ length: 28 }, (_, index) => exactRule({
    id: index === 0 ? base : base + "-" + index, from: "g1.fixture.collision_" + index, enabled: index % 2 === 0
  }));
  const harness = engineHarness({ storage: withConfig(rules), random: () => 0 });
  // Le délai de la VM fait échouer rapidement ce test si les collisions provoquent une boucle sans limite.
  const applied = plain(harness.invoke("applyPreset", "a".repeat(48), "ultra-75p"));
  assert.equal(applied.status, 200);
  assert.equal(applied.config.rules.length, 30);
  assert.deepEqual(applied.config.rules.slice(0, 28), rules);
  assert.deepEqual(withoutIds(applied.config.rules.slice(28)), presetById("ultra-75p").rules);
  assert.equal(new Set(applied.config.rules.map(rule => rule.id)).size, 30);
  assert(applied.config.rules.every(rule => /^[a-z][a-z0-9-]{0,39}$/.test(rule.id)));
  assert.equal(harness.invoke("validateRules", applied.config.rules).ok, true);
  const repeated = plain(harness.invoke("applyPreset", applied.config.revision, "ultra-75p"));
  assert.equal(repeated.status, 200);
  assert.notEqual(repeated.config.revision, applied.config.revision);
  assert.deepEqual(repeated.config.rules, applied.config.rules);
  assert.deepEqual(harness.writes.map(write => write.key), [CONFIG_KEY, CONFIG_KEY]);
  assertStored(harness.storage, repeated.config.rules);
});

nodeTest("applyPreset signale péremption, invalidité, indisponibilité, dépassement et conflit d’écriture finale sans rien écrire", () => {
  const scenarios = [
    { options: { storage: withConfig(DEFAULT_RULES) }, revision: "b".repeat(48), status: 409 },
    { options: { storage: new Map([[CONFIG_KEY, "fixture-invalid-config"]]) }, revision: "invalid", status: 400 },
    { options: { storageAvailable: false }, revision: DEFAULT_REVISION, status: 503 },
    { options: { readAvailable: false }, revision: DEFAULT_REVISION, status: 503 },
    { options: { read() { throw new Error("fixture-read-failure"); } }, revision: DEFAULT_REVISION, status: 503 },
    { options: { storage: withConfig(Array.from({ length: 30 }, (_, index) => exactRule({ id: "limit-" + index, from: "g1.fixture.limit_" + index }))) },
      revision: "a".repeat(48), status: 400 }
  ];
  for (const scenario of scenarios) {
    const harness = engineHarness(scenario.options);
    const before = [...harness.storage];
    const result = plain(harness.invoke("applyPreset", scenario.revision, "tr-ultra-30tb"));
    assert.deepEqual(Object.keys(result).sort(), ["config", "error", "ok", "status"]);
    assert.equal(result.ok, false);
    assert.equal(result.status, scenario.status);
    assert.equal(typeof result.error, "string");
    assert(result.error.length > 0);
    assert.deepEqual(harness.writes, []);
    assert.deepEqual([...harness.storage], before);
  }
  const concurrent = storedConfig([...DEFAULT_RULES, exactRule()], { revision: "b".repeat(48) });
  const harness = engineHarness({
    storage: withConfig(DEFAULT_RULES),
    read(key, storage, calls) {
      if (calls.reads.length === 2) storage.set(key, JSON.stringify(concurrent));
      return storage.get(key) || null;
    }
  });
  const raced = plain(harness.invoke("applyPreset", "a".repeat(48), "tr-ultra-30tb"));
  assert.equal(raced.status, 409);
  assert.equal(raced.ok, false);
  assert.deepEqual(raced.config.rules, concurrent.rules);
  assert.equal(raced.config.revision, concurrent.revision);
  assert.deepEqual(harness.reads, [CONFIG_KEY, CONFIG_KEY]);
  assert.deepEqual(harness.writes, []);
  assert.equal(harness.storage.get(CONFIG_KEY), JSON.stringify(concurrent));
});

nodeTest("le nettoyage Pro conserve configuration renvoyée et stockage en cas de capacité dépassée ou conflit de révision", () => {
  const legacy = exactRule({ id: "legacy-pro-entry", from: TWENTY, to: TR_PRO_TARGET });
  const prefix = { ...DEFAULT_RULES[0], to: TR_PRO_TARGET };
  const fillers = Array.from({ length: 28 }, (_, index) =>
    exactRule({ id: "filler-" + index, from: "g1.fixture.filler_" + index }));
  for (const scenario of [
    { rules: [legacy, prefix, ...fillers], revision: "a".repeat(48), status: 400 },
    { rules: [legacy, prefix, ...fillers.slice(0, 27)], revision: "a".repeat(48), status: 400 },
    { rules: [legacy, prefix, exactRule({ id: "existing-monthly", from: PRO_MONTHLY, to: NEXT_TARGET, enabled: false }), ...fillers.slice(0, 27)], revision: "a".repeat(48), status: 400 },
    { rules: [legacy, prefix], revision: "b".repeat(48), status: 409 }
  ]) {
    const storage = legacyProStorage(scenario.rules);
    const harness = engineHarness({ storage });
    const current = harness.invoke("read");
    const snapshot = plain(current);
    const before = [...storage];
    const result = plain(harness.invoke("applyPreset", scenario.revision, "pro-1yuan"));
    assert.equal(result.ok, false);
    assert.equal(result.status, scenario.status);
    assert.deepEqual(result.config, snapshot, "une fusion échouée doit renvoyer l’ancienne ligne active d’origine");
    assert.deepEqual(plain(current), snapshot);
    assert.deepEqual(harness.writes, []);
    assert.deepEqual([...storage], before);
  }
  const rules = [legacy, prefix];
  const concurrent = storedConfig([...rules, exactRule()], { revision: "b".repeat(48) });
  const storage = legacyProStorage(rules);
  const history = [storage.get(SCAN_KEY), storage.get(TEST_KEY)];
  const harness = engineHarness({
    storage,
    read(key, current, calls) {
      if (calls.reads.length === 2) current.set(key, JSON.stringify(concurrent));
      return current.get(key) || null;
    }
  });
  const result = plain(harness.invoke("applyPreset", "a".repeat(48), "pro-1yuan"));
  assert.equal(result.status, 409);
  assert.equal(result.ok, false);
  assert.deepEqual(result.config.rules, concurrent.rules);
  assert.equal(result.config.revision, concurrent.revision);
  assert.deepEqual(harness.writes, []);
  assert.equal(storage.get(CONFIG_KEY), JSON.stringify(concurrent));
  assert.deepEqual([storage.get(SCAN_KEY), storage.get(TEST_KEY)], history);
});

nodeTest("isLegacyProRule reconnaît uniquement les deux anciennes routes Gemini indépendamment de leur activation", () => {
  const harness = engineHarness();
  for (const [match, from] of [["exact", TWENTY], ["prefix", "g1.ios.2tb."]]) {
    for (const enabled of [undefined, false, true]) {
      const rule = Object.freeze({ match, from, to: TR_PRO_TARGET, enabled });
      assert.equal(harness.invoke("isLegacyProRule", rule), true);
      for (const change of [
        { to: TARGET }, { to: TURKEY_TWENTY_TARGET }, { to: NEXT_TARGET },
        { to: TR_PRO_TARGET + ".extra" }, { to: undefined },
        { match: match === "exact" ? "prefix" : "exact" }, { match: "Exact" }, { match: undefined },
        { from: from + ".extra" }, { from: PRO_MONTHLY }, { from: AI_MONTHLY }, { from: THIRTY }, { from: undefined }
      ]) {
        assert.equal(harness.invoke("isLegacyProRule", { ...rule, ...change }), false, JSON.stringify({ ...rule, ...change }));
      }
    }
  }
  for (const rule of [undefined, null, false, 0, "", {}, [], "g1.ios.20tb.m.v2"]) {
    assert.equal(harness.invoke("isLegacyProRule", rule), false);
  }
  assert.deepEqual(harness.reads, []);
  assert.deepEqual(harness.writes, []);
});

nodeTest("les échecs de persistance Pro conservent les deux anciennes routes actives et renvoient la configuration actuelle inchangée", () => {
  const rules = [
    exactRule({ id: "legacy-twenty", from: TWENTY, to: TR_PRO_TARGET }),
    { ...DEFAULT_RULES[0], to: TR_PRO_TARGET },
    exactRule({ id: "existing-monthly", from: PRO_MONTHLY, to: NEXT_TARGET, enabled: false }),
    DEFAULT_RULES[2]
  ];
  for (const fault of [
    { writeAvailable: false },
    { write() { return false; } },
    { write() { throw new Error("fixture-pro-write"); } },
    { write() { return true; } }
  ]) {
    const storage = legacyProStorage(rules, "g1-acq-v7.12-mappings");
    const harness = engineHarness({ storage, ...fault });
    const current = harness.invoke("read");
    const snapshot = plain(current);
    const before = [...storage];
    const result = plain(harness.invoke("applyPreset", current.revision, "pro-1yuan"));
    assert.equal(result.ok, false);
    assert.equal(result.status, 503);
    assert.deepEqual(result.config, snapshot);
    assert.deepEqual(plain(current), snapshot);
    assert.deepEqual([...storage], before);
    assert.equal(harness.writes.length, fault.writeAvailable === false ? 0 : 1);
    for (const write of harness.writes) {
      assert.equal(write.key, CONFIG_KEY);
      const attempted = JSON.parse(write.value);
      assert.deepEqual(attempted.rules.slice(0, 2), rules.slice(0, 2).map(rule => ({ ...rule, enabled: false })));
      assert.deepEqual(attempted.rules[2], { ...rules[2], to: TR_PRO_TARGET, enabled: true });
      assert.deepEqual(attempted.rules[3], rules[3]);
      assertPresetRules(attempted, presetById("pro-1yuan"));
      assert.equal(attempted.rules.length, 5);
    }
  }
});

nodeTest("les blocs générés et copies des correspondances partagent le vrai moteur et --check reste en lecture seule", () => {
  const enginePath = path.join(root, "lib/mapping-config.js");
  const engine = fs.readFileSync(enginePath, "utf8").trimEnd();
  const begin = "// BEGIN GENERATED MAPPING CONFIG";
  const end = "// END GENERATED MAPPING CONFIG";
  for (const name of ["g1-acq.js", "g1-sku-report.js"]) {
    const source = sources[name];
    assert.equal(source.split(begin).length, 2, name);
    assert.equal(source.split(end).length, 2, name);
    const embedded = source.slice(source.indexOf(begin) + begin.length + 1, source.indexOf(end));
    assert.equal(embedded.trimEnd(), engine, name);
  }
  for (const [canonical, alias] of [["g1-acq.js", "g1-acq-discount.js"], ["g1-sku-report.js", "g1-sku-report-discount.js"]]) {
    assert.equal(sources[alias], "/* Généré depuis " + canonical + " par tools/build-variants.cjs. */\n" + sources[canonical]);
  }
  const paths = [enginePath, ...Object.keys(sources).map(name => path.join(root, name))];
  const before = paths.map(file => ({ contents: fs.readFileSync(file, "utf8"), mtime: fs.statSync(file).mtimeMs }));
  const checked = spawnSync(process.execPath, [path.join(root, "tools/build-variants.cjs"), "--check"], { cwd: root, encoding: "utf8", timeout: 10000 });
  assert.equal(checked.status, 0, checked.stdout + checked.stderr);
  assert.deepEqual(paths.map(file => ({ contents: fs.readFileSync(file, "utf8"), mtime: fs.statSync(file).mtimeMs })), before);
});
