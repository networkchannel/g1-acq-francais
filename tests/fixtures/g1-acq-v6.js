/**
 * g1-acq.js — Correspondances des produits de la page d’abonnement Google One
 * (script http-response Shadowrocket).
 *
 * Principes :
 * 1. Une seule responsabilité : remplacer le SKU mensuel par le SKU promotionnel,
 *    sans diagnostic ni télémétrie.
 * 2. Tenir compte du catalogue : collecter d’abord les offres se terminant par acq
 *    dans la réponse d’origine ; utiliser le secours s’il est présent et la cible absente,
 *    pour éviter de diriger l’écran d’achat vers un produit inexistant.
 * 3. Centraliser les données dans SKU_MAP et FALLBACK : ajouter ou retirer une offre
 *    ne demande que de modifier ces tables.
 * Version : v6.
 */
"use strict";

console.log("[g1-acq] v6 chargé");

/* Identifiant d’achat intégré iOS d’origine → offre promotionnelle cible. */
var SKU_MAP = {
  "g1.ios.20tb.m.v2":     "g1.20tb.3months_ip_90p.acq",
  "g1.ios.30tb.ai.pro.m": "g1.ai.ultra.3months_ip_90p.acq"
};

/* Secours si la cible est absente ; la communauté a observé 75p sur Play et iOS. */
var FALLBACK = {
  "g1.20tb.3months_ip_90p.acq":     "g1.20tb.3months_ip_75p.acq",
  "g1.ai.ultra.3months_ip_90p.acq": "g1.ai.ultra.3months_ip_75p.acq"
};

function occurrences(s, needle) {
  return needle ? s.split(needle).length - 1 : 0;
}

function run() {
  var body = $response && $response.body;
  if (typeof body !== "string" || body === "") {
    $done({});
    return;
  }

  /* Offres promotionnelles effectivement présentes dans la réponse. */
  var raw = body.match(/g1\.[a-z0-9._]{2,60}acq/g) || [];
  var seen = {};
  var catalog = [];
  for (var r = 0; r < raw.length; r++) {
    if (!seen[raw[r]]) { seen[raw[r]] = 1; catalog.push(raw[r]); }
  }
  console.log("[g1-acq] Offres promotionnelles du catalogue: " + (catalog.join(", ") || "aucune"));

  var out = body, total = 0;
  var froms = Object.keys(SKU_MAP);
  for (var k = 0; k < froms.length; k++) {
    var from = froms[k];
    var n = occurrences(out, from);
    if (n === 0) continue;

    var to = SKU_MAP[from];
    if (catalog.indexOf(to) === -1 && FALLBACK[to] && catalog.indexOf(FALLBACK[to]) !== -1) {
      console.log("[g1-acq] Offre principale absente du catalogue, repli " + to + " -> " + FALLBACK[to]);
      to = FALLBACK[to];
    }

    out = out.split(from).join(to);
    total += n;
    console.log("[g1-acq] " + from + " -> " + to + " x" + n);
  }

  console.log(total ? "[g1-acq] Total des remplacements : " + total + " occurrences" : "[g1-acq] Aucune correspondance");
  $done(total ? { body: out } : {});
}

run();
