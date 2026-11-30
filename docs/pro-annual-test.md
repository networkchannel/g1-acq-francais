# Gestion des SKU Google One, test de l’offre Pro sur 12 mois et collecte

**Le module principal v7.13.0 d’origine est G1 ACQ — Gestion des SKU ; le script de réponse s’identifie par `g1-acq-v7.13-mappings`.** Cette traduction porte le numéro `v7.13.0-fr.1` pour le rapport et les liens d’installation ; l’identifiant technique d’exécution d’origine est conservé. Le [rapport local](https://one.google.com/g1-sku-report) propose cinq modèles : Pro à 1 yuan · vérification des SKU mensuels, Turquie 20 To, Turquie 30 To, Ultra −75 % et 2 To et Pro sur 12 mois à −90 %. **Le modèle Pro à 1 yuan utilise désormais deux règles mensuelles `exact` : l’ancien SKU Pro mensuel `g1.ios.2tb.ai.m` et le candidat IA mensuel déjà collecté `g1.ios.ai.2tb.m.ip_3mo_75p.acq`. Tous deux pointent vers l’identifiant nu `com.google.gemini.2tb.ai.m.3month_ip_99p`.** Pour le nouveau candidat, il manque encore une liaison officielle au même champ iOS et une identification sur appareil ; l’offre associée reste à vérifier. Le nom du modèle ne garantit aucun prix : le montant, la période et la disponibilité sont ceux de l’écran d’achat du moment. L’installation et les mises à jour conservent la configuration ; il faut cliquer sur **Appliquer le modèle** dans le rapport. Cet enregistrement désactive uniquement les anciennes règles encore actives « préfixe 2 To → même cible Gemini » et « exact 20 To → même cible Gemini », conserve les autres cibles, identifiants, positions et historiques, puis fusionne et active les deux règles mensuelles exactes. Les modèles Turquie 20 To et 30 To restent indépendants. Rouvrez une **page d’offres mensuelles Pro ou IA effectivement proposée** : la prochaine réponse `/ai?` utilisera les nouvelles règles. Les cinq cartes affichent les compteurs par modèle et par source selon la configuration et la version d’exécution actuelles, en distinguant zéro remplacement, modèle non appliqué et attente. Une réécriture HTTP ne prouve ni un appel d’achat ni l’apparition de l’écran d’achat. La modification manuelle, l’activation et la désactivation, le rétablissement des valeurs par défaut, le préremplissage depuis la collecte et les suggestions de SKU restent disponibles.

Le mode par défaut `discount75` conserve les trois correspondances d’origine : 20 To et 30 To sur 3 mois à −75 %, et la cible 2 To `g1.2tb.ai.12months_ip_90p` (sans `.acq`). Après application d’un modèle ou enregistrement manuel, le mode devient `custom`, même si les cibles sont identiques aux valeurs par défaut. **75p = 75 % de réduction, soit 25 % du prix à payer** — l’expression chinoise correspondant à « 25 % du prix » exprime le prix restant à payer, pas une réduction de 25 %. Dans cette version, les lignes de remplacement ont `fallback=false`. Les anciennes correspondances d’essai viennent de la [PR GitHub nº 3](https://github.com/crhywun/g1-acq/pull/3) : [@cehomecambodia-lang](https://github.com/cehomecambodia-lang) a fourni les SKU Ultra 20 To et 30 To pour un mois d’essai gratuit et les offres de secours sur 3 mois à −90 %. Leur signification historique est conservée.

La collecte lit uniquement les réponses d’origine correspondantes reçues par le téléphone ; **elle n’interroge pas le catalogue complet des SKU**. Elle conserve jusqu’à 300 identifiants et les 10 derniers événements de réponse, avec chemins expurgés et heures en UTC. Une nouvelle apparition d’un identifiant connu augmente son compteur. La version du rapport actuel et celles des enregistrements sont affichées séparément ; une mise à jour ne réattribue pas de version aux anciennes données.

Le candidat 2 To par défaut provient d’une capture fournie par un utilisateur : `$1.99 × 12 months = $23.88/year`, soit **1,99 $ par mois pendant 12 mois, pour 23,88 $ sur l’année**. Il s’agit d’une promotion mensuelle pendant 12 mois ; `90p` signifie **90 % de réduction, environ 10 % du prix à payer**. Le titre **Pro 5 To** de la capture ne modifie pas la source par défaut `g1.ios.2tb.` et n’ajoute aucun préfixe 5 To. Cette image ne prouve ni le produit iOS, ni un prélèvement annuel unique, ni des avantages effectifs de 5 To. Consignez le nom, la période, le premier prix et le renouvellement selon les informations de l’App Store, et les avantages selon ce qu’affiche réellement le compte Google One.

## 1. Installer ou mettre à jour le module principal

**G1 ACQ — Gestion des SKU : cinq modèles et des correspondances manuelles locales, en conservant les règles −75 % et la cible 2 To par défaut.**

```text
https://cdn.jsdelivr.net/gh/networkchannel/g1-acq-francais@v7.13.0-fr.1/g1-acq-ultra-discount.sgmodule
```

| Élément | Point d’entrée principal actuel |
|---|---|
| Mode actuel | `discount75` par défaut ; `custom` après application d’un modèle ou enregistrement manuel |
| Script de réponse | [g1-acq-discount.js](../g1-acq-discount.js), même implémentation que [g1-acq.js](../g1-acq.js) |
| Identifiant d’exécution | `g1-acq-v7.13-mappings` |
| Script du rapport | [g1-sku-report-discount.js](../g1-sku-report-discount.js), même implémentation que [g1-sku-report.js](../g1-sku-report.js) |
| Version du rapport | `v7.13.0-fr.1` (traduction de v7.13.0) |
| Stockage local | Les trois clés au schéma 1 de v7.9 sont conservées ; les modèles sont enregistrés dans `g1.sku.mappings.v1`, sans migration des données |

1. Désactivez les anciens **G1 ACQ Ultra 75p**, **G1 ACQ**, **G1 ACQ Ultra à −90 %**, **G1 ACQ Ultra Essai**, le collecteur autonome **G1 SKU Scan**, **G1 Pro Annual Test** et toute autre copie de réécriture. Ces noms traduisent les anciens intitulés ; les identifiants de fichiers restent inchangés.
2. Dans les modules de Shadowrocket, ajoutez l’adresse française ci-dessus et activez uniquement **G1 ACQ — Gestion des SKU**. Le module contient les scripts de réponse et de rapport ; aucun ajout séparé n’est nécessaire.
3. Reconnectez Shadowrocket et ouvrez le [rapport local](https://one.google.com/g1-sku-report). Vérifiez **Page prise en charge par le script local** et **v7.13.0-fr.1**, puis cliquez sur **Appliquer le modèle** dans la carte voulue. L’installation et la mise à jour conservent la configuration et ne choisissent pas de modèle automatiquement. La carte Pro active les deux règles mensuelles exactes et désactive les anciennes règles « préfixe 2 To → même cible Gemini » et « exact 20 To → même cible Gemini ». Les autres cibles sont conservées.
4. Quittez les offres déjà ouvertes ou mises en cache, puis rouvrez la page correspondante dans l’application Google. Pour « Pro à 1 yuan · vérification des SKU mensuels », utilisez une **page d’offres mensuelles Pro ou IA effectivement proposée**, sans passer par les entrées 20 To ou 30 To.
5. Actualisez le rapport. Vérifiez **`test.version=g1-acq-v7.13-mappings`**, la concordance de `test.mappingRevision`, `test.mappingUpdatedAt` et `test.mappingStatus` avec la configuration actuelle, et une valeur `test.updatedAt` correspondant à cette exécution. Consultez ensuite les compteurs du modèle et de ses sources, ainsi que **`test.matchedFrom`**. Pour Pro, seuls les remplacements de `g1.ios.2tb.ai.m` ou du candidat `g1.ios.ai.2tb.m.ip_3mo_75p.acq` vers `com.google.gemini.2tb.ai.m.3month_ip_99p` sont comptés. Le badge du rapport indique seulement sa propre version ; les anciennes exécutions subsistent jusqu’à l’enregistrement réussi d’une nouvelle exécution. Distinguez non appliqué, attente et zéro remplacement comme indiqué en section 4.1.

L’adresse d’installation et les **8 `script-path` internes des quatre modules** sont fixés à `@v7.13.0-fr.1` dans cette copie française (`@v7.13.0` dans le dépôt d’origine). Remplacez les anciens liens fixes par les nouveaux. Les tags historiques d’origine `v7.12.0`, `v7.11.0`, `v7.10.0`, `v7.9.0`, `v7.8.0`, `v7.7.0`, `v7.6.0`, `v7.5.0`, `v7.4.0`, `v7.3.0`, `v7.2.0`, `v7.1.0`, `v7.0.0`, `pro-annual-test-v1` et `pro-annual-test-v2` restent inchangés dans le dépôt source. Le module d’essai n’est toujours pas présent ; ses anciens liens fixes désignent encore leur version d’origine. La mise à jour réutilise les trois clés au schéma 1 et conserve les correspondances, les compteurs cumulés, les 10 dernières réponses et les exécutions existantes. Elle ne migre pas automatiquement la configuration, ne change pas les valeurs par défaut et n’exige pas d’effacer les données.

[g1-acq-v7.sgmodule](../g1-acq-v7.sgmodule) garde le nom **G1 ACQ**. [g1-pro-annual-test.sgmodule](../g1-pro-annual-test.sgmodule) conserve son rôle de **test annuel Pro** et son périmètre de réponses `/ai?` ; les deux utilisent le script partagé actuel et la même configuration de correspondances. [g1-sku-scan.sgmodule](../g1-sku-scan.sgmodule) actualise son lien de version et conserve la lecture du corps de la requête du rapport. [g1-sku-scan.js](../g1-sku-scan.js) reste `pro-annual-test-v2` : il reconnaît uniquement les anciens espaces de noms `g1.*` et `com.google.one.*`, conserve les réponses d’origine et n’enregistre ni mode ni événements de réponse. [g1-pro-annual-test.js](../g1-pro-annual-test.js) conserve aussi son ancienne implémentation autonome. La prise en charge de Gemini dans le script principal ne modifie pas ces deux anciennes implémentations. Gardez ces points d’entrée de compatibilité désactivés lorsque vous utilisez le principal.

Dans les quatre modules, le script `http-request` du rapport conserve `requires-body=1,max-size=0`. Les critères de correspondance des réponses, `[Rule]` et `[MITM]` sont conservés : seul `one.google.com` est ajouté à `hostname`. Le blocage global d’UDP 443 peut aussi affecter HTTP/3, les performances ou la connectivité des autres applications.

## 2. Configurer le déchiffrement HTTPS

Pour traiter les réponses HTTPS, activez le déchiffrement dans la configuration utilisée et approuvez le certificat.

**Connexion, configuration et module sont trois éléments différents :** la connexion proxy se sélectionne sur l’écran d’accueil de Shadowrocket ; le fichier de configuration contient les réglages de traitement du trafic ; le module G1 ajoute les scripts à cette configuration. Le guide d’origine suppose une connexion Shadowrocket déjà fonctionnelle. Si l’expression « ajouter votre serveur » n’est pas claire, consultez d’abord l’[étape 2 du README](../README.md#étape-2--préparer-la-connexion-dans-shadowrocket), qui distingue connexion existante, import d’un abonnement proxy et absence de paramètres. Un abonnement proxy n’est pas un abonnement Google One.

1. Activez uniquement **G1 ACQ — Gestion des SKU** à l’adresse de la section 1. Depuis une ancienne version, désactivez d’abord l’ancien module et installez le nouveau lien. Gardez le VPN Shadowrocket connecté.
2. Ouvrez **Configuration → bouton ⓘ à droite de la configuration utilisée → Déchiffrement HTTPS** (HTTPS Decryption), puis activez le déchiffrement.
3. Réutilisez un certificat Shadowrocket fonctionnel déjà approuvé. Sinon, générez et installez le certificat depuis cet écran, puis terminez l’installation du profil dans iOS, sous **Réglages → Général → VPN et gestion de l’appareil**.
4. Lors de la première configuration, ouvrez **Réglages → Général → Informations → Réglages des certificats** et activez la confiance pour le certificat racine Shadowrocket correspondant.
5. Vérifiez la présence de `one.google.com` dans la **liste hostname du déchiffrement HTTPS** de la configuration actuelle. Le module ajoute ce domaine avec `%APPEND%`. Il s’agit de la liste de déchiffrement HTTPS, pas de DNS Hosts.
6. Après activation ou désactivation d’un module, mise à jour ou modification du déchiffrement, reconnectez Shadowrocket, puis rouvrez les offres de l’application Google.

**Capture traduite : le bouton ⓘ encadré ouvre les réglages de la configuration actuelle.**

<p align="center">
  <img src="../docs-config-entry-example.png" alt="Capture traduite de Shadowrocket : bouton d’information de la configuration actuelle encadré en rouge" width="420">
</p>

Les [étapes du README](../README.md#configuration-https) détaillent cet accès. Le `hostname` MITM couvre tout le domaine `one.google.com` ; les URL décrites ci-dessous limitent ce que les scripts lisent et réécrivent.

**Capture traduite : exemple des offres Ultra et de l’entrée 20 To.**

<p align="center">
  <img src="../docs-ultra-plans-example.png" alt="Capture traduite des offres Ultra 20 To et 30 To : le bouton Souscrire à cette offre de la carte 20 To est encadré en rouge" width="420">
</p>

Les illustrations sont des traductions des captures d’origine réalisées avec imagegen ; les prix en dollars taïwanais (NT$) et les repères rouges sont conservés. Elles servent à repérer les écrans et ne constituent ni de nouveaux relevés sur appareil ni une garantie de prix.

## 3. Parcourir les offres et collecter passivement les SKU d’origine

Le script principal collecte d’abord le contenu d’origine des réponses de `one.google.com/`, puis vérifie si l’URL relève du périmètre de réécriture `/ai?`. Les candidats conservent leur valeur avant réécriture. Les réponses non textuelles alimentent uniquement le diagnostic correspondant. La page locale du rapport est exclue, y compris avec une barre oblique finale ou des paramètres de requête.

1. Ouvrez le [rapport local](https://one.google.com/g1-sku-report) dans Safari et notez `scan.version/mode/updatedAt`, `scannedResponses`, `matchedResponses`, `nonTextResponses` et l’heure du dernier événement.
2. Dans **l’application Google (icône G multicolore) → Gestion de Google One**, parcourez les offres réellement proposées : **2 To ou Pro, 20 To ou 30 To, mensuelles, annuelles et promotionnelles**. Attendez le chargement des pages ; il n’est pas nécessaire d’acheter.
3. Actualisez le rapport pour comparer. `known-skus` indique des identifiants déjà enregistrés, dont les compteurs et dates de détection sont actualisés. `no-skus` indique qu’aucun candidat n’a été reconnu. Si les compteurs et les heures ne changent pas, vérifiez le cache, le périmètre et les journaux d’enregistrement selon la section 7.
4. Consultez les identifiants complets, les compteurs et les dates de détection. Le lien d’une ligne de collecte préremplit une source pour ajouter une correspondance. **Exporter en JSON** permet de conserver les résultats actuels.

Le script principal reconnaît `g1.*`, `com.google.one.*` et `com.google.gemini.*`. Il restaure les points encodés `\u002e`, `\x2e` et les entités HTML dans une copie utilisée pour la détection ; cette étape ne modifie pas la réponse. Chaque apparition d’un même identifiant, dans une réponse ou dans les suivantes, augmente son compteur. Ce compteur n’est pas un nombre d’achats.

La limite est de **300 identifiants distincts**. Une fois atteinte, les identifiants existants continuent d’être actualisés ; les nouveaux exclus sont comptés dans `omittedCount`. Si `addedCount>0`, le statut `new-skus` est prioritaire. `limit-reached` ne s’applique que si `addedCount=0` et `omittedCount>0`. Le script de réponse ne lit ni les en-têtes ni le corps des requêtes, ne conserve pas le contenu complet des réponses, n’interroge pas l’App Store et n’envoie pas les données collectées à l’extérieur.

## 4. Appliquer les modèles, modifier les règles et vérifier l’exécution

### 4.1 Cinq modèles à enregistrer en un clic

Dans le [rapport local](https://one.google.com/g1-sku-report), les **Modèles de correspondances prédéfinis** précèdent les règles manuelles. Chaque carte affiche un titre, une description, le type de correspondance et les identifiants source et cible complets.

| Ordre et identifiant du modèle | Titre | Correspondances complètes |
|---|---|---|
| 1 · `pro-1yuan` | **Pro à 1 yuan · vérification des SKU mensuels** | `exact` : ancien Pro mensuel `g1.ios.2tb.ai.m` → `com.google.gemini.2tb.ai.m.3month_ip_99p`<br>`exact` : candidat IA mensuel `g1.ios.ai.2tb.m.ip_3mo_75p.acq` → `com.google.gemini.2tb.ai.m.3month_ip_99p` |
| 2 · `tr-ultra-20tb` | **Turquie 20 To · prix relevé : 1 989,99 TRY** | `exact` : `g1.ios.20tb.m.v2` → `g1.ios.20tb.m` |
| 3 · `tr-ultra-30tb` | **Turquie 30 To · prix relevé : 2 949,99 TRY** | `exact` : `g1.ios.30tb.ai.pro.m` → `g1.ios.30tb.m` |
| 4 · `ultra-75p` | **Ultra 20 To et 30 To · 3 mois à −75 %** | `exact` : `g1.ios.20tb.m.v2` → `g1.20tb.3months_ip_75p.acq`<br>`exact` : `g1.ios.30tb.ai.pro.m` → `g1.ai.ultra.3months_ip_75p.acq` |
| 5 · `pro-12months-90p` | **2 To et Pro · 12 mois à −90 %** | `prefix` : `g1.ios.2tb.` → `g1.2tb.ai.12months_ip_90p` |

La carte Pro précise : **Associe l’ancien SKU Pro mensuel et un SKU candidat IA mensuel déjà collecté. L’offre associée à ce candidat reste à vérifier sur appareil ; consultez l’écran d’achat pour le prix et la période.** Les éléments disponibles pour les deux sources doivent être distingués :

| Source mensuelle | Éléments disponibles | Vérifications restantes |
|---|---|---|
| `g1.ios.2tb.ai.m` | Le [script de cuongpv88 à ce commit fixe](https://github.com/cuongpv88/g1-ultra-free/blob/3a4c8864a064a04402a4cddfa79150fa1e7e3869/g1-ultra-free.js#L13-L25), antérieur à la PR nº 8, l’étiquette explicitement Pro 5 To. Le [script de Dgkncn à ce commit fixe](https://github.com/Dgkncn/g1-acq-plus/blob/e4280c20c69fe9dc2d8458de1b652b2a92d7d741/g1-acq.js#L37-L51) le classe comme Pro mensuel. Sur la [page officielle des offres Google](https://one.google.com/about/plans?hl=en&gl=US), le SKU web `g1.2tb.ai` correspond à Pro 5 To et `g1.2tb` à Plus 2 To, ce qui étaye l’ancienne famille de noms. | La page officielle ne lie pas directement le même champ iOS. Le produit retourné, sa période, son montant et ses avantages restent à consigner sur appareil. |
| `g1.ios.ai.2tb.m.ip_3mo_75p.acq` | Présent dans une collecte brute sur appareil et dans cette [liste publique à commit fixe](https://github.com/deveappcool-sys/g1-acq/blob/45091b639646dadb9470138743dcab00fc5258f3/docs/sku-atlas.md#L18-L23). | Il reste un **candidat IA mensuel** : aucune liaison officielle au même champ iOS, ni enregistrement du même produit d’origine ou de son identité sur appareil. Il ne peut pas être présenté comme Pro confirmé ; l’ordre des mots dans le nom ne suffit pas à identifier l’offre. |

Le modèle à 1 yuan inclut uniquement ces deux identifiants mensuels complets en `exact`. Les sources annuelles `g1.ios.2tb.ai.a` et `g1.ios.ai.2tb.a.ip_1yr_10p.acq`, les offres `helium` mensuelles ou annuelles, les anciennes promotions 2 To ordinaires et les sources 20 To et 30 To en sont exclues. Elles restent traitées selon les autres règles actives ; le préfixe 2 To à −90 % et les cibles des deux modèles Turquie sont conservés.

La cible reste l’identifiant nu `com.google.gemini.2tb.ai.m.3month_ip_99p`, sans `https://`. Une [capture publique d’abonnement dans l’application Google](https://pbs.twimg.com/media/HYC1ZlybcAEMNPQ.jpg?name=orig) montre « Google - More ways to search » (Google — davantage de façons de chercher), Pro 5 To, **0,29 £ par mois pendant les trois premiers mois**, puis **18,99 £ par mois** ; la [publication d’origine](https://x.com/radishzz_/status/2125898543567442351) fournit le contexte. Une [capture avec tarification indienne](https://pbs.twimg.com/media/HYEQZrSbcAAGc8Z.jpg?name=orig) montre, avant confirmation, **10 ₹ par mois**, puis **1 950 ₹ par mois après trois mois** ; la [publication d’origine](https://x.com/leo114119/status/2125999131026210991) donne le texte de la cible. Ces images étayent l’existence d’un écran ou d’un état d’abonnement Pro à bas prix dans l’application Google. Il manque toutefois le `productId` complet, le contexte de l’application responsable de l’achat et la chaîne de transaction StoreKit. Elles ne prouvent ni la disponibilité pour ce compte ni l’identification du nouveau candidat comme Pro. La [QA1329 d’Apple](https://developer.apple.com/library/archive/qa/qa1329/_index.html) distingue l’identifiant de produit de l’identifiant d’application ; le seul nom `com.google.gemini` ne permet pas de conclure que la cible est inutilisable dans l’application Google.

Dans la [PR nº 8](https://github.com/crhywun/g1-acq/pull/8), [@duwqijlk](https://github.com/duwqijlk) a fourni la cible Gemini et un relevé d’achat utilisant l’ancienne correspondance `g1.ios.20tb.m.v2` → cette cible. Cette ancienne source Ultra reste une référence de contribution historique et n’est pas utilisée dans ce modèle. v7.12.0 employait le préfixe large 2 To ; v7.13.0 utilise deux règles mensuelles exactes. La PR nº 8 ne constitue pas un relevé d’achat sur appareil pour ces deux nouvelles règles. Consignez séparément la configuration, la réécriture HTTP, l’appel d’achat natif, l’écran d’achat, le produit effectif et les avantages du compte selon la section 8.

La carte Turquie 20 To indique : **Ancien SKU iOS 20 To. Un prix de 1 989,99 livres turques figure dans des relevés publics ; vérifiez le montant et la période dans l’App Store.** Le [commit fixe de Dgkncn](https://github.com/Dgkncn/g1-acq-plus/blob/f0f86c4dc955fcb35aad9c882e60deaf08db4d1f/g1-acq.js#L48-L54) donne la correspondance complète et **1 989,99 ₺ par mois** ; le [commit fixe de RealTong](https://github.com/RealTong/surge-rules/blob/4268e75ddb72411582d5491e3e1b587f3021c49d/g1.js#L13-L18) donne la même correspondance. La [liste publique de l’App Store turc](https://apps.apple.com/tr/app/google/id284815942) mentionne **Google AI Ultra (20 To), 1 989,99 ₺**. La liste Apple fournit uniquement le nom et le montant, sans `productId` ni période ; la mention mensuelle vient des scripts publics. Ce projet n’a donc pas validé par ce biais l’achat, la période ou les avantages effectifs.

Pour Turquie 30 To, un [relevé public historique](https://github.com/kawhaiyoung/rule/blob/b9ce20bc11a77762216fb9f1ab0f04371f943290/G1_ACQ_Egern_README.md#L75) indique que `g1.ios.30tb.m` a affiché **2 949,99 TRY**. La même liste Apple mentionne **Google AI Ultra (30 To), 2 949,99 ₺**. Les montants **1 989,99 TRY pour 20 To** et **2 949,99 TRY pour 30 To** sont des prix relevés publiquement. Consignez le montant, la période, le renouvellement et les avantages réellement observés en section 8.

**Pro à 1 yuan et les modèles Turquie 20 To et 30 To peuvent coexister.** Ultra −75 % change simultanément les sources exactes 20 To et 30 To ; chaque modèle Turquie ne change que sa source exacte correspondante et conserve les deux règles mensuelles exactes. « 2 To et Pro · 12 mois à −90 % » continue d’utiliser le préfixe large `g1.ios.2tb.` → `g1.2tb.ai.12months_ip_90p`, sans remplacer les règles mensuelles exactes : l’ancien `g1.ios.2tb.ai.m` relève en priorité de sa règle exacte, et le nouveau `g1.ios.ai.2tb.m.ip_3mo_75p.acq` ne commence pas par ce préfixe. **Pour revenir à l’ancien comportement par préfixe, désactivez d’abord les deux règles mensuelles exactes dans la page de gestion, puis appliquez le modèle Pro sur 12 mois.** L’ancienne source mensuelle suivra alors le préfixe ; le nouveau candidat IA mensuel ne sera traité que par les autres règles actives. 75p signifie 75 % de réduction et 25 % à payer. La cible 2 To sur 12 mois par défaut n’a pas de suffixe `.acq` ; vérifiez la période sur l’écran de l’App Store. Le catalogue de modèles n’inclut ni l’ancien `trial` ni Ultra sur 3 mois à −90 %, ne réactive pas les anciens modes essai ou Ultra à −90 %, et conserve les trois règles par défaut.

1. Cliquez sur **Appliquer le modèle**. Un formulaire POST natif enregistre immédiatement la configuration ; il n’est pas nécessaire de modifier les SKU ni de cliquer sur un autre bouton. En cas de succès, une redirection **303** ramène au rapport en GET et confirme l’enregistrement local pour la prochaine réponse correspondante. Actualiser ne répète pas l’envoi. L’installation, les mises à jour et les GET ordinaires n’appliquent aucun modèle automatiquement.
2. Avant l’enregistrement, la configuration actuelle est relue et les règles sont fusionnées par `(match, from)`. Une règle de même type et de même source reçoit le nouveau `to` et `enabled=true`, en conservant son `id` et sa position ; les absentes sont ajoutées dans l’ordre du modèle avec des identifiants uniques. Pour `pro-1yuan`, le même enregistrement commence par désactiver uniquement les anciennes règles encore actives `prefix g1.ios.2tb.` → `com.google.gemini.2tb.ai.m.3month_ip_99p` et `exact g1.ios.20tb.m.v2` → cette même cible Gemini, en conservant leurs identifiants, positions et cibles. Les règles déjà désactivées restent telles quelles, puis les deux règles mensuelles exactes sont fusionnées et activées. Seules ces combinaisons précises type/source/cible Gemini sont désactivées. Les anciennes sources utilisant d’autres cibles conservent leur valeur et leur activation, notamment le préfixe −90 %, Turquie 20 To, −75 % ou une cible 20 To manuelle. Les autres règles manuelles et désactivées non concernées par la fusion sont conservées.
3. Appliquer à nouveau le même modèle ne crée aucun doublon, mais chaque enregistrement réussi génère une nouvelle `revision`. Le résultat utilise `customized=true` et `custom`, même avec des cibles identiques aux valeurs intégrées. Le badge **Règles actuelles conformes** compare les règles actives. Pour Pro, les deux règles mensuelles exactes doivent être actives avec la cible du modèle et les anciennes règles « préfixe 2 To → Gemini » et « exact 20 To → Gemini » doivent être désactivées. Une seule règle exacte conforme, ou une ancienne route encore active, empêche l’affichage du badge. À l’état initial, seules les cartes Ultra −75 % et Pro sur 12 mois sont conformes. Le badge ne prouve ni un clic d’enregistrement récent ni une réécriture effective.
4. La fusion et la désactivation des anciennes règles Pro se font d’abord dans une copie, puis l’ensemble est validé. Les règles désactivées comptent dans la limite de **30**. Avec 30 règles, modifier une entrée existante peut réussir ; si l’ajout dépasse 30, l’opération entière échoue avec **400**, sans aucune écriture. La configuration d’origine reste intacte : ni modèle partiel ni désactivation isolée ne sont enregistrés.
5. Une révision de page périmée, ou un changement entre la lecture de fusion et l’écriture, renvoie **409** sans rien enregistrer. Actualisez, vérifiez les dernières règles et réessayez. Un échec de lecture, d’écriture ou de relecture renvoie **503** sans message de succès ; vérifiez la configuration effective après actualisation avant de renvoyer. Pour `invalid`, recherchez d’abord un mélange d’anciennes et de nouvelles versions selon la section 7. Ne rétablissez explicitement les valeurs par défaut qu’après confirmation d’une configuration stockée corrompue avec la version actuelle. Les contrôles de modèle sont aussi désactivés pour `unavailable` ou en l’absence d’interface d’écriture.
6. Quittez l’offre ouverte ou mise en cache, puis rouvrez l’offre correspondante dans l’application Google. Pour Pro, utilisez une **page mensuelle Pro ou IA effectivement proposée**. Vérifiez **`test.version=g1-acq-v7.13-mappings`**, la concordance de `test.mappingRevision`, `test.mappingUpdatedAt` et `test.mappingStatus` avec la configuration actuelle et une heure `test.updatedAt` récente. Consultez les compteurs du modèle et de chaque source, ainsi que **`id` et `to` dans `test.matchedFrom`**. Seuls les deux SKU mensuels vers Gemini comptent pour Pro. Vérifiez séparément **version du rapport, conformité des règles, enregistrement du modèle, application à la prochaine réponse, appel d’achat natif, écran App Store et avantages du compte**. Enregistrer la configuration ne réécrit pas les historiques.

Les cinq cartes comptent uniquement leurs sources d’origine et les `to` valides explicitement enregistrés dans l’exécution. Un `to` absent ou invalide ne compte pas ; l’inférence des anciennes cibles dans le JSON et les tableaux historiques reste inchangée. Une règle `exact` exige l’égalité de la source complète ; une règle `prefix` exige que la source effective corresponde au préfixe. Chaque règle affiche son compteur et chaque ligne d’exécution n’est ajoutée qu’une fois au total. Les remplacements d’autres modèles, d’une même source vers une autre cible ou d’anciens SKU 2 To ordinaires vers Gemini issus du préfixe large ne gonflent pas le compteur Pro. Le total global `test.hitCount` ne remplace pas ce calcul.

| État de la carte | Affichage et signification |
|---|---|
| Les règles actuelles ne correspondent pas au modèle | **Ce modèle n’est pas appliqué aux règles actuelles.** Les anciens remplacements ne sont pas attribués au modèle actuel. |
| Les règles sont conformes, mais aucune exécution actuelle n’utilise cette configuration | **En attente d’une nouvelle réponse utilisant la configuration actuelle.** Cela couvre l’absence d’enregistrement, une ancienne version ou révision, ou une date/heure de configuration ou un état différents. |
| Configuration valide, modèle conforme et version, révision, date/heure de configuration et état d’exécution tous concordants | **Dernière réponse : remplacements pour ce modèle : N fois.** Les compteurs de chaque source sont affichés ; zéro remplacement reste explicitement **0**, y compris pour chaque source. |

Les compteurs décrivent uniquement des remplacements de texte HTTP. Ils ne contiennent ni requête de produit StoreKit, ni appel d’achat, ni code d’erreur, ni résultat d’écran d’achat. Un modèle conforme ne prouve pas non plus que ses sources apparaissent dans la dernière réponse. Attendre une réponse après enregistrement et disposer d’une exécution actuelle à zéro remplacement sont deux états différents.

Exemple : appliquez **Pro → Turquie 20 To → Ultra −75 % → Pro**. Les deux premières étapes activent les deux règles mensuelles exactes vers Gemini et la cible Turquie 20 To. Ultra −75 % change les cibles 20 To et 30 To en conservant les deux règles mensuelles. Appliquer Pro à nouveau laisse la cible 20 To à −75 %. Dans l’ordre inverse, Turquie 20 To puis Pro, les deux sont également conservés. Turquie 30 To ne change que 30 To. Si une ancienne règle exacte 20 To → Gemini existe, Pro la désactive ; appliquer ensuite Turquie 20 To peut réactiver cette même ligne en changeant sa cible. Pro sur 12 mois ne met à jour que l’ancien préfixe 2 To à −90 %, sans supprimer ni désactiver les deux règles mensuelles exactes. L’ancienne règle mensuelle exacte reste prioritaire. Pour revenir au préfixe, désactivez et enregistrez séparément `g1.ios.2tb.ai.m` et `g1.ios.ai.2tb.m.ip_3mo_75p.acq`, puis appliquez Pro sur 12 mois. Le nouveau candidat IA mensuel ne relève pas de l’ancien préfixe et ne sera donc pas redirigé vers −90 % par cette opération.

**Appliquer le modèle** fusionne ses règles en conservant les autres et reste en `custom`. **Rétablir les correspondances par défaut** remplace toute la configuration, efface les différences manuelles et revient aux trois règles intégrées en `discount75`. Aucune des deux opérations n’efface les historiques de collecte ou d’exécution. Les modèles n’ajoutent ni clé de stockage, ni schéma, ni champ JSON.

### 4.2 Modifier les règles, comprendre les valeurs par défaut et les exécutions

1. Dans Safari, ouvrez le [rapport local](https://one.google.com/g1-sku-report) et consultez la configuration actuelle. Préremplissez la source depuis une ligne de collecte ou utilisez directement le formulaire d’ajout. Les champs source et cible suggèrent les SKU collectés et les cibles des modèles ; la saisie manuelle d’identifiants complets reste possible.
2. Choisissez **Exacte (`exact`)** ou **Par préfixe (`prefix`)**, remplissez les identifiants source et cible, cochez **Activer cette règle** et cliquez sur **Enregistrer cette correspondance**. Modifiez chaque règle existante dans sa propre carte ; décocher l’activation exige aussi un enregistrement.
3. **Supprimer** retire la règle. **Rétablir les correspondances par défaut** restaure les trois règles ci-dessous et le mode `discount75`, sans effacer les historiques. Supprimer ou désactiver toutes les règles puis enregistrer laisse le mode `custom` et les réponses inchangées.
4. Un enregistrement réussi renvoie un message de confirmation fixe. Une saisie invalide reste affichée avec une erreur. En cas de conflit avec une ancienne page, actualisez, vérifiez la nouvelle configuration, puis ressaisissez et envoyez. En cas d’échec, suivez le retour affiché ; sans confirmation de succès, ne supposez pas que les nouvelles règles ont été utilisées.
5. Quittez les offres ouvertes ou en cache, puis rouvrez-les dans l’application Google pour que la prochaine réponse `/ai?` utilise la nouvelle configuration. Enregistrer ne modifie que la configuration ; la dernière exécution reste conservée jusqu’à l’écriture réussie d’une nouvelle réponse. Comparez `mappingConfig.revision` et `test.mappingRevision`, ainsi que la version, le mode et l’heure.
6. Depuis une offre réelle, ouvrez le parcours d’abonnement et consignez le nom du produit App Store, sa période, sa devise, le montant initial et le renouvellement ou l’erreur effective, puis exportez le JSON. Pour les règles par défaut, vérifiez les offres 2 To ou Pro, 20 To et 30 To ; pour les règles manuelles, vérifiez la source complète et le `to` réellement utilisé.

| Champ | Saisie et correspondance |
|---|---|
| `match` | `exact` correspond à la source complète ; `prefix` correspond à un SKU complet ayant un suffixe non vide après le préfixe |
| `from` | Source exacte : identifiant complet `g1.*`, `com.google.one.*` ou `com.google.gemini.*`. Un préfixe se termine par un point et contient encore des caractères après l’espace de noms. |
| `to` | Identifiant cible complet dans les mêmes trois espaces de noms ; ne se termine pas par un point et diffère de la source |
| Caractères des identifiants | Après l’espace de noms : 1 à 160 caractères `[A-Za-z0-9._-]`. Les préfixes ont la même limite. Les formulaires source et cible utilisent `maxlength=178` pour les 18 caractères de l’espace de noms Gemini plus un suffixe de 160 caractères ; la limite du suffixe ne change pas. Les espaces en début et fin sont retirés. |
| `enabled` | Case cochée : règle active. Une règle désactivée reste dans la liste, mais ne participe pas aux correspondances. |
| `id` | Identifiant stable de règle généré localement, conservé lors de la modification ou de la fusion d’une entrée existante ; ce n’est pas le SKU à réécrire |
| Limite et doublons | 30 règles maximum, y compris les désactivées. Les doublons de `match+from` ou d’identifiant de règle sont refusés. |

**Les règles exactes actives sont prioritaires sur les préfixes ; parmi plusieurs préfixes actifs correspondants, le plus long l’emporte.** Chaque identifiant d’origine est remplacé une seule fois, sans réécriture en chaîne des cibles. Par exemple, avec `g1.example.source → g1.example.middle` et `g1.example.middle → g1.example.final`, la source d’origine `g1.example.source` devient seulement `g1.example.middle`. La liste cumulée et la présence éventuelle de la cible dans le contenu n’interviennent pas dans le choix de la cible.

Le point d’entrée principal reconnaît les réponses `^https://one\.google\.com/`, collecte d’abord les identifiants, puis remplace uniquement les identifiants complets en clair dans `^https://one\.google\.com/ai\?`. Au premier usage ou après rétablissement des valeurs par défaut, le mode est `discount75` et ces trois règles sont activées :

| `id` | Type et source | Identifiant cible |
|---|---|---|
| `default-2tb` | Préfixe `g1.ios.2tb.` | `g1.2tb.ai.12months_ip_90p` |
| `default-20tb` | Exacte `g1.ios.20tb.m.v2` | `g1.20tb.3months_ip_75p.acq` |
| `default-30tb` | Exacte `g1.ios.30tb.ai.pro.m` | `g1.ai.ultra.3months_ip_75p.acq` |

La cible 2 To conserve −90 % sans `.acq` ; 20 To et 30 To conservent 3 mois à −75 %. Les règles par défaut et manuelles n’ont aucune offre de secours : `fallback=false`. La présence de cibles d’essai, −90 % ou −75 % dans la réponse d’origine ne change pas les règles. Si aucune règle ne correspond, si toutes sont désactivées ou si la liste est vide, la réponse est renvoyée telle quelle. Une configuration corrompue ou un échec de lecture suspend aussi la réécriture, sans supposer les valeurs par défaut.

| Champ d’exécution | Signification |
|---|---|
| `test.version` / `test.mode` | Version et mode lors de l’exécution. Ici : `g1-acq-v7.13-mappings` ; normalement `discount75` ou `custom`, et mode vide si la configuration est en erreur. |
| `test.mappingRevision` / `test.mappingUpdatedAt` / `test.mappingStatus` | Révision, date/heure UTC d’enregistrement et état de la configuration utilisée. Les anciennes valeurs absentes ne sont pas remplacées par celles de la configuration actuelle. |
| `test.matchedFrom` | Lignes `{id, to, count, fallback}` : `to` est la cible effective, `count` le nombre d’occurrences de la source ; ici `fallback=false` |
| `test.target` / `test.targetOrigin` | Cible du préfixe actif dont la source est exactement `g1.ios.2tb.` lors de l’exécution. Origine par défaut `user-specified`, manuelle `user-configured` ; les deux sont vides si ce préfixe manque. Les cibles des règles exactes figurent dans chaque `to`. |
| `test.hitCount` | Total des remplacements de toutes les règles ; journal `hits=N` |
| `test.annualHitCount` | Compteur de compatibilité limité aux sources commençant par `g1.ios.2tb.` : l’ancien mensuel `g1.ios.2tb.ai.m` compte, le nouveau candidat `g1.ios.ai.2tb.m.ip_3mo_75p.acq` ne compte pas. Journal `annualHits=N`, libellé HTML « dont 2 To ». Ce n’est ni le total de Pro ni la preuve d’un prélèvement annuel. |
| `test.updatedAt` | Heure UTC de la dernière exécution, indépendante de l’enregistrement de configuration |
| `test.status=rewritten` | Au moins une règle a effectué un remplacement |
| `test.status=no-match` | Aucune règle active ne correspond ; réponse inchangée |
| `test.status=non-text` | Contenu non textuel ; réponse inchangée |
| `test.status=config-error` | Configuration `invalid` ou `unavailable` ; réécriture suspendue et réponse conservée |

`configuredTarget`, `mappingConfig.target` et `test.target` restent des résumés de l’ancien préfixe `g1.ios.2tb.`, sans agréger les deux règles mensuelles exactes. Après application de Pro et désactivation de l’ancien préfixe large vers Gemini, le résumé peut être vide alors que les deux règles exactes fonctionnent. Si le préfixe −90 % par défaut est conservé, le résumé reste à −90 %. Consultez les cartes et `test.matchedFrom[].to` pour les cibles Gemini des règles exactes. Les nouvelles cartes calculent leurs compteurs à partir des données existantes, sans nouveau champ JSON ni changement de la signification de compatibilité d’`annualHitCount`.

Le préfixe de journal `[g1-acq]` et la version `g1-acq-v7.13-mappings` servent à repérer l’exécution. Les journaux indiquent le mode, l’état et la révision des correspondances, `hits` et `annualHits`, puis chaque ligne `SKU source → cible effective xN`. Le résumé de collecte conserve `status`, `addedCount`, `candidates`, `omittedCount`, `occurrences` et `saved=yes/no` ; seul `saved=yes` indique une écriture réussie. La version actuelle n’émet pas de journal d’offre de secours ; les anciens `fallback=identifiant_cible_complet` et, plus anciens encore, `fallback=75p` gardent leur sens historique.

La clé d’exécution conserve le dernier contrôle `/ai?` ; un contrôle ultérieur sans remplacement ou non textuel l’actualise aussi. Appliquer un modèle, modifier, supprimer, rétablir des règles ou mettre à jour ne réécrit pas l’historique. L’inférence des anciennes cibles utilise une constante 2 To par défaut fixe, jamais le nouveau `configuredTarget`. Les versions, origines et modes historiques sont conservés ainsi :

| Version historique | Cible 2 To conservée | Origine de la cible | Ultra et mode |
|---|---|---|---|
| `g1-acq-v7.12-mappings`, `g1-acq-v7.11-mappings`, `g1-acq-v7.10-mappings`, `g1-acq-v7.9-mappings` | Cible enregistrée à l’époque ; une cible manuelle peut différer du défaut ou être vide | Valeur de l’époque | Conserve `mode=discount75` ou `custom`, la révision d’origine, le `to` effectif et `fallback=false`, sans appliquer rétroactivement les nouveaux modèles. Les anciens remplacements « préfixe 2 To → Gemini » de v7.12 et « 20 To → Gemini » de v7.11 gardent leur ancien sens. |
| `g1-acq-v7.8-75p` | `g1.2tb.ai.12months_ip_90p` | `user-specified` | `mode=discount75`, 3 mois à −75 % fixes, `fallback=false` |
| `g1-acq-v7.7-trial` | `g1.2tb.ai.12months_ip_90p` | `user-specified` | `mode=trial` conserve son sens d’essai historique : lignes effectives avec essai d’un mois par défaut et secours à −90 % |
| `g1-acq-v7.7-discount` | `g1.2tb.ai.12months_ip_90p` | `user-specified` | `mode=discount` conserve son sens de réduction de 90 % : cible −90 % par défaut et secours −75 % |
| `g1-acq-v7.6` | `g1.2tb.ai.12months_ip_90p` | `user-specified` | Conserve les lignes effectives d’essai d’un mois par défaut et de secours −90 % ; un `mode` absent reste vide |
| `g1-acq-v7.5` | `g1.2tb.ai.12months_ip_90p` | `user-specified` | Conserve les lignes et états de secours de l’époque ; un mode absent reste vide |
| v7.3 et v7.4 | `g1.2tb.ai.annual_ip_90p.acq` | `user-specified` | Lignes de l’époque ; mode absent laissé vide |
| v7.2 | `g1.2tb.ai.annual.3months_ip_90p.acq` | `pattern-derived` | Lignes de l’époque ; mode absent laissé vide |
| v1 et v7.1 | `g1.2tb.ai.annual` | `legacy` | Abonnement annuel ordinaire historique ; mode absent laissé vide |

Les cibles Ultra historiques complètes ci-dessous servent uniquement à lire les anciennes données :

| Ancien mode | 20 To : défaut / secours | 30 To : défaut / secours |
|---|---|---|
| v7.7 `trial` | `g1.20tb.1month_eft.acq` / `g1.20tb.3months_ip_90p.acq` | `g1.ai.ultra.1month_eft.acq` / `g1.ai.ultra.3months_ip_90p.acq` |
| v7.7 `discount` | `g1.20tb.3months_ip_90p.acq` / `g1.20tb.3months_ip_75p.acq` | `g1.ai.ultra.3months_ip_90p.acq` / `g1.ai.ultra.3months_ip_75p.acq` |

Une cible identique ne prouve pas l’exécution de la nouvelle version. Les cibles 2 To de v7.5, v7.6, v7.7 et v7.8 correspondent au défaut actuel ; v7.9 a aussi les mêmes règles par défaut, mais conserve ses cibles manuelles historiques. L’ancien secours −75 % de v7.7 `discount` correspond également aux cibles Ultra actuelles. Dans l’historique, `fallback=true` signifie qu’une offre de secours a été utilisée. Le HTML affiche 75p, 90p ou « Oui » selon le `to` effectif ; si la cible est insuffisamment renseignée, il affiche seulement « Oui ». Les règles actuelles, les anciennes règles de correspondance v7.9 et les règles fixes v7.8 avec `fallback=false` affichent « Non ».

Le `mode` historique conserve sa valeur réelle ; s’il manque ou est inconnu, il reste vide. L’ancien `discount` signifie toujours −90 %. Pour les seules lignes 2 To de v1 sans `to`, la cible est complétée par `g1.2tb.ai.annual`. Un `annualHitCount` absent est calculé depuis leurs compteurs, et ces anciennes lignes sont affichées sans secours. Évaluez l’exécution en regardant ensemble version, mode, heure, `to` et `fallback`.

`hitCount>0` avec `annualHitCount=0` signifie qu’une règle dont la source ne commence pas par `g1.ios.2tb.` a été appliquée. Par défaut, il s’agit des sources 20 To ou 30 To ; après application de Pro, le nouveau candidat IA mensuel peut aussi en être la cause. Consultez les compteurs par source et `test.matchedFrom`, sans déduire l’offre de ce compteur de compatibilité. La collecte reconnaît les points encodés, mais la réécriture ne traite que les identifiants complets en clair dans le contenu d’origine de `/ai?`. Collecter un candidat ne signifie pas qu’une autre réponse l’a déjà réécrit.

## 5. Page locale, JSON, stockage et effacement

Le [rapport local](https://one.google.com/g1-sku-report) affiche **Gestion des SKU Google One**, **Page prise en charge par le script local** et **v7.13.0-fr.1**. Le script `http-request` de Shadowrocket sur le téléphone génère la page, avec ou sans barre oblique finale et paramètres. Il renvoie directement le HTML ou le JSON sans transmettre la requête à Google. Le HTML utilise uniquement des formulaires natifs, sans JavaScript de page, ressource externe ni envoi de télémétrie.

| Action | Résultat |
|---|---|
| GET ordinaire du rapport | Lit la configuration, la collecte cumulée et la dernière exécution ; n’écrit pas la configuration |
| [Exporter en JSON](https://one.google.com/g1-sku-report?format=json) | Export en lecture seule de `mappingConfig` et des champs existants `scan` et `test` |
| Appliquer le modèle | POST immédiat de fusion, écrivant uniquement la clé des correspondances ; succès 303 vers `/g1-sku-report?notice=preset`, sans nouvelle application à l’actualisation |
| Enregistrer, supprimer ou rétablir les valeurs par défaut | POST à l’adresse existante du rapport, écrivant uniquement la clé des correspondances ; succès 303 vers le rapport GET, sans nouvel envoi à l’actualisation |
| [Effacer les données de collecte et de test](https://one.google.com/g1-sku-report?clear=1) | Conserve l’ancien effacement par GET ; vide uniquement les deux clés d’origine, pas les correspondances |

Les formulaires exigent `Origin: https://one.google.com`. Si `Sec-Fetch-Site` est présent, il doit valoir `same-origin`. Le contenu doit être `application/x-www-form-urlencoded`, avec éventuellement `charset=UTF-8`, et ne pas dépasser 20 Ko comptés en octets UTF-8. Seuls ces trois en-têtes et le corps du formulaire sont lus, sans cookies ni en-têtes d’authentification. Les paramètres inconnus ou dupliqués et les encodages `%` invalides sont refusés. Un GET contenant `action` renvoie 405 sans modifier la configuration. Les liens ordinaires, paramètres et exports JSON n’appliquent aucun modèle. La CSP et les restrictions de même origine sont conservées. Les confirmations distinguent modèle enregistré, saisie manuelle enregistrée, suppression et rétablissement des valeurs par défaut.

Le formulaire de modèle n’accepte que `action=preset`, `revision` et `preset`. `preset` doit être l’un des cinq identifiants intégrés de la section 4.1. Champ manquant, identifiant inconnu, doublon ou champ supplémentaire : 400. Les règles viennent du catalogue local ; le formulaire n’envoie pas de SKU librement choisis. Ajouter `preset` à une autre action est également refusé. **Règles actuelles conformes** compare les règles actives ; Pro exige en plus les deux règles mensuelles exactes conformes et l’absence des anciennes règles actives « préfixe 2 To → Gemini » et « exact 20 To → Gemini ». Cette conformité est distincte du succès POST et des preuves d’exécution.

| Retour | Traitement |
|---|---|
| 400 : entrée invalide ou dépassement du modèle | Le formulaire manuel conserve les valeurs échappées pour correction. Un identifiant ou champ de modèle incorrect, ou plus de 30 règles après fusion, fait échouer toute l’opération sans écriture ; configuration initiale conservée. |
| 403 : origine incorrecte | Ouvrez l’adresse complète du rapport dans Safari sur le même téléphone et utilisez ses formulaires. |
| 413 : contenu supérieur à 20 Ko | Remplissez et enregistrez les règles une par une, avec les identifiants complets. |
| 415 : type de contenu incorrect | Utilisez le formulaire natif de la page. |
| 409 : page périmée ou changement de révision avant écriture | Actualisez et vérifiez les dernières règles avant de renvoyer. Une `revision` absente du formulaire de modèle donne 400 ; une révision périmée ou un conflit avant enregistrement donne 409. |
| 503 : échec de lecture, d’écriture ou de relecture | La page affiche un échec, sans succès. Actualisez pour vérifier la configuration réelle et attendez le rétablissement du stockage avant de renvoyer. |
| `mappingConfig.status=invalid` | Réécriture suspendue. Harmonisez d’abord les versions du rapport et du script de réponse selon la section 7. Si le JSON, le schéma ou les règles sont confirmés corrompus avec la version actuelle, exportez puis rétablissez explicitement les valeurs par défaut. |
| `mappingConfig.status=unavailable` | Interface de lecture indisponible ou lecture en erreur ; réécriture suspendue. Vérifiez la configuration après rétablissement du stockage. |

Les données sont dans le `$persistentStore` du téléphone ; toutes les heures sont en UTC. Les trois clés conservent le schéma 1 de v7.9. Appliquer un modèle n’ajoute aucun champ et ne migre pas automatiquement les anciennes configurations :

| Clé | Contenu |
|---|---|
| `g1.sku.scan.v1` | Candidats cumulés, occurrences, heures, version et mode réels de collecte, compteurs textuels, correspondants et non textuels, état de capacité et 10 événements maximum |
| `g1.pro.annual.test.v1` | Dernière version et mode d’exécution, préfixe source, lignes remplacées, cible et origine, compteurs, heure et état ; conserve `mappingRevision`, `mappingUpdatedAt` et `mappingStatus` de v7.9 |
| `g1.sku.mappings.v1` | `{schemaVersion:1, revision, updatedAt, customized, rules}`, 30 règles maximum |

Si la clé de correspondances manque ou est vide, les règles intégrées s’appliquent. Le défaut utilise `customized=false`. Le rétablissement enregistre `rules` vide et réutilise les trois règles intégrées. Appliquer un modèle ou enregistrer manuellement donne `customized=true`. Une liste explicitement vide désactive toute réécriture en restant `custom`. Un JSON, schéma ou jeu de règles corrompu donne `invalid` ; un échec de lecture donne `unavailable`. Les deux suspendent la réécriture.

| Champ JSON actuel | Signification |
|---|---|
| `reportVersion` | Version du rapport actuel `v7.13.0-fr.1`, indépendante des versions de collecte et d’exécution |
| `mappingConfig.status` | `default`, `custom`, `invalid` ou `unavailable` |
| `mappingConfig.revision` | Identifiant de modification actuel. Défaut non enregistré : `defaults-75p-v1`. Chaque enregistrement réussi produit une nouvelle révision de 48 caractères hexadécimaux minuscules. Sert au contrôle de concurrence, pas à l’authentification. |
| `mappingConfig.updatedAt` | Date/heure UTC ISO d’enregistrement ; vide pour le défaut non enregistré |
| `mappingConfig.mode` / `customized` | Défaut : `discount75` / `false`. Modèle ou enregistrement manuel : `custom` / `true`. Mode vide en cas d’erreur de configuration. |
| `mappingConfig.rules` / `limit` | Tableau actuel `{id, match, from, to, enabled}` et limite `30` |
| `mappingConfig.target` / `targetOrigin` | Cible du préfixe actif de source exactement `g1.ios.2tb.`. Origine `user-specified` par défaut, `user-configured` en manuel ; les deux sont vides si cette règle manque. |
| `mappingConfig.error` | Message d’erreur fixe, sans réaffichage du contenu stocké corrompu |
| `configuredMode` / `configuredTarget` | Dérivés du `mappingConfig` actuel ; par défaut `discount75` et `g1.2tb.ai.12months_ip_90p` |

Les champs complets de `mappingConfig` sont `status, revision, updatedAt, mode, customized, rules, target, targetOrigin, error, limit`. Enregistrer ne change que la configuration. `scan.mode` et `test.mode` viennent des enregistrements effectifs : valeurs absentes ou inconnues → chaîne vide en JSON et « Non renseigné » en HTML, sans inférence depuis la configuration, une ancienne version ou une cible. Les trois champs d’exécution de configuration déjà présents en v7.9 sont décrits en section 4 ; les anciennes valeurs absentes ne sont pas complétées avec les valeurs actuelles.

| Mode enregistré | Nom dans le rapport |
|---|---|
| `discount75` | Ultra : 3 mois à −75 % (25 % à payer) |
| `custom` | Correspondances manuelles |
| `trial` | Ultra : essai gratuit d’un mois prioritaire (ancien mode) |
| `discount` | Ultra : 3 mois à −90 % prioritaires (ancien mode) |
| Chaîne vide, valeur absente ou inconnue | Non renseigné |

Collecte et exécution sont écrites indépendamment dans deux clés. Les réponses de `one.google.com/` peuvent actualiser la collecte ; seuls les contrôles `/ai?` actualisent l’exécution. Une écriture échouée conserve l’ancien enregistrement. Vérifiez séparément modes et heures de la configuration, de la collecte et de l’exécution. Seul `g1-acq-v7.13-mappings` est marqué comme collecte actuelle. `g1-acq-v7.12-mappings`, `g1-acq-v7.11-mappings`, `g1-acq-v7.10-mappings`, `g1-acq-v7.9-mappings`, `g1-acq-v7.8-75p`, les deux entrées v7.7, `g1-acq-v7.6` et `pro-annual-test-v2` conservent leur version réelle. Une version inconnue ou une absence de données affiche « Aucune réponse de collecte enregistrée avec le script actuel ». Aucun historique de réponses manquant n’est inventé pour les anciennes données.

Chaque élément de `scan.skus` conserve `{id, count, lastSeen}`. Les mises à jour conservent les données cumulées et les 10 dernières réponses. Les événements n’ont pas de champ de mode ; le `scan.mode` actuel ne leur est pas attribué rétroactivement.

| Champ de collecte | Signification |
|---|---|
| `scan.version` | Version réelle de collecte ; actuellement `g1-acq-v7.13-mappings`, anciennes valeurs conservées |
| `scan.mode` | Mode lors de l’exécution, `discount75` ou `custom` ; vide si configuration en erreur. Anciens modes et absences conservés, sans inférence depuis le point d’entrée actuel. |
| `scan.updatedAt` | Heure UTC de la dernière écriture réussie des données de collecte |
| `scan.scannedResponses` | Total des réponses textuelles, sans les non textuelles ; signification d’origine conservée |
| `scan.matchedResponses` | Total des réponses textuelles contenant au moins un candidat reconnu, même déjà connu |
| `scan.nonTextResponses` | Total distinct des réponses non textuelles |
| `scan.recentResponses` | 10 événements maximum, JSON de l’ancien vers le récent avec retrait du plus ancien au-delà de 10 ; affichage HTML du récent vers l’ancien |

Chaque événement contient :

| Champ | Signification |
|---|---|
| `at` | Heure UTC du traitement de cette réponse |
| `path` | Catégorie fixe : `/`, `/ai`, `/plans`, `/_/…/data/batchexecute` ou `[autre chemin de one.google.com]` |
| `bodyType` | Type du contenu, sans le contenu lui-même |
| `status` | Diagnostic de collecte pour cette réponse, voir ci-dessous |
| `candidateCount` | Nombre de candidats distincts détectés dans cette réponse ; plusieurs apparitions du même identifiant ne font qu’un candidat |
| `addedCount` | Nombre d’identifiants distincts nouvellement ajoutés et effectivement conservés |
| `omittedCount` | Nombre d’identifiants distincts exclus de cette réponse faute de place parmi les 300 ; un identifiant exclu répété ne compte qu’une fois |

| `status` | Signification |
|---|---|
| `new-skus` | `addedCount>0` : nouveaux identifiants conservés ; prioritaire même avec `omittedCount>0` |
| `known-skus` | Tous les identifiants détectés étaient déjà enregistrés ; seuls les compteurs et dates de détection changent |
| `no-skus` | Aucun candidat détecté dans cette réponse textuelle |
| `limit-reached` | Uniquement si `addedCount=0` et `omittedCount>0` : aucun nouvel identifiant conservé et au moins un exclu faute de place |
| `non-text` | Réponse non textuelle, incrémente `nonTextResponses` |

`candidateCount`, `addedCount` et `omittedCount` comptent les identifiants distincts par réponse ; `scan.skus[].count` cumule les occurrences de texte. Ce sont deux mesures différentes. Si un ancien enregistrement n’a pas `recentResponses`, aucun historique n’est reconstruit depuis les anciennes heures ou les totaux. Seules les réponses nouvellement traitées produisent des événements. Les 10 dernières réponses ne représentent pas l’historique complet.

Les chemins sont expurgés en catégories fixes. Dans `/_/…/data/batchexecute`, `…` est un texte d’affichage constant ; les autres chemins deviennent `[autre chemin de one.google.com]`. L’ancienne catégorie de chemin enregistrée en chinois est reconnue et normalisée en français, sans perdre l’événement. Les événements et exports ne conservent ni paramètres de requête, ni URL complète, ni en-têtes de requête ou de réponse, ni corps de requête ou de réponse. Comparez l’heure de la dernière réponse et l’historique récent avec l’heure à laquelle vous avez ouvert l’offre.

**Effacer la collecte et les tests ne supprime pas les correspondances ; rétablir les valeurs par défaut n’efface pas les historiques.** `?clear=1` vide uniquement `g1.sku.scan.v1` et `g1.pro.annual.test.v1`, en conservant `g1.sku.mappings.v1`. Le rapport ordinaire et l’export n’effacent rien. Avant une remise à zéro, exportez. Après l’effacement, revenez au [rapport local](https://one.google.com/g1-sku-report) sans `clear=1` pour éviter qu’une actualisation de l’adresse d’effacement ne supprime les nouvelles données.

## 6. Collecter et vérifier les SKU non affichés avec Shadowrocket sur iOS

Ce projet fonctionne avec **iPhone, Shadowrocket et l’application Google**. Si une offre n’est pas affichée dans l’interface mais que son identifiant figure dans le contenu d’origine d’une réponse correspondante, la collecte l’extrait quand même. Un identifiant que le serveur n’a pas envoyé ne peut pas apparaître dans la liste.

1. Dans l’application Google, parcourez les accès réels aux offres mensuelles, annuelles et promotionnelles, puis attendez de nouvelles réponses.
2. Dans Safari, consultez les candidats d’origine du [rapport local](https://one.google.com/g1-sku-report). Cliquez sur une ligne pour préremplir la source, puis remplissez et enregistrez la règle selon la section 4. Les suggestions facilitent la saisie sans activer automatiquement de règle.
3. Rouvrez l’offre correspondant à la source. Vérifiez la prochaine réponse à partir de la version actuelle, de la révision, de l’heure d’enregistrement et de l’état de la configuration, ainsi que du `test.updatedAt` de cette exécution. Consultez les compteurs par source et les `id` et `to` de chaque ligne de `test.matchedFrom`. Pour Pro à 1 yuan, ouvrez une offre mensuelle Pro ou IA effectivement proposée : seuls l’ancien `g1.ios.2tb.ai.m` ou le candidat `g1.ios.ai.2tb.m.ip_3mo_75p.acq` vers Gemini sont comptés. Pour Turquie 20 To, vérifiez `g1.ios.20tb.m.v2` → `g1.ios.20tb.m` ; les deux modèles peuvent coexister. Par défaut, 2 To reste à −90 %, 20 To et 30 To à −75 %, avec `fallback=false`.
4. Ouvrez le parcours d’abonnement natif et consignez le produit App Store réel, sa période, le montant initial et le renouvellement ou l’erreur affichée, puis exportez le JSON pour comparer.

Les données brutes collectées et les cibles configurées sont enregistrées séparément. Une cible produite par remplacement ne devient pas automatiquement un SKU collecté. Le script traite uniquement les réponses réseau ; il n’appelle pas directement StoreKit dans l’application Google. [`Product.products(for:)`](https://developer.apple.com/documentation/storekit/product/products(for:)) et `SKProductsRequest` permettent à l’application concernée de demander des produits à partir d’identifiants connus, pas d’obtenir un catalogue exhaustif. Le rapport ne contient aucun champ pour les requêtes StoreKit, appels d’achat, produits retournés ou erreurs natives. Un remplacement décrit uniquement une réécriture de texte HTTP. Consignez séparément l’ouverture de l’App Store, le produit et le résultat de l’achat ; sans preuve provenant de l’appareil, laissez « Non renseigné ».

## 7. Interpréter les résultats courants

**Si le rapport affiche la version actuelle mais que l’application d’une cible Gemini donne `invalid` ou `config-error`, recherchez d’abord un mélange de versions du rapport et du script de réponse.** Le badge identifie uniquement le rapport. L’ancien script de réponse v7.10 rejette l’espace de noms Gemini ; les anciennes exécutions déjà stockées restent également visibles. Distinguez-les par leur heure et leur version effective.

1. Ouvrez l’[export JSON](https://one.google.com/g1-sku-report?format=json), sauvegardez les règles et diagnostics, puis notez `reportVersion`, `mappingConfig.status/revision` et `test.version/mappingStatus/mappingRevision/updatedAt`. Si le rapport signale une ancienne version d’exécution, rouvrez d’abord l’offre correspondante et actualisez pour comparer. Un enregistrement conservant une ancienne heure ne prouve pas que l’ancien script fonctionne encore.
2. Activez uniquement **G1 ACQ — Gestion des SKU** à la version de la section 1. Désactivez les anciens modules, le collecteur autonome et les scripts ajoutés manuellement en double. Dans la configuration du module, vérifiez les deux adresses fixes suivantes, puis reconnectez Shadowrocket :

   ```text
   https://cdn.jsdelivr.net/gh/networkchannel/g1-acq-francais@v7.13.0-fr.1/g1-acq-discount.js
   https://cdn.jsdelivr.net/gh/networkchannel/g1-acq-francais@v7.13.0-fr.1/g1-sku-report-discount.js
   ```

   Remplacez les anciens liens fixes `@v7.10.0`, `@v7.11.0` ou `@v7.12.0`, puis actualisez le module. Mettre à jour uniquement le rapport laisse l’ancien script de réponse en place. Vérifiez chaque installation issue d’un ancien tutoriel ou lien fixe ; le badge du rapport ne remplace pas ce contrôle.
3. Dans le rapport local, cliquez sur **Pro à 1 yuan · vérification des SKU mensuels → Appliquer le modèle**. Vérifiez que `exact g1.ios.2tb.ai.m` et le candidat `exact g1.ios.ai.2tb.m.ip_3mo_75p.acq` pointent tous deux vers `com.google.gemini.2tb.ai.m.3month_ip_99p` et sont activés. Les anciennes règles `prefix g1.ios.2tb.` et `exact g1.ios.20tb.m.v2` vers cette même cible Gemini doivent être désactivées, avec leurs identifiants, positions et cibles conservés. Les autres cibles — préfixe −90 %, Turquie 20 To, −75 % et cibles 20 To manuelles — gardent leurs valeurs et activations. L’installation, les GET ordinaires et la reconnexion n’effectuent pas cet enregistrement automatiquement ; aucune migration automatique ni suppression d’historique n’est nécessaire.
4. Quittez l’offre ouverte ou mise en cache, puis rouvrez une **page d’offres mensuelles Pro ou IA effectivement proposée**. Actualisez le rapport : `test.version=g1-acq-v7.13-mappings`, révision, heure d’enregistrement et état doivent correspondre à la configuration actuelle, et `test.updatedAt` doit être récent. Vérifiez séparément les compteurs des deux sources mensuelles, puis leurs `id` complets et leur `to` Gemini dans `test.matchedFrom`. Les anciens remplacements 2 To ordinaires vers Gemini ne comptent pas pour cette carte. L’attente signifie qu’aucune nouvelle exécution de la configuration actuelle n’est enregistrée ; zéro signifie que cette réponse actuelle n’a appliqué aucune de ces deux règles. Les remplacements d’autres modèles ne remplacent pas ce résultat.
5. Si l’heure est récente mais la version d’exécution ancienne, vérifiez l’adresse de téléchargement, les doublons du script de réponse et le point d’entrée réellement activé. Si l’heure n’a pas changé, vérifiez le cache, la réponse `/ai?`, le VPN, le déchiffrement HTTPS et les journaux `saved=no` ou « collecte des SKU indisponible » (`SKU collection unavailable` dans les anciennes versions). Les anciennes valeurs `scan.version` et `test.version` sont conservées, sans leur attribuer la version actuelle.
6. Si le rapport et les réponses utilisent tous deux la version actuelle mais que `mappingConfig.status` reste `invalid`, conservez l’état d’erreur et une sauvegarde des règles disponibles. Le rapport fournit une erreur fixe sans réafficher le contenu corrompu. Après confirmation que la version actuelle juge encore le JSON, le schéma ou les règles corrompus, utilisez explicitement **Rétablir les correspondances par défaut**, appliquez le modèle et reconstruisez vos règles manuelles depuis un export antérieur valide. Cela remplace les règles personnalisées mais conserve les historiques de collecte et d’exécution. Pour `unavailable` ou 503, suivez les retours réels de lecture, d’écriture ou de relecture. Le passage de 175 à 178 caractères dans les formulaires natifs Gemini corrige la limite des identifiants longs ; ce n’est pas la cause de l’échec d’une cible Pro courte.

| Observation | Étape suivante |
|---|---|
| Page Google ordinaire ou 404, sans badge local, version actuelle ni contrôles | Vérifiez le nouveau module, le VPN, ⓘ → déchiffrement HTTPS dans la configuration actuelle, `hostname one.google.com` et la confiance du certificat ; collez l’URL complète du rapport. |
| Règles conformes ou modèle enregistré, mais offre inchangée | L’enregistrement ne s’applique qu’à la prochaine réponse. Rouvrez une offre mensuelle Pro ou IA réellement proposée et comparez version, révision, heure de configuration, état, heure actuelle, compteurs par source et `id/to` de `test.matchedFrom`. |
| Carte Pro sans badge de conformité | Vérifiez les deux règles mensuelles exactes actives vers Gemini et les anciennes règles préfixe 2 To et exact 20 To vers Gemini encore actives. Appliquez le modèle pour enregistrer l’ensemble ; les autres cibles sont conservées. |
| Modèle non appliqué aux règles actuelles | La configuration ne correspond pas au modèle ; les remplacements historiques ne constituent pas un résultat actuel. |
| En attente d’une réponse utilisant la configuration actuelle | Vérifiez version, révision, heure de configuration et état ; rouvrez l’offre pour produire une nouvelle réponse. |
| Zéro remplacement pour ce modèle | Une exécution correspondant à la configuration existe, mais cette réponse n’a pas utilisé les sources et cibles du modèle. Distinguez les zéros par source de l’état d’attente. |
| Le mensuel pointe encore vers Gemini après Pro sur 12 mois | Les règles exactes sont prioritaires et le modèle 12 mois ne désactive pas les deux règles mensuelles. Désactivez-les et enregistrez pour retrouver le comportement par préfixe. |
| Les deux règles Pro exactes sont actives, mais `configuredTarget` est vide ou à −90 % | Ce champ résume l’ancien préfixe 2 To. Consultez les compteurs par source et les cibles effectives de `matchedFrom`. |
| Plus de 30 règles après fusion | Échec 400 de toute l’opération, aucune écriture. Supprimez les règles inutilisées et réessayez. À 30 règles, une mise à jour d’entrées existantes peut encore réussir. |
| Configuration `custom`, exécution encore `discount75`, `trial` ou `discount` | L’historique n’est pas réécrit. Vérifiez version, mode et heure pour savoir si la nouvelle réponse a été enregistrée. |
| Rapport actuel, collecte ou exécution en v7.12, v7.11, v7.10 ou antérieure | Considérez d’abord qu’il s’agit d’anciens enregistrements conservés. Rouvrez l’offre et comparez les heures ; une heure récente avec ancienne version indique un mélange de versions ou des doublons à rechercher. |
| Mode de collecte actualisé, exécution encore ancienne | Les deux clés s’écrivent indépendamment et n’ont pas le même périmètre. Vérifiez qu’une réponse `/ai?` produit une nouvelle exécution. |
| `invalid` ou `config-error` avec des cibles Gemini | Harmonisez d’abord les versions du rapport et des réponses. Si la corruption est confirmée avec la version actuelle, exportez puis rétablissez explicitement les valeurs par défaut. |
| `unavailable` ou échec d’enregistrement 503 | Vérifiez le stockage local. La page n’a pas annoncé de succès ; actualisez pour voir la configuration réelle. |
| Conflit 409 | La révision de l’ancienne page est périmée. Actualisez, vérifiez les dernières règles, puis renvoyez. |
| Règles invalides, dupliquées ou plus de 30 | Corrigez les valeurs conservées dans le formulaire. Les règles désactivées comptent aussi pour les limites et doublons. |
| `no-match` après désactivation ou suppression de toutes les règles | Les règles vides ou désactivées ne réécrivent rien. Le rétablissement recrée les trois règles actives par défaut. |
| Uniquement `known-skus`, aucun nouvel identifiant | Données déjà connues ; comparez compteurs, dates de détection et dernier événement. |
| Les trois compteurs et la dernière heure ne changent pas | Vérifiez d’abord `saved=no` ou l’indisponibilité de la collecte, puis cache, périmètre des réponses, unicité du point d’entrée et déchiffrement. |
| Identifiant collecté, mais pas de réécriture | Vérifiez activation, type exact ou préfixe, identifiant complet en clair et périmètre `/ai?`. Collecte et réécriture n’ont pas le même périmètre. |
| `hitCount>0` et `annualHitCount=0` | Le compteur de compatibilité ne compte que les sources commençant par `g1.ios.2tb.`. Le nouveau candidat IA mensuel n’y entre pas non plus. Consultez les compteurs par source et les `id/to` effectifs. |
| Ancien mode, ancienne cible ou `fallback=true` encore affichés | Lisez-les selon les tableaux historiques de la section 4, sans leur appliquer la configuration actuelle. Une cible identique ne prouve pas une nouvelle exécution. |
| `addedCount=0` et `omittedCount>0` | Limite de 300 identifiants atteinte. Si nécessaire, exportez puis effacez uniquement collecte et exécution ; les correspondances restent conservées. |
| Réécriture effectuée, mais écran d’achat absent, en erreur ou avec un autre produit | Consignez séparément le `to` réel, le produit ou l’erreur native, l’éventuel appel d’achat et le produit, la période et le prix de l’écran. Un remplacement HTTP ne prouve ni appel d’achat, ni affichage de l’écran, ni disponibilité pour ce compte. |

Suivez la séquence **noter → rouvrir l’offre réelle → actualiser et comparer**. Réinstaller ou effacer en boucle ne force pas le serveur à envoyer de nouveaux identifiants. Les anciens enregistrements dépourvus de mode ou d’historique restent vides ; rien n’est inventé.

## 8. Modèle de relevé sur appareil

```text
Date/heure de collecte et de test (avec fuseau) : [à remplir]
Versions iOS / application Google / Shadowrocket : [à remplir]
Seul module principal actif : G1 ACQ — Gestion des SKU
Adresse principale : https://cdn.jsdelivr.net/gh/networkchannel/g1-acq-francais@v7.13.0-fr.1/g1-acq-ultra-discount.sgmodule
Adresse réelle du module / version publiée : [à remplir ; version actuelle v7.13.0-fr.1]
Version de réponse attendue : g1-acq-v7.13-mappings
État de désactivation des anciens modules et du collecteur autonome : [état réel]
Heure de reconnexion / réouverture de l’offre : [à remplir]
Badge local du rapport / reportVersion : [affichage réel ; actuellement v7.13.0-fr.1]
configuredMode / configuredTarget actuels : [valeurs réelles ; défaut discount75 / g1.2tb.ai.12months_ip_90p]
mappingConfig.status / customized / error actuels : [à remplir]
mappingConfig.revision / updatedAt actuels (UTC) : [à remplir]
mappingConfig.rules actuelles : [{id, match, from, to, enabled}, 30 règles maximum]
Actions de cette session (modèle / ajout / modification / désactivation / suppression / rétablissement) : [actions réelles]
Identifiant / titre du modèle : [pro-1yuan / tr-ultra-20tb / tr-ultra-30tb / ultra-75p / pro-12months-90p ; « Non utilisé » si aucun]
Conformité des règles sur la carte : [affichage réel ; Pro exige les deux règles mensuelles exactes conformes et les deux anciennes routes Gemini désactivées ; ce n’est pas une preuve d’exécution]
Diagnostic du modèle : [non appliqué / attente d’une nouvelle réponse de la configuration actuelle / N remplacements dans la dernière réponse]
Compteur effectif de chaque source du modèle : [chaque source ; distinguer zéro, non appliqué et attente]
Ancien mensuel g1.ios.2tb.ai.m→com.google.gemini.2tb.ai.m.3month_ip_99p : [activation et compteur de cette exécution]
Candidat AI mensuel g1.ios.ai.2tb.m.ip_3mo_75p.acq→com.google.gemini.2tb.ai.m.3month_ip_99p : [activation et compteur ; conserver le statut de candidat tant que l’offre n’est pas vérifiée]
Règles / identifiants / positions / activations avant et après fusion : [différences effectives et éléments conservés]
Ancien prefix g1.ios.2tb.→com.google.gemini.2tb.ai.m.3month_ip_99p : [état initial et après Pro ; « Absent » si inexistant]
Ancien exact g1.ios.20tb.m.v2→com.google.gemini.2tb.ai.m.3month_ip_99p : [état initial et après Pro ; « Absent » si inexistant]
Autres cibles / activations : [conservation du préfixe −90 %, Turquie 20 To, −75 % ou cibles manuelles]
Désactivation des deux règles mensuelles exactes pour revenir au préfixe : [état de chacune ; « Non effectué » si sans objet]
Résultat d’enregistrement / message d’erreur : [affichage réel ; « Non effectué » si sans objet]
Confirmation POST / adresse après 303 : [à remplir ; en cas d’échec, code réel et configuration]
Heure de réouverture de l’offre après enregistrement : [à remplir]
scan.version / mode / updatedAt réels (UTC) : [enregistrement réel ; ne pas réattribuer de version aux historiques ni compléter un mode absent]
scannedResponses / matchedResponses / nonTextResponses avant et après ouverture : [à remplir]
Heure de la dernière réponse avant et après ouverture : [à remplir ; « Non renseigné » si absente]
scan.recentResponses : [10 événements maximum, ancien→récent en JSON, récent→ancien en HTML ; ne pas inventer de mode d’événement]
Dernier événement at / path / bodyType / status : [UTC, chemin expurgé, type, état de collecte]
Dernier événement candidateCount / addedCount / omittedCount : [à remplir]
Offre réelle de l’application Google / SKU source complet d’origine : [affichage et collecte réels]
Cible 2 To par défaut : g1.2tb.ai.12months_ip_90p (sans .acq)
Cibles 20 To / 30 To par défaut : g1.20tb.3months_ip_75p.acq / g1.ai.ultra.3months_ip_75p.acq
Cible du modèle / des règles manuelles : [configuration réelle ; « Par défaut » si aucun modèle ni règle manuelle]
Entrée attendue pour Pro à 1 yuan : offre mensuelle Pro ou IA réellement proposée ; sans réutiliser les sources Ultra 20 To ou 30 To
Correspondance Pro à 1 yuan nº 1 : exact g1.ios.2tb.ai.m→com.google.gemini.2tb.ai.m.3month_ip_99p
Correspondance Pro à 1 yuan nº 2 : exact g1.ios.ai.2tb.m.ip_3mo_75p.acq→com.google.gemini.2tb.ai.m.3month_ip_99p (candidat IA mensuel, offre à vérifier sur appareil)
Sources exclues du modèle Pro à 1 yuan : annuelles, helium, anciennes promotions 2 To ordinaires, 20 To et 30 To ; restent traitées par les autres règles existantes
Correspondance attendue Turquie 20 To : exact g1.ios.20tb.m.v2→g1.ios.20tb.m
Prix publics de référence en Turquie : 20 To 1 989,99 TRY ; 30 To 2 949,99 TRY ; ne constituent pas un relevé du montant, de la période, de l’achat ou des avantages de cette session
Source historique PR nº 8 : relevé d’achat de duwqijlk via l’ancienne entrée 20 To→Pro ; référence historique uniquement, sans preuve pour les deux règles mensuelles exactes ni pour l’achat de ce compte
test.version / mode / updatedAt réels (UTC) : [enregistrement réel, sans compléter depuis la configuration actuelle]
test.mappingRevision / mappingUpdatedAt / mappingStatus réels : [à remplir ; « Non renseigné » si absents d’un ancien enregistrement]
Concordance entre révision actuelle et révision d’exécution : [résultat de comparaison]
test.matchedFrom : [chaque ligne {id, to, count, fallback} ; false dans cette version, valeurs d’origine pour l’historique]
test.target / targetOrigin : [résumé de la cible de l’ancien préfixe g1.ios.2tb. et origine ; vide ne signifie pas que les deux règles exactes sont désactivées ; origine user-specified / user-configured / pattern-derived / legacy / vide]
test.hitCount / annualHitCount / status : [total / remplacements des sources g1.ios.2tb. / état ; annualHitCount inclut l’ancien 2tb.ai.m, pas le nouveau candidat ai.2tb.m ; voir les compteurs par source pour le modèle]
Version / mode / heure / to / fallback historiques conservés : [valeurs effectives ; absences laissées vides]
Mode / état de configuration / révision / saved / hits / annualHits des journaux : [valeurs effectives]
fallback des journaux : [aucun journal de secours dans cette version ; anciennes valeurs conservées]
Application d’entrée / application réellement responsable de l’achat : [observation réelle ; « Non renseigné » sans relevé]
productId de requête StoreKit / produit retourné / domain et code d’erreur : [uniquement données réelles de l’appareil ; absentes du rapport HTTP ; « Non renseigné » sans relevé]
Appel d’achat natif effectué ? : [relevé réel de l’appareil ; un remplacement HTTP ne prouve aucun appel ; « Non renseigné » sans preuve]
Ouverture de l’App Store / produit / période : [affichage réel]
Devise / premier montant / renouvellement / message d’erreur : [affichage réel ; nom du modèle et prix publics ne garantissent pas le prix de cette session]
Achat terminé ? / avantages du compte après achat : [résultat réel ; « Aucun achat » si non effectué]
Fichier JSON exporté pour cette session : [à remplir]
```

## 9. Vérifications hors ligne et génération des copies

Avec Node.js 22 ou ultérieur (validation des attributs `pattern` natifs selon la sémantique UnicodeSets `v`), exécutez à la racine du dépôt :

```sh
node tools/build-variants.cjs --check
node --test tests/*.test.cjs
```

[lib/mapping-config.js](../lib/mapping-config.js) fournit le moteur partagé. [tools/build-variants.cjs](../tools/build-variants.cjs) l’intègre dans les blocs générés de [g1-acq.js](../g1-acq.js) et [g1-sku-report.js](../g1-sku-report.js), puis génère [g1-acq-discount.js](../g1-acq-discount.js) et [g1-sku-report-discount.js](../g1-sku-report-discount.js). Après modification des sources, lancez `node tools/build-variants.cjs`. `--check` vérifie uniquement les blocs des deux sources et les deux copies, sans écriture.

Les vérifications couvrent les cinq modèles et leurs véritables formulaires, POST et redirection 303 ; la distinction des deux sources mensuelles exactes par rapport aux offres annuelles, helium et anciennes promotions 2 To ordinaires ; la coexistence de Pro et Turquie 20 To et le changement indépendant des sources ; la désactivation atomique des anciennes règles « préfixe 2 To » et « exact 20 To » vers la même cible Gemini, en préservant les autres cibles ; la fusion et l’activation des mêmes sources avec conservation des identifiants et positions ; les autres règles manuelles et désactivées ; les applications répétées et changements de révision ; la mise à jour à 30 règles et l’échec atomique en cas d’ajout au-delà ; les modèles inconnus, champs altérés, anciennes pages, conflits avant enregistrement et échecs de lecture, d’écriture ou de relecture.

Les cartes sont vérifiées pour la conformité des deux règles exactes et des deux anciennes routes, les conditions de version, révision, heure de configuration et état, la distinction entre non appliqué, attente et zéro actuel, les compteurs d’une ou deux sources du modèle et l’exclusion de Pro des autres sources, autres cibles et anciennes lignes 2 To ordinaires. Sont aussi couverts : le préfixe Pro sur 12 mois qui ne remplace pas les deux règles mensuelles exactes ; les règles par défaut −75 % et 2 To ; ajout, modification, suppression, désactivation et rétablissement manuels ; listes vides ; priorité exacte, préfixe le plus long et remplacement unique ; les trois espaces de noms ; le suffixe Gemini de 160 caractères et l’identifiant complet de 178 caractères dans les formulaires natifs, POST, exécution, JSON et HTML ; le refus d’un suffixe de 161 caractères ; l’indépendance des historiques ; les limites 300 et 10 ; le JSON, les liens de version fixes des modules et les marqueurs de lecture du corps des requêtes. Consignez les résultats selon la sortie réelle des commandes ; les observations sur appareil se renseignent selon la section 8.
