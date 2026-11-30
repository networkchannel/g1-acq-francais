/* Généré depuis g1-sku-report.js par tools/build-variants.cjs. */
/* Rapport exclusivement local fourni par un script http-request Shadowrocket. */
"use strict";

(function () {
  var ROOT = "https://one.google.com/g1-sku-report";
  var VERSION = "v7.13.0-fr.1";
  var COLLECTOR_VERSION = "g1-acq-v7.13-mappings";
  var MODE_NAMES = {
    discount75: "Ultra : 3 mois à −75 % (25 % à payer)",
    custom: "Correspondances manuelles",
    trial: "Ultra : essai gratuit d’un mois prioritaire (ancien mode)",
    discount: "Ultra : 3 mois à −90 % prioritaires (ancien mode)"
  };
  var DEFAULT_TARGET = "g1.2tb.ai.12months_ip_90p";
  var LEGACY_TARGET = "g1.2tb.ai.annual";
  var SCAN_KEY = "g1.sku.scan.v1";
  var TEST_KEY = "g1.pro.annual.test.v1";

  // BEGIN GENERATED MAPPING CONFIG
/* Configuration locale des correspondances partagée entre l’exécution et le contrôleur du rapport. */
function createG1MappingConfig(store) {
  "use strict";

  var KEY = "g1.sku.mappings.v1";
  var LIMIT = 30;
  var DEFAULT_REVISION = "defaults-75p-v1";
  var SOURCE_PREFIX = "g1.ios.2tb.";
  var PRO_TARGET = "com.google.gemini.2tb.ai.m.3month_ip_99p";
  var READ_ERROR = "Le stockage local des correspondances est indisponible. Cette réponse reste inchangée.";
  var CONFIG_ERROR = "Le format des correspondances est invalide. La réécriture est suspendue ; rétablissez les valeurs par défaut avant de modifier les règles.";
  var WRITE_ERROR = "La vérification après écriture a échoué. Actualisez la page pour consulter la configuration actuelle.";
  var REVISION_ERROR = "La configuration a changé : rien n’a été enregistré. Les dernières règles ont été chargées ; reprenez vos modifications.";
  var RULE_FIELDS = ["id", "match", "from", "to", "enabled"];
  var RECORD_FIELDS = ["schemaVersion", "revision", "updatedAt", "customized", "rules"];

  function defaults() {
    return [
      { id: "default-2tb", match: "prefix", from: SOURCE_PREFIX, to: "g1.2tb.ai.12months_ip_90p", enabled: true },
      { id: "default-20tb", match: "exact", from: "g1.ios.20tb.m.v2", to: "g1.20tb.3months_ip_75p.acq", enabled: true },
      { id: "default-30tb", match: "exact", from: "g1.ios.30tb.ai.pro.m", to: "g1.ai.ultra.3months_ip_75p.acq", enabled: true }
    ];
  }

  function presets() {
    return [
      {
        id: "pro-1yuan",
        title: "Pro à 1 yuan · vérification des SKU mensuels",
        description: "Associe l’ancien SKU Pro mensuel et un SKU candidat IA mensuel déjà collecté. L’offre associée à ce candidat reste à vérifier sur appareil ; consultez l’écran d’achat pour le prix et la période.",
        rules: [
          { match: "exact", from: "g1.ios.2tb.ai.m", to: PRO_TARGET, enabled: true },
          { match: "exact", from: "g1.ios.ai.2tb.m.ip_3mo_75p.acq", to: PRO_TARGET, enabled: true }
        ]
      },
      {
        id: "tr-ultra-20tb",
        title: "Turquie 20 To · prix relevé : 1 989,99 TRY",
        description: "Ancien SKU iOS 20 To. Un prix de 1 989,99 livres turques figure dans des relevés publics ; vérifiez le montant et la période dans l’App Store.",
        rules: [
          { match: "exact", from: "g1.ios.20tb.m.v2", to: "g1.ios.20tb.m", enabled: true }
        ]
      },
      {
        id: "tr-ultra-30tb",
        title: "Turquie 30 To · prix relevé : 2 949,99 TRY",
        description: "Ancien SKU iOS 30 To. Des relevés publics font état d’un prix affiché de 2 949,99 livres turques ; vérifiez le montant et la période dans l’App Store.",
        rules: [
          { match: "exact", from: "g1.ios.30tb.ai.pro.m", to: "g1.ios.30tb.m", enabled: true }
        ]
      },
      {
        id: "ultra-75p",
        title: "Ultra 20 To et 30 To · 3 mois à −75 %",
        description: "Bascule ensemble les offres 20 To et 30 To vers les cibles 75p existantes : 75 % de réduction, soit 25 % du prix à payer.",
        rules: [
          { match: "exact", from: "g1.ios.20tb.m.v2", to: "g1.20tb.3months_ip_75p.acq", enabled: true },
          { match: "exact", from: "g1.ios.30tb.ai.pro.m", to: "g1.ai.ultra.3months_ip_75p.acq", enabled: true }
        ]
      },
      {
        id: "pro-12months-90p",
        title: "2 To et Pro · 12 mois à −90 %",
        description: "Utilise le préfixe 2 To et la cible promotionnelle sur 12 mois existants. La période du produit est celle affichée sur l’écran d’achat de l’App Store.",
        rules: [
          { match: "prefix", from: SOURCE_PREFIX, to: "g1.2tb.ai.12months_ip_90p", enabled: true }
        ]
      }
    ];
  }

  function isLegacyProRule(rule) {
    return !!rule && rule.to === PRO_TARGET &&
      ((rule.match === "exact" && rule.from === "g1.ios.20tb.m.v2") ||
       (rule.match === "prefix" && rule.from === SOURCE_PREFIX));
  }

  function validSku(value) {
    return typeof value === "string" &&
      /^(?:g1\.|com\.google\.(?:one|gemini)\.)[A-Za-z0-9._-]{0,159}[A-Za-z0-9_-]$(?![\s\S])/.test(value);
  }

  function validPrefix(value) {
    return typeof value === "string" &&
      /^(?:g1\.|com\.google\.(?:one|gemini)\.)[A-Za-z0-9._-]{1,159}\.$(?![\s\S])/.test(value);
  }

  function hasFields(value, fields, allowExtra) {
    if (!value || typeof value !== "object" || Array.isArray(value)) return false;
    return (allowExtra || Object.keys(value).length === fields.length) && fields.every(function (field) {
      return Object.prototype.hasOwnProperty.call(value, field);
    });
  }

  function invalidRules(error) {
    return { ok: false, rules: [], error: error };
  }

  function validateRules(value) {
    if (!Array.isArray(value) || value.length > LIMIT) {
      return invalidRules("Les correspondances doivent former une liste de 30 règles au maximum.");
    }
    var rules = [];
    var ids = Object.create(null);
    var sources = Object.create(null);
    for (var index = 0; index < value.length; index += 1) {
      var rule = value[index];
      if (!hasFields(rule, RULE_FIELDS) || typeof rule.id !== "string" ||
          !/^[a-z][a-z0-9-]{0,39}$(?![\s\S])/.test(rule.id) ||
          (rule.match !== "exact" && rule.match !== "prefix") ||
          !(rule.match === "exact" ? validSku(rule.from) : validPrefix(rule.from)) ||
          !validSku(rule.to) || typeof rule.enabled !== "boolean") {
        return invalidRules("Saisissez un SKU complet. Un préfixe doit se terminer par un point ; la cible doit commencer par g1., com.google.one. ou com.google.gemini.");
      }
      if (rule.from === rule.to) return invalidRules("Le SKU source et le SKU cible sont identiques. Saisissez une autre cible.");
      if (ids[rule.id]) return invalidRules("Un identifiant de règle est en double. Actualisez la page de gestion, puis réessayez.");
      var source = rule.match + ": " + rule.from;
      if (sources[source]) return invalidRules("Ce SKU source existe déjà avec ce type de correspondance. Modifiez la règle existante.");
      ids[rule.id] = true;
      sources[source] = true;
      rules.push({ id: rule.id, match: rule.match, from: rule.from, to: rule.to, enabled: rule.enabled });
    }
    return { ok: true, rules: rules, error: "" };
  }

  function randomHex(length) {
    var value = "";
    for (var index = 0; index < length; index += 1) value += Math.floor(Math.random() * 16).toString(16);
    return value;
  }

  function newId() {
    return "rule-" + randomHex(16);
  }

  function configState(status, revision, updatedAt, customized, rules, error) {
    var target = "";
    rules.some(function (rule) {
      if (rule.enabled && rule.match === "prefix" && rule.from === SOURCE_PREFIX) {
        target = rule.to;
        return true;
      }
      return false;
    });
    return {
      status: status,
      revision: revision,
      updatedAt: updatedAt,
      mode: status === "default" ? "discount75" : status === "custom" ? "custom" : "",
      customized: customized,
      rules: rules,
      target: target,
      targetOrigin: target ? customized ? "user-configured" : "user-specified" : "",
      error: error
    };
  }

  function failedState(status) {
    return configState(status, status, "", false, [], status === "invalid" ? CONFIG_ERROR : READ_ERROR);
  }

  function validTime(value) {
    return typeof value === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$(?![\s\S])/.test(value) &&
      isFinite(Date.parse(value)) && new Date(value).toISOString() === value;
  }

  function read() {
    var raw;
    try {
      if (!store || typeof store.read !== "function") return failedState("unavailable");
      raw = store.read(KEY);
    } catch (error) {
      return failedState("unavailable");
    }
    if (raw === null || typeof raw === "undefined" || raw === "") {
      return configState("default", DEFAULT_REVISION, "", false, defaults(), "");
    }
    try {
      if (typeof raw !== "string") return failedState("invalid");
      var saved = JSON.parse(raw);
      if (!hasFields(saved, RECORD_FIELDS, true) || saved.schemaVersion !== 1 ||
          typeof saved.revision !== "string" || !/^[a-f0-9]{48}$(?![\s\S])/.test(saved.revision) ||
          !validTime(saved.updatedAt) || typeof saved.customized !== "boolean") {
        return failedState("invalid");
      }
      var checked = validateRules(saved.rules);
      if (!checked.ok || (!saved.customized && checked.rules.length !== 0)) return failedState("invalid");
      return configState(saved.customized ? "custom" : "default", saved.revision, saved.updatedAt,
        saved.customized, saved.customized ? checked.rules : defaults(), "");
    } catch (error) {
      return failedState("invalid");
    }
  }

  function saveResult(status, error, config) {
    return { ok: status === 200, status: status, error: error, config: config };
  }

  function save(expectedRevision, rules, restore) {
    var current = read();
    if (current.status === "unavailable") return saveResult(503, READ_ERROR, current);
    if (typeof expectedRevision !== "string" || expectedRevision !== current.revision) {
      return saveResult(409, REVISION_ERROR, current);
    }
    if (current.status === "invalid" && restore !== true) return saveResult(400, CONFIG_ERROR, current);
    var checked = restore === true ? { ok: true, rules: [] } : validateRules(rules);
    if (!checked.ok) return saveResult(400, checked.error, current);
    try {
      if (!store || typeof store.write !== "function") return saveResult(503, WRITE_ERROR, current);
    } catch (error) {
      return saveResult(503, WRITE_ERROR, current);
    }

    var revision = randomHex(48);
    // Renouveler l’identifiant de modification même si la source aléatoire répète une valeur.
    if (revision === current.revision) {
      revision = revision.slice(0, 47) + ((parseInt(revision.charAt(47), 16) + 1) % 16).toString(16);
    }
    var saved = {
      schemaVersion: 1,
      revision: revision,
      updatedAt: new Date().toISOString(),
      customized: restore !== true,
      rules: checked.rules
    };
    var written = false;
    try {
      written = store.write(JSON.stringify(saved), KEY);
    } catch (error) {
      written = false;
    }
    var verified = read();
    var expectedRules = saved.customized ? saved.rules : defaults();
    if (!written || verified.status !== (saved.customized ? "custom" : "default") ||
        verified.revision !== saved.revision || verified.updatedAt !== saved.updatedAt ||
        verified.customized !== saved.customized || JSON.stringify(verified.rules) !== JSON.stringify(expectedRules)) {
      return saveResult(503, WRITE_ERROR, verified);
    }
    return saveResult(200, "", verified);
  }

  function applyPreset(expectedRevision, presetId) {
    var current = read();
    if (current.status === "unavailable") return saveResult(503, READ_ERROR, current);
    if (typeof expectedRevision !== "string" || expectedRevision !== current.revision) {
      return saveResult(409, REVISION_ERROR, current);
    }
    if (current.status === "invalid") return saveResult(400, CONFIG_ERROR, current);

    var selected = null;
    presets().some(function (preset) {
      if (preset.id !== presetId) return false;
      selected = preset;
      return true;
    });
    if (!selected) return saveResult(400, "Ce modèle de correspondances n’existe pas. Actualisez la page de gestion, puis réessayez.", current);

    var rules = current.rules.slice();
    var ids = Object.create(null);
    var positions = Object.create(null);
    rules.forEach(function (rule, index) {
      ids[rule.id] = true;
      positions[rule.match + ": " + rule.from] = index;
      // Désactiver uniquement les anciennes routes du modèle Pro, dans le même enregistrement atomique.
      if (presetId === "pro-1yuan" && rule.enabled && isLegacyProRule(rule)) {
        rules[index] = { id: rule.id, match: rule.match, from: rule.from, to: rule.to, enabled: false };
      }
    });
    selected.rules.forEach(function (rule) {
      var source = rule.match + ": " + rule.from;
      var position = positions[source];
      var id;
      if (typeof position === "number") {
        id = rules[position].id;
      } else {
        var base = newId();
        id = base;
        // Au plus rules.length candidats sont occupés, même si les valeurs aléatoires se répètent.
        for (var suffix = 1; suffix <= rules.length && ids[id]; suffix += 1) id = base + "-" + suffix;
        ids[id] = true;
        position = rules.length;
        positions[source] = position;
      }
      rules[position] = { id: id, match: rule.match, from: rule.from, to: rule.to, enabled: true };
    });

    var checked = validateRules(rules);
    if (!checked.ok) return saveResult(400, checked.error, current);
    return save(expectedRevision, checked.rules, false);
  }

  function resolve(id, state) {
    if (!validSku(id) || !state || (state.status !== "default" && state.status !== "custom") ||
        !Array.isArray(state.rules)) return null;
    var selected = null;
    for (var index = 0; index < state.rules.length; index += 1) {
      var rule = state.rules[index];
      if (!rule.enabled) continue;
      if (rule.match === "exact" && rule.from === id) return rule;
      if (rule.match === "prefix" && id.length > rule.from.length && id.indexOf(rule.from) === 0 &&
          (!selected || rule.from.length > selected.from.length)) selected = rule;
    }
    return selected;
  }

  return {
    key: KEY,
    limit: LIMIT,
    defaults: defaults,
    presets: presets,
    isLegacyProRule: isLegacyProRule,
    validSku: validSku,
    validateRules: validateRules,
    newId: newId,
    read: read,
    save: save,
    applyPreset: applyPreset,
    resolve: resolve
  };
}
// END GENERATED MAPPING CONFIG

  var url = typeof $request === "object" && $request ? $request.url : "";
  if (typeof url !== "string" || !/^https:\/\/one\.google\.com\/g1-sku-report\/?(?:\?|$)/.test(url)) {
    $done({});
    return;
  }
  var headers = {
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": "no-store",
    "X-G1-Report-Version": VERSION,
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; form-action " + ROOT
  };
  var method = typeof $request.method === "undefined" ? "GET" : String($request.method).toUpperCase();
  if ((method !== "GET" && method !== "POST") || (method === "GET" && query("action") !== null)) {
    headers.Allow = "GET, POST";
    problem(405, "Pour modifier les correspondances, utilisez les boutons Enregistrer, Supprimer ou Rétablir les correspondances par défaut de cette page.");
    return;
  }
  var exportJSON = method === "GET" && /(?:\?|&)format=json(?:&|$)/.test(url);
  var storage = typeof $persistentStore !== "undefined" ? $persistentStore : null;
  var storageAvailable = !!(storage && typeof storage.read === "function");
  var engine = createG1MappingConfig(storage);
  var config = engine.read();
  var presetCatalog = engine.presets();
  var responseStatus = 200;
  var actionError = "";
  var formDraft = null;
  var clearMessage = "";

  if (method === "POST") {
    // Seuls ces champs de métadonnées sont lus ; cookies et authentification ne sont pas utilisés.
    var origin = requestHeader("origin");
    var fetchSite = requestHeader("sec-fetch-site");
    if (typeof origin !== "string" || origin.toLowerCase() !== "https://one.google.com" ||
        (typeof fetchSite !== "undefined" && (typeof fetchSite !== "string" || fetchSite.toLowerCase() !== "same-origin"))) {
      problem(403, "Envoyez les modifications depuis la page locale de gestion des SKU, en gardant le module Shadowrocket activé.");
      return;
    }
    var contentType = requestHeader("content-type");
    if (typeof contentType !== "string" ||
        !/^application\/x-www-form-urlencoded(?:\s*;\s*charset\s*=\s*(?:utf-8|\"utf-8\"))?\s*$/i.test(contentType)) {
      problem(415, "La demande d’enregistrement doit utiliser le format du formulaire de cette page.");
      return;
    }
    var body = $request.body;
    if (typeof body !== "string") {
      problem(400, "Le contenu du formulaire n’a pas été reçu. Mettez le module à jour et rouvrez la page de gestion.");
      return;
    }
    try {
      if (body.length > 20000 || encodeURIComponent(body).replace(/%[0-9A-F]{2}/g, "x").length > 20000) {
        problem(413, "Ce formulaire dépasse 20 Ko. Enregistrez les correspondances une par une.");
        return;
      }
    } catch (error) {
      problem(400, "L’encodage du formulaire est invalide. Saisissez à nouveau les valeurs, puis envoyez le formulaire.");
      return;
    }
    var parsed = parseForm(body);
    if (!parsed.ok) {
      problem(400, parsed.error);
      return;
    }
    var fields = parsed.fields;
    if (fields.action !== "upsert" && fields.action !== "delete" && fields.action !== "reset" && fields.action !== "preset") {
      problem(400, "L’action du formulaire n’est pas reconnue. Rouvrez la page de gestion.");
      return;
    }
    if (fields.action === "preset" ? Object.keys(fields).length !== 3 ||
        !Object.prototype.hasOwnProperty.call(fields, "revision") ||
        !Object.prototype.hasOwnProperty.call(fields, "preset") :
        Object.prototype.hasOwnProperty.call(fields, "preset")) {
      problem(400, "Les champs du formulaire de modèle ne sont pas reconnus. Rouvrez la page de gestion.");
      return;
    }
    var result = changeMapping(fields);
    if (result.ok) {
      headers.Location = ROOT + "?notice=" + (fields.action === "preset" ? "preset" :
        fields.action === "reset" ? "reset" : fields.action === "delete" ? "deleted" : "saved");
      $done({ response: { status: 303, headers: headers, body: "" } });
      return;
    }
    responseStatus = result.status;
    actionError = result.error;
    config = engine.read();
    if (responseStatus === 409) formDraft = null;
  } else if (!exportJSON && /(?:\?|&)clear=1(?:&|$)/.test(url)) {
    try {
      var scanCleared = storage.write("{}", SCAN_KEY);
      var testCleared = storage.write("{}", TEST_KEY);
      clearMessage = scanCleared && testCleared ? "Les deux historiques locaux de cet outil ont été effacés. Les correspondances sont conservées." : "L’effacement des historiques locaux n’a pas abouti.";
    } catch (error) {
      clearMessage = "L’interface de stockage local est indisponible.";
    }
  }

  function query(name) {
    var pieces = url.indexOf("?") < 0 ? [] : url.slice(url.indexOf("?") + 1).split("#")[0].split("&");
    for (var i = 0; i < pieces.length; i++) {
      var at = pieces[i].indexOf("=");
      try {
        if (decodeURIComponent((at < 0 ? pieces[i] : pieces[i].slice(0, at)).replace(/\+/g, " ")) === name) {
          return decodeURIComponent((at < 0 ? "" : pieces[i].slice(at + 1)).replace(/\+/g, " "));
        }
      } catch (error) { return null; }
    }
    return null;
  }
  function requestHeader(name) {
    var source = $request.headers;
    if (!source || typeof source !== "object") return undefined;
    var names = Object.keys(source).filter(function (key) { return key.toLowerCase() === name; });
    if (!names.length) return undefined;
    return names.length === 1 && typeof source[names[0]] === "string" ? source[names[0]] : null;
  }
  function problem(code, message) {
    headers["Content-Type"] = "application/json; charset=utf-8";
    $done({ response: { status: code, headers: headers, body: JSON.stringify({ error: message }) } });
  }
  function parseForm(value) {
    var out = Object.create(null);
    var allowed = ["action", "revision", "id", "match", "from", "to", "enabled", "preset"];
    var parts = value.split("&");
    for (var i = 0; i < parts.length; i++) {
      var at = parts[i].indexOf("=");
      var key;
      var val;
      try {
        key = decodeURIComponent((at < 0 ? parts[i] : parts[i].slice(0, at)).replace(/\+/g, " "));
        val = decodeURIComponent((at < 0 ? "" : parts[i].slice(at + 1)).replace(/\+/g, " "));
      } catch (error) { return { ok: false, error: "L’encodage du formulaire est invalide. Saisissez à nouveau les valeurs, puis envoyez le formulaire." }; }
      if (allowed.indexOf(key) === -1 || Object.prototype.hasOwnProperty.call(out, key)) {
        return { ok: false, error: "Des champs du formulaire sont en double ou inconnus. Rouvrez la page de gestion." };
      }
      out[key] = val;
    }
    return { ok: true, fields: out };
  }
  function changeMapping(fields) {
    if (fields.action === "preset") return engine.applyPreset(fields.revision, fields.preset);
    if (fields.revision !== config.revision) {
      return { ok: false, status: 409, error: "La configuration a changé : rien n’a été enregistré. Les dernières règles ont été chargées ; reprenez vos modifications." };
    }
    if (fields.action === "reset") return engine.save(fields.revision, [], true);
    if (config.status !== "default" && config.status !== "custom") {
      return { ok: false, status: config.status === "unavailable" ? 503 : 409,
        error: "La configuration des correspondances est indisponible. Rétablissez les valeurs par défaut avant de modifier les règles." };
    }
    var id = fields.id || "";
    var index = -1;
    var rules = config.rules.slice();
    rules.forEach(function (rule, position) { if (rule.id === id) index = position; });
    if (id && index === -1) return { ok: false, status: 400, error: "Cette règle n’existe plus. Actualisez la page avant de reprendre vos modifications." };
    if (fields.action === "delete") {
      if (index === -1) return { ok: false, status: 400, error: "Utilisez le bouton Supprimer d’une règle existante." };
      rules.splice(index, 1);
    } else {
      formDraft = {
        id: id, match: fields.match || "", from: typeof fields.from === "string" ? fields.from.trim() : "",
        to: typeof fields.to === "string" ? fields.to.trim() : "", enabled: fields.enabled === "1"
      };
      if (typeof fields.enabled !== "undefined" && fields.enabled !== "1") {
        return { ok: false, status: 400, error: "L’état d’activation n’est pas reconnu. Cochez à nouveau la case, puis enregistrez." };
      }
      var rule = { id: id || engine.newId(), match: formDraft.match, from: formDraft.from,
        to: formDraft.to, enabled: formDraft.enabled };
      if (index < 0) rules.push(rule); else rules[index] = rule;
    }
    return engine.save(fields.revision, rules, false);
  }

  function load(key) {
    if (!storageAvailable) return {};
    try {
      var value = JSON.parse($persistentStore.read(key) || "{}");
      return value && value.schemaVersion === 1 ? value : {};
    } catch (error) {
      return {};
    }
  }
  function text(value, length) {
    return typeof value === "string" ? value.slice(0, length || 180) : "";
  }
  function mode(value) {
    return value === "discount75" || value === "custom" || value === "trial" || value === "discount" ? value : "";
  }
  function modeName(value) {
    return mode(value) ? MODE_NAMES[value] : "Non renseigné";
  }
  function count(value) {
    var number = Number(value);
    return isFinite(number) && number > 0 ? Math.floor(number) : 0;
  }
  function sku(value) {
    return typeof value === "string" && /^(?:g1\.|com\.google\.(?:one|gemini)\.)[A-Za-z0-9._-]{1,160}$/.test(value) ? value : "";
  }
  function rows(value, withTime, defaultTarget) {
    if (!Array.isArray(value)) return [];
    return value.slice(0, 300).filter(function (row) {
      return row && typeof row.id === "string" &&
        /^(?:g1\.|com\.google\.(?:one|gemini)\.)[A-Za-z0-9._-]{1,160}$/.test(row.id);
    }).map(function (row) {
      var out = { id: row.id, count: count(row.count) };
      if (withTime) {
        out.lastSeen = text(row.lastSeen, 32);
      } else {
        out.to = sku(row.to) || (row.id.indexOf("g1.ios.2tb.") === 0 ? defaultTarget || "" : "");
        out.fallback = row.fallback === true;
      }
      return out;
    }).sort(function (a, b) { return a.id < b.id ? -1 : a.id > b.id ? 1 : 0; });
  }

  var scanStatuses = {
    "new-skus": "Nouveaux identifiants détectés et enregistrés",
    "known-skus": "Réponse reçue : identifiants déjà enregistrés",
    "no-skus": "Réponse textuelle reçue : aucun identifiant de produit",
    "limit-reached": "Nouveaux identifiants reçus : capacité de collecte atteinte",
    "non-text": "Réponse reçue : contenu non textuel, impossible à analyser"
  };
  var scanPaths = ["/", "/ai", "/plans", "/_/…/data/batchexecute", "[autre chemin de one.google.com]"];
  function recent(value) {
    if (!Array.isArray(value)) return [];
    return value.slice(-10).filter(function (event) {
      return event && typeof event.at === "string" &&
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(event.at) &&
        (event.bodyType === "text" || event.bodyType === "non-text") &&
        Object.prototype.hasOwnProperty.call(scanStatuses, event.status);
    }).map(function (event) {
      return {
        at: event.at,
        path: scanPaths.indexOf(event.path) !== -1 ? event.path : "[autre chemin de one.google.com]",
        bodyType: event.bodyType,
        status: event.status,
        candidateCount: count(event.candidateCount),
        addedCount: count(event.addedCount),
        omittedCount: count(event.omittedCount)
      };
    });
  }

  var scanRaw = load(SCAN_KEY);
  var testRaw = load(TEST_KEY);
  var recordedTarget = sku(testRaw.target);
  if (!recordedTarget && /^(?:pro-annual-test-v[12]|g1-acq-v7(?:\.0|\.1)?)$/.test(testRaw.version || "")) {
    recordedTarget = LEGACY_TARGET;
  }
  var matchedFrom = rows(testRaw.matchedFrom, false, recordedTarget);
  // Les compteurs des modèles exigent une cible explicitement enregistrée, sans inférence historique.
  var executedRows = rows(testRaw.matchedFrom, false, "").filter(function (row) {
    return engine.validSku(row.id) && engine.validSku(row.to);
  });
  if (!recordedTarget && !Object.prototype.hasOwnProperty.call(testRaw, "mappingRevision")) {
    matchedFrom.some(function (row) {
      if (row.id.indexOf("g1.ios.2tb.") === 0 && row.to) {
        recordedTarget = row.to;
        return true;
      }
      return false;
    });
  }
  var annualHitCount = typeof testRaw.annualHitCount === "number" ? count(testRaw.annualHitCount) :
    matchedFrom.reduce(function (total, row) {
      return total + (row.id.indexOf("g1.ios.2tb.") === 0 ? row.count : 0);
    }, 0);
  var storedOrigin = text(testRaw.targetOrigin, 32);
  var targetOrigin = recordedTarget && /^(?:user-specified|user-configured|pattern-derived|legacy)$/.test(storedOrigin) ?
    storedOrigin : recordedTarget === DEFAULT_TARGET ? "user-specified" :
      recordedTarget === LEGACY_TARGET ? "legacy" : "";
  var report = {
    schemaVersion: 1,
    reportVersion: VERSION,
    configuredMode: config.mode,
    configuredTarget: config.target,
    storageAvailable: storageAvailable,
    mappingConfig: {
      status: config.status, revision: config.revision, updatedAt: config.updatedAt,
      mode: config.mode, customized: config.customized, rules: config.rules,
      target: config.target, targetOrigin: config.targetOrigin, error: config.error, limit: engine.limit
    },
    scan: {
      version: text(scanRaw.version, 32),
      mode: mode(scanRaw.mode),
      updatedAt: text(scanRaw.updatedAt, 32),
      scannedResponses: count(scanRaw.scannedResponses),
      matchedResponses: count(scanRaw.matchedResponses),
      nonTextResponses: count(scanRaw.nonTextResponses),
      recentResponses: recent(scanRaw.recentResponses),
      truncated: scanRaw.truncated === true,
      limit: 300,
      skus: rows(scanRaw.skus, true)
    },
    test: {
      version: text(testRaw.version, 32),
      mode: mode(testRaw.mode),
      updatedAt: text(testRaw.updatedAt, 32),
      mappingRevision: text(testRaw.mappingRevision, 64),
      mappingUpdatedAt: text(testRaw.mappingUpdatedAt, 32),
      mappingStatus: ["default", "custom", "invalid", "unavailable"].indexOf(testRaw.mappingStatus) !== -1 ? testRaw.mappingStatus : "",
      sourcePrefix: "g1.ios.2tb.",
      target: recordedTarget,
      targetOrigin: targetOrigin,
      status: text(testRaw.status, 32),
      hitCount: count(testRaw.hitCount),
      annualHitCount: annualHitCount,
      matchedFrom: matchedFrom
    }
  };

  console.log("[g1-sku-report] " + VERSION + " " + (exportJSON ? "json" : "html") +
    " storage=" + (storageAvailable ? "ready" : "unavailable") + " candidates=" + report.scan.skus.length);
  if (exportJSON) {
    headers["Content-Type"] = "application/json; charset=utf-8";
    headers["Content-Disposition"] = 'attachment; filename="g1-sku-report.json"';
    $done({ response: { status: 200, headers: headers, body: JSON.stringify(report, null, 2) } });
    return;
  }

  function escape(value) {
    return String(value).replace(/[&<>"']/g, function (character) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[character];
    });
  }
  function fallbackName(row) {
    if (!row.fallback) return "Non";
    var discount = /_ip_(\d+p)\.acq$/.exec(row.to || "");
    return discount ? discount[1] : "Oui";
  }
  function table(items, withTime) {
    if (!items.length) return "<p>Aucun enregistrement pour le moment.</p>";
    return "<div class=scroll><table><thead><tr><th>Identifiant complet du produit</th><th>Occurrences</th>" +
      (withTime ? "<th>Dernière détection (UTC)</th><th>Ajouter une correspondance</th>" : "<th>SKU cible effectivement utilisé</th><th>Offre de secours</th>") + "</tr></thead><tbody>" +
      items.map(function (row) {
        return "<tr><td><code>" + escape(row.id) + "</code></td><td>" + row.count + "</td>" +
          (withTime ? "<td>" + escape(row.lastSeen) + "</td><td><a href=\"" + ROOT + "?from=" + escape(encodeURIComponent(row.id)) + "#new-mapping\">Utiliser comme SKU source</a></td>" :
            "<td><code>" + escape(row.to || "Non renseigné") + "</code></td><td>" + fallbackName(row) + "</td>") + "</tr>";
      }).join("") + "</tbody></table></div>";
  }
  function recentTable(events) {
    if (!events.length) return "<p>Aucun historique par réponse. Les anciennes données de collecte ne contiennent pas ce diagnostic.</p>";
    return "<div class=scroll><table><thead><tr><th>Date et heure (UTC)</th><th>Catégorie du chemin</th><th>Résultat de cette réponse</th><th>Identifiants détectés</th><th>Nouveaux identifiants enregistrés</th><th>Identifiants exclus faute de place</th></tr></thead><tbody>" +
      events.slice().reverse().map(function (event) {
        return "<tr><td>" + escape(event.at) + "</td><td>" + escape(event.path) +
          "</td><td>" + scanStatuses[event.status] + "</td><td>" + event.candidateCount +
          "</td><td>" + event.addedCount + "</td><td>" + event.omittedCount + "</td></tr>";
      }).join("") + "</tbody></table></div>";
  }
  var validConfig = config.status === "default" || config.status === "custom";
  var writable = !!(storageAvailable && typeof storage.write === "function" && config.status !== "unavailable");
  var enabledCount = config.rules.filter(function (rule) { return rule.enabled; }).length;
  var applied = validConfig && report.test.version === COLLECTOR_VERSION &&
    report.test.mappingRevision === config.revision && report.test.mappingUpdatedAt === config.updatedAt &&
    report.test.mappingStatus === config.status;
  var notices = {
    preset: "Le modèle a été enregistré sur cet appareil et ses règles sont activées. La prochaine réponse correspondante d’une page d’offres utilisera cette configuration.",
    saved: "Les correspondances ont été enregistrées sur cet appareil. La prochaine réponse d’une page d’offres utilisera ces règles.",
    deleted: "La règle a été supprimée. Les historiques de collecte et d’exécution sont conservés.",
    reset: "Les trois correspondances par défaut ont été rétablies. Les historiques de collecte et d’exécution sont conservés."
  };
  var notice = query("notice");
  var noticeText = method === "GET" && config.updatedAt && Object.prototype.hasOwnProperty.call(notices, notice) ? notices[notice] : "";
  var prefill = query("from");
  var newRule = { id: "", match: "exact", from: engine.validSku(prefill) ? prefill : "", to: "", enabled: true };
  var orphanDraft = formDraft && formDraft.id && !config.rules.some(function (rule) { return rule.id === formDraft.id; });
  if (orphanDraft) {
    newRule = { id: "", match: formDraft.match, from: formDraft.from, to: formDraft.to, enabled: formDraft.enabled };
  }
  var candidates = Object.create(null);
  report.scan.skus.forEach(function (row) { if (engine.validSku(row.id)) candidates[row.id] = true; });
  var candidateRules = config.rules.concat(engine.defaults());
  presetCatalog.forEach(function (preset) { candidateRules = candidateRules.concat(preset.rules); });
  candidateRules.forEach(function (rule) {
    if (engine.validSku(rule.from)) candidates[rule.from] = true;
    if (engine.validSku(rule.to)) candidates[rule.to] = true;
  });
  function revisionInput() {
    return "<input type=hidden name=revision value=\"" + escape(config.revision) + "\">";
  }
  function presetExecution(preset, matches) {
    if (!validConfig) return "<p class=note>Configuration indisponible : les correspondances de ce modèle ne sont pas comptabilisées.</p>";
    if (!matches) return "<p class=note>Ce modèle n’est pas appliqué aux règles actuelles.</p>";
    if (!applied) return "<p class=note>En attente d’une nouvelle réponse utilisant la configuration actuelle.</p>";
    var counts = preset.rules.map(function () { return 0; });
    var total = 0;
    executedRows.forEach(function (row) {
      var matched = false;
      preset.rules.forEach(function (rule, index) {
        var sourceMatches = rule.match === "exact" ? row.id === rule.from :
          row.id.length > rule.from.length && row.id.indexOf(rule.from) === 0;
        if (sourceMatches && row.to === rule.to) {
          counts[index] += row.count;
          matched = true;
        }
      });
      if (matched) total += row.count;
    });
    return "<div class=preset-execution><p class=note>Dernière réponse : remplacements pour ce modèle : " + total + " fois.</p>" +
      preset.rules.map(function (rule, index) {
        return "<p class=note><code>" + escape(rule.from) + "</code>: " + counts[index] + " fois</p>";
      }).join("") + "</div>";
  }
  function presetTemplates() {
    return "<section id=mapping-presets><h2>Modèles de correspondances prédéfinis</h2>" +
      "<p>Après l’installation ou la mise à jour, cliquez sur « Appliquer le modèle » pour enregistrer ses règles. La mise à jour conserve la configuration existante. Les règles ayant le même type de correspondance et le même SKU source sont mises à jour et activées ; les autres règles manuelles et les historiques sont conservés.</p>" +
      "<p class=note>Pro à 1 yuan configure uniquement les deux SKU mensuels exacts de sa carte et peut coexister avec les modèles Turquie 20 To et 30 To. Le nouveau SKU IA mensuel est un candidat déjà collecté ; l’offre associée reste à vérifier sur appareil.</p>" +
      "<p class=note>Appliquer Pro à 1 yuan désactive les anciennes règles qui redirigent tout le préfixe 2 To ou l’entrée 20 To vers cette même cible Gemini. Les autres cibles sont conservées. Les deux règles mensuelles exactes sont prioritaires sur l’ancien préfixe 2 To ; désactivez-les dans la gestion des correspondances avant de revenir au comportement par préfixe.</p>" +
      "<p class=note>Après l’enregistrement, rouvrez la page d’offres mensuelles, puis actualisez pour consulter les remplacements par modèle et par source. « Règles actuelles conformes » compare uniquement les configurations. Un remplacement atteste seulement une modification du texte de la réponse HTTP ; aucun appel d’achat ni résultat StoreKit n’est enregistré.</p>" +
      "<div class=preset-grid>" + presetCatalog.map(function (preset) {
        var matches = validConfig && preset.rules.every(function (target) {
          return config.rules.some(function (rule) {
            return rule.match === target.match && rule.from === target.from && rule.to === target.to && rule.enabled;
          });
        });
        if (matches && preset.id === "pro-1yuan") {
          matches = !config.rules.some(function (rule) {
            return rule.enabled && engine.isLegacyProRule(rule);
          });
        }
        var pairs = preset.rules.map(function (rule) {
          return "<div class=preset-pair><span class=note>" + (rule.match === "exact" ? "SKU complet" : "Préfixe de SKU") +
            "</span><code>" + escape(rule.from) + "</code><span aria-label=Remplacement>↓</span><code>" + escape(rule.to) + "</code></div>";
        }).join("");
        return "<form class=preset method=post action=\"" + ROOT + "\"><fieldset" +
          (!writable || !validConfig ? " disabled" : "") + "><legend>" + escape(preset.title) + "</legend>" +
          revisionInput() + "<input type=hidden name=preset value=\"" + escape(preset.id) + "\">" +
          "<p class=note>" + escape(preset.description) + "</p>" + pairs +
          (matches ? "<p class=preset-state>Règles actuelles conformes</p>" : "") + presetExecution(preset, matches) +
          "<button class=primary type=submit name=action value=preset>Appliquer le modèle</button></fieldset></form>";
      }).join("") + "</div></section>";
  }
  function ruleForm(rule, isNew) {
    var draft = formDraft && formDraft.id === rule.id ? formDraft : rule;
    var disabled = !writable || !validConfig || (isNew && config.rules.length >= engine.limit);
    var select = "<option value=exact" + (draft.match === "exact" ? " selected" : "") + ">SKU complet</option>" +
      "<option value=prefix" + (draft.match === "prefix" ? " selected" : "") + ">Préfixe de SKU (terminé par un point)</option>";
    if (draft.match !== "exact" && draft.match !== "prefix") select = "<option value=\"\" selected>Choisissez un type de correspondance</option>" + select;
    return "<form class=rule method=post action=\"" + ROOT + "\"" + (isNew ? " id=new-mapping" : "") + ">" +
      "<fieldset" + (disabled ? " disabled" : "") + "><legend>" + (isNew ? "Ajouter une correspondance" : "Modifier la correspondance") + "</legend>" +
      revisionInput() + "<input type=hidden name=id value=\"" + escape(rule.id) + "\">" +
      "<div class=fields><label>Type de correspondance<select name=match required>" + select + "</select></label>" +
      "<label class=check><input type=checkbox name=enabled value=1" + (draft.enabled ? " checked" : "") + ">Activer cette règle</label>" +
      "<label>SKU source<input name=from type=text list=sku-candidates required maxlength=178 pattern=\"(?:g1\\.|com\\.google\\.(?:one|gemini)\\.)[A-Za-z0-9._\\-]{1,160}\" autocomplete=off autocapitalize=none spellcheck=false value=\"" +
      escape(draft.from.slice(0, 300)) + "\" placeholder=\"g1.ios.20tb.m.v2\"></label>" +
      "<label>SKU cible<input name=to type=text list=sku-candidates required maxlength=178 pattern=\"(?:g1\\.|com\\.google\\.(?:one|gemini)\\.)[A-Za-z0-9._\\-]{0,159}[A-Za-z0-9_\\-]\" autocomplete=off autocapitalize=none spellcheck=false value=\"" +
      escape(draft.to.slice(0, 300)) + "\" placeholder=\"g1.20tb.3months_ip_75p.acq\"></label></div>" +
      "<div class=actions><button class=primary type=submit name=action value=upsert>" + (isNew ? "Ajouter et enregistrer" : "Enregistrer cette correspondance") + "</button>" +
      (isNew ? "" : "<button class=delete type=submit name=action value=delete formnovalidate>Supprimer cette correspondance</button>") + "</div></fieldset></form>";
  }
  function mappingEditor() {
    var parts = ["<section id=mapping-editor><h2>Gestion des correspondances</h2>",
      "<p>Après avoir modifié le SKU source, le SKU cible ou l’état d’activation, cliquez sur le bouton d’enregistrement de la règle.</p>",
      "<p><strong>Règles actives : " + enabledCount + " sur " + config.rules.length + " règles</strong>, maximum : " + engine.limit + "  règles.</p>",
      "<p>Configuration enregistrée le (UTC) : " + escape(config.updatedAt || "Valeurs par défaut intégrées ; aucun enregistrement manuel") + "</p>"];
    if (!validConfig) parts.push("<p class=error role=alert>" + escape(config.error) + "</p>");
    else if (applied) parts.push("<p class=success>La dernière exécution a utilisé la configuration actuelle. Nombre de remplacements : " + report.test.hitCount + " fois.</p>");
    else parts.push("<p class=note>En attente de la prochaine réponse d’une page d’offres utilisant la configuration actuelle. Après l’enregistrement, rouvrez la page d’offres dans l’application Google, puis actualisez ici pour vérifier.</p>");
    if (report.test.version && report.test.version !== COLLECTOR_VERSION) {
      parts.push("<p class=note>La dernière exécution enregistrée provient de <code>" + escape(report.test.version) +
        "</code> ; le script de réponse de cette version est <code>" + escape(COLLECTOR_VERSION) +
        "</code>. Les anciens enregistrements sont conservés. Si la version d’exécution ne change pas après avoir rouvert la page d’offres, désactivez les anciens modules et rechargez le script actuel.</p>");
    }
    if (validConfig && enabledCount === 0) parts.push("<p class=note>Aucune règle active : la collecte continue et le contenu des réponses reste inchangé.</p>");
    if (!writable) parts.push("<p class=error>Le stockage local des correspondances est indisponible. Les boutons de modification sont désactivés.</p>");
    parts.push("<p class=note>Les SKU exacts sont prioritaires ; entre plusieurs préfixes, le plus long l’emporte. Un préfixe doit se terminer par un point. Les règles désactivées sont ignorées. Chaque identifiant source est remplacé une seule fois, sans remplacement en chaîne de la cible.</p>");
    parts.push("<datalist id=sku-candidates>" + Object.keys(candidates).sort().map(function (id) {
      return "<option value=\"" + escape(id) + "\"></option>";
    }).join("") + "</datalist>");
    config.rules.forEach(function (rule) { parts.push(ruleForm(rule, false)); });
    if (orphanDraft) parts.push("<p class=note>L’enregistrement de la dernière saisie n’est pas confirmé. Son contenu est conservé dans le formulaire d’ajout. Actualisez et vérifiez les règles actuelles avant d’enregistrer à nouveau.</p>");
    parts.push(ruleForm(newRule, true));
    if (config.rules.length >= engine.limit) parts.push("<p class=note>Le nombre maximal de règles est atteint. Supprimez-en une pour pouvoir en ajouter une autre.</p>");
    parts.push("<form class=reset method=post action=\"" + ROOT + "\">" + revisionInput() +
      "<button type=submit name=action value=reset" + (!writable ? " disabled" : "") + ">Rétablir les correspondances par défaut</button></form>",
      "<p class=note>Le rétablissement remplace les règles actuelles par les trois règles intégrées : 2 To sur 12 mois à −90 %, et 20 To et 30 To sur 3 mois à −75 %. Les historiques de collecte et d’exécution sont conservés.</p></section>");
    return parts.join("");
  }
  var latestScan = report.scan.recentResponses.length ?
    report.scan.recentResponses[report.scan.recentResponses.length - 1] : null;
  var scanVersionStatus = report.scan.version === COLLECTOR_VERSION ?
    "Enregistrements issus du script de collecte actuel. Comparez les heures des réponses et les compteurs pour identifier les nouveaux enregistrements." :
    report.scan.version ? "Anciens enregistrements de collecte ; aucune réponse enregistrée avec le script actuel." : "Aucune réponse de collecte enregistrée avec le script actuel.";
  var configuredOffers = config.mode === "discount75" ?
    "Par défaut, les offres 20 To et 30 To utilisent Ultra sur 3 mois à −75 %, sans offre de secours." :
    config.mode === "custom" ? "Des correspondances manuelles sont utilisées. Les cibles sont celles des règles actives dans la gestion des correspondances." : "La configuration des correspondances est indisponible. La réécriture est suspendue.";
  var statuses = {
    "rewritten": "Remplacement de texte effectué",
    "no-match": "Aucune règle active ne correspond à cette réponse",
    "non-text": "Cette réponse ne contient aucun texte exploitable",
    "config-error": "Échec de lecture des correspondances : cette réponse reste inchangée"
  };
  var status = Object.prototype.hasOwnProperty.call(statuses, report.test.status) ?
    statuses[report.test.status] : "Aucune exécution de test enregistrée";
  if (report.test.version === "pro-annual-test-v1" && report.test.status === "no-match") {
    status = "Ancien enregistrement v1 : cette réponse ne correspondait pas au préfixe iOS 2 To";
  }
  var html = [
    "<!doctype html><html lang=fr><meta charset=utf-8>",
    "<meta name=viewport content=\"width=device-width,initial-scale=1\"><title>Gestion des SKU Google One</title>",
    "<style>*{box-sizing:border-box}body{font:16px/1.6 -apple-system,BlinkMacSystemFont,sans-serif;max-width:960px;margin:24px auto;padding:0 18px;color:#1c2737;background:#f5f7fa}section{background:white;border:1px solid #dde3ec;border-radius:12px;padding:18px;margin:18px 0}h1{font-size:24px;margin-bottom:10px}h2{font-size:20px}code{overflow-wrap:anywhere}a{color:#1259be}table{border-collapse:collapse;width:100%;font-size:14px}td,th{padding:9px;border-bottom:1px solid #ddd;text-align:left;vertical-align:top}.scroll{overflow:auto}.note{color:#46556b}.badge,.success{background:#e0f4e8;color:#176238;padding:8px 12px;border-radius:8px}.badge{display:inline-block}.error{background:#fff0ef;color:#9b2420;padding:12px;border-radius:8px;overflow-wrap:anywhere}.actions{display:flex;gap:12px;flex-wrap:wrap;align-items:center;margin:18px 0}.actions form{margin:0}button,.actions a{font:inherit;padding:10px 16px;border:0;border-radius:8px;cursor:pointer;text-decoration:none}.actions a,button{background:#e4eaf3;color:#1c2737}.primary{background:#1259be;color:white}.delete{background:#fff0ef;color:#9b2420}fieldset{min-width:0;margin:0;border:1px solid #d7e0ec;border-radius:10px;padding:16px}legend{font-weight:600;padding:0 6px}.rule{margin:20px 0}.fields{display:grid;grid-template-columns:1fr 1fr;gap:16px}.fields label{font-weight:600;min-width:0}input[type=text],select{font:16px/1.4 -apple-system,BlinkMacSystemFont,sans-serif;width:100%;padding:12px;margin-top:6px;border:1px solid #a7b5c8;border-radius:7px;background:white;color:#1c2737}input[type=text]{font-family:ui-monospace,SFMono-Regular,monospace}.check{display:flex;align-items:center;gap:10px;align-self:end;min-height:48px}.check input{width:20px;height:20px}.rule .actions{margin-bottom:0}button:disabled,fieldset:disabled{opacity:.55}button:disabled{cursor:default}a:focus-visible,button:focus-visible,input:focus-visible,select:focus-visible{outline:3px solid #568ae3;outline-offset:3px}.reset{margin-top:24px}.preset-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px}.preset{min-width:0;margin:0}.preset fieldset{height:100%;display:flex;flex-direction:column}.preset legend{max-width:100%;font-size:16px}.preset .note{font-size:14px}.preset-pair{padding:10px;margin:12px 0;background:#f5f7fa;border-radius:6px}.preset-pair code{display:block;font-size:13px;line-height:1.6}.preset-state{align-self:flex-start;font-size:13px;padding:5px 8px;margin:0 0 12px;background:#e0f4e8;color:#176238;border-radius:6px}.preset button{width:100%;margin-top:auto}@media(max-width:600px){body{padding:0 10px;margin:16px auto}section{padding:14px}fieldset{padding:12px}.fields,.preset-grid{grid-template-columns:1fr}.actions{gap:8px}button{padding:10px 12px}}</style>",
    "<h1>Gestion des SKU Google One</h1>",
    "<p class=badge>Page prise en charge par le script local · " + VERSION + "</p>",
    "<p><strong>Mode du rapport actuel : " + modeName(report.configuredMode) + "</strong></p>",
    "<nav class=actions aria-label=Actions><form method=get action=\"" + ROOT + "\"><button type=submit name=format value=json>Exporter en JSON</button></form><a href=\"" + ROOT + "\">Actualiser le rapport</a></nav>",
    "<p class=note>Cette page est générée par Shadowrocket sur cet appareil. La barre d’adresse affiche toujours one.google.com ; les correspondances et les données collectées restent sur cet appareil.</p>",
    "<p class=note>Gardez un seul module G1 ACQ activé : il collecte d’abord les identifiants de la réponse d’origine, puis applique les règles enregistrées.</p>",
    actionError ? "<p class=error role=alert>" + escape(actionError) + "</p>" : "",
    noticeText ? "<p class=success role=status>" + escape(noticeText) + "</p>" : "",
    clearMessage ? "<p>" + escape(clearMessage) + "</p>" : "",
    storageAvailable ? "" : "<p>L’interface de stockage local est indisponible. Cette page n’a pas pu lire les données collectées.</p>",
    presetTemplates(), mappingEditor(),
    "<section><h2>Historique de collecte</h2>",
    "<p>Script de collecte utilisé :<code>" + escape(report.scan.version || "Aucun enregistrement") + "</code><br>Mode de collecte utilisé : " + modeName(report.scan.mode) + "<br>" + scanVersionStatus + "</p>",
    "<p>Réponses textuelles analysées : " + report.scan.scannedResponses + " ; réponses non textuelles enregistrées : " + report.scan.nonTextResponses +
      " ; réponses contenant des identifiants de produit : " + report.scan.matchedResponses + " ; total des identifiants : " + report.scan.skus.length + "</p>",
    "<p>Dernier enregistrement (UTC) : " + escape(report.scan.updatedAt || "Aucune donnée") + "</p>",
    latestScan ? "<p><strong>Dernière réponse : " + scanStatuses[latestScan.status] + "</strong><br>Détectés : " +
      latestScan.candidateCount + "  identifiants distincts, dont " + latestScan.addedCount + "  nouveaux enregistrés et " + latestScan.omittedCount + "  exclus faute de place.</p>" : "",
    "<p class=note>La liste cumulée est dédupliquée par identifiant. Un identifiant déjà connu augmente son compteur sans allonger la liste. Notez d’abord les compteurs et les heures, rouvrez la page d’offres de l’application Google, puis actualisez ce rapport pour comparer.</p>",
    "<h3>Les 10 dernières réponses</h3>", recentTable(report.scan.recentResponses),
    "<p class=note>Si les compteurs augmentent avec des identifiants déjà connus, une réponse a bien été reçue. Si les heures et les compteurs restent inchangés, aucune nouvelle réponse correspondante n’a été enregistrée. Vérifiez le cache, l’activation du module, le déchiffrement HTTPS, le domaine demandé et la mention saved=no dans les journaux. Seule la catégorie du chemin est conservée.</p></section>",
    "<section><h2>Dernière exécution des correspondances</h2>",
    "<p>Cible actuelle du préfixe 2 To :<code>" + escape(report.configuredTarget || "Aucune règle générale active pour le préfixe 2 To") + "</code></p>",
    "<p class=note>Les règles exactes peuvent prendre le pas sur la règle générale pour un SKU 2 To donné. Le tableau ci-dessous indique la cible réellement utilisée pour chaque source. Consultez l’écran d’achat de l’App Store pour le produit, le prix et la période de facturation.</p>",
    "<p>Version : " + escape(report.test.version || "Aucune donnée") + "<br>Mode de correspondance utilisé : " + modeName(report.test.mode) + "<br>État : " + escape(status) + " ; total des remplacements : " + report.test.hitCount + " ; dont 2 To : " + report.test.annualHitCount + "</p>",
    "<p>Préfixe source 2 To :<code>g1.ios.2tb.</code><br>Cible 2 To de cette exécution :<code>" + escape(report.test.target || "Aucun enregistrement") + "</code><br>" + configuredOffers + " Le tableau conserve les cibles et l’utilisation d’une offre de secours enregistrées lors de cette exécution. Les anciennes offres de secours 75p et 90p sont affichées selon les données d’origine.<br>Configuration utilisée enregistrée le (UTC) : " + escape(report.test.mappingUpdatedAt || "Valeurs intégrées par défaut ou information absente de l’ancien enregistrement") + "<br>Exécution le (UTC) : " + escape(report.test.updatedAt || "Aucune donnée") + "</p>",
    "<p class=note>Ces données décrivent l’exécution du script. Consultez l’écran d’achat pour savoir si l’App Store reconnaît le produit et vérifier son prix et sa période.</p>",
    table(report.test.matchedFrom, false), "</section>",
    "<section><h2>SKU candidats collectés pendant la navigation</h2>",
    "<p>Total des identifiants : " + report.scan.skus.length + " ; les occurrences d’un même identifiant sont cumulées. L’historique de collecte ci-dessus détaille les nouveaux identifiants et les doublons de chaque réponse.</p>",
    "<p class=note>Les identifiants sont extraits des réponses d’origine avant réécriture. Cette liste ne constitue pas le catalogue complet du magasin. Les cibles de remplacement du script n’y sont pas ajoutées automatiquement.</p>",
    report.scan.truncated ? "<p>La limite de 300 identifiants est atteinte. Effacez les données pour relancer une collecte sur les pages voulues.</p>" : "",
    table(report.scan.skus, true),
    "<p>Mise à jour (UTC) : " + escape(report.scan.updatedAt || "Aucune donnée") + "</p></section>",
    "<form method=get action=\"" + ROOT + "\"><button name=clear value=1>Effacer les données de collecte et de test de cet outil</button></form>",
    "<p class=note>L’effacement conserve les correspondances. Parcourez les offres, puis actualisez cette page pour consulter les données. Gardez le collecteur autonome et les anciennes copies du script de réécriture désactivés.</p></html>"
  ].join("");
  $done({ response: { status: responseStatus, headers: headers, body: html } });
})();
