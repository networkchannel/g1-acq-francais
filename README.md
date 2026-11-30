> 💬 **Groupe de discussion sur les bons plans IA** : https://t.me/muihbb — promotions IA, offres d’abonnement et astuces pour payer moins cher.

# g1-acq · Outil de remplacement des SKU

**Remplacez les identifiants de produit (SKU) des pages d’offres de l’application Google avec Shadowrocket et appliquez des modèles prédéfinis en un clic depuis la page de gestion locale.**

La fonction principale de ce projet est le **remplacement des SKU** : lorsque le téléphone reçoit la réponse d’une page d’offres, le script remplace les identifiants de produit d’origine par les identifiants cibles, selon les règles enregistrées. L’application charge ensuite les produits correspondants. Le prix, la période et les avantages dépendent des informations réellement renvoyées par l’App Store et Google One ; le script modifie uniquement les identifiants de produit.

Le projet propose aussi la collecte des SKU d’origine, des correspondances manuelles et un export JSON. La configuration et les données restent sur le téléphone utilisé.

> **Version française** de [crhywun/g1-acq](https://github.com/crhywun/g1-acq), fondée sur le commit `c51031b61eb860fc56d9ed1c57ae0eb76005d66d` (v7.13.0). Les textes, commentaires et documents sont traduits ; les SKU, clés de stockage et identifiants techniques sont conservés. Les liens d’installation ci-dessous chargent cette copie française.

## Modèles de remplacement intégrés

La version **v7.13.0-fr.1** propose les cinq modèles suivants. Cliquez sur **Appliquer le modèle** dans la page de gestion pour les enregistrer, sans modifier le script.

| Modèle | Type de correspondance | SKU source → SKU cible |
|---|---|---|
| **Pro à 1 yuan · vérification des SKU mensuels** | Deux correspondances exactes | `g1.ios.2tb.ai.m` → `com.google.gemini.2tb.ai.m.3month_ip_99p`<br>`g1.ios.ai.2tb.m.ip_3mo_75p.acq` → `com.google.gemini.2tb.ai.m.3month_ip_99p` |
| **Turquie 20 To · prix relevé : 1 989,99 TRY** | Correspondance exacte | `g1.ios.20tb.m.v2` → `g1.ios.20tb.m` |
| **Turquie 30 To · prix relevé : 2 949,99 TRY** | Correspondance exacte | `g1.ios.30tb.ai.pro.m` → `g1.ios.30tb.m` |
| **Ultra 20 To et 30 To · 3 mois à −75 %** | Deux correspondances exactes | `g1.ios.20tb.m.v2` → `g1.20tb.3months_ip_75p.acq`<br>`g1.ios.30tb.ai.pro.m` → `g1.ai.ultra.3months_ip_75p.acq` |
| **2 To et Pro · 12 mois à −90 %** | Correspondance par préfixe | `g1.ios.2tb.` → `g1.2tb.ai.12months_ip_90p` |

- **75p** signifie 75 % de réduction : vous payez 25 % du prix. **90p** signifie 90 % de réduction : vous payez 10 % du prix.
- « 1 yuan » et les montants en livres turques servent à désigner des offres candidates ou des prix relevés publiquement. Le produit, le montant et la période à retenir sont ceux de l’écran d’achat affiché par l’App Store. La deuxième source de Pro à 1 yuan est un SKU candidat IA mensuel déjà collecté ; l’offre associée reste à vérifier sur appareil.
- À la première installation, sans configuration personnalisée, les règles par défaut sont **20 To et 30 To sur 3 mois à −75 %** et **2 To sur 12 mois à −90 %**. Pour choisir un autre modèle, appliquez-le dans la page de gestion. Une mise à jour conserve la configuration existante.

## Guide d’utilisation

### Étape 1 : installer Shadowrocket

Installez **[Shadowrocket](https://apps.apple.com/app/shadowrocket/id932747118)** depuis l’App Store. Le nom chinois « petite fusée » employé dans le dépôt d’origine désigne cette application.

### Étape 2 : préparer la connexion dans Shadowrocket

**Le but est d’activer Shadowrocket sur l’iPhone. Vous n’avez pas à créer un serveur Google ni à héberger ce programme.**

Le guide d’origine suppose que Shadowrocket dispose déjà d’une connexion proxy fonctionnelle. Un **serveur proxy** est une connexion enregistrée dans l’application, avec une adresse, un port et des paramètres d’accès. Un **lien d’abonnement proxy** permet d’importer une liste de ces connexions. Il ne s’agit pas de l’abonnement Google One ni du lien du module G1 fourni à l’étape 4.

**Si vous utilisez déjà Shadowrocket :**

1. Ouvrez son écran **Accueil** et sélectionnez votre connexion habituelle.
2. Activez l’interrupteur de connexion. Lors de la première activation, iOS peut demander l’autorisation d’ajouter une configuration VPN : acceptez pour permettre à Shadowrocket de fonctionner.
3. Vérifiez que vous pouvez toujours ouvrir une page Google, puis passez à l’étape 3. Inutile d’ajouter un autre serveur.

**Si vous venez d’installer Shadowrocket :**

- Si vous avez un **lien d’abonnement proxy**, importez-le depuis l’ajout de connexion de Shadowrocket. Si vous avez plutôt une **adresse, un port et des identifiants**, ajoutez une connexion avec les paramètres fournis par votre service.
- Sélectionnez ensuite la connexion importée et activez l’interrupteur de l’écran **Accueil**, comme ci-dessus.
- Si vous n’avez aucune de ces informations, cette partie du guide d’origine suppose un prérequis que vous n’avez pas encore. Le dépôt G1 ne fournit pas de serveur ni de lien d’abonnement proxy. La [fiche officielle de Shadowrocket](https://apps.apple.com/app/shadowrocket/id932747118) précise que l’application n’inclut pas de service proxy ni de ressources serveur.

**À retenir :** la connexion Shadowrocket fait circuler le trafic de l’iPhone ; le **module G1**, installé à l’étape 4, contient les scripts de ce projet. Installer le module ne crée pas une connexion proxy. Gardez Shadowrocket activé pendant l’ouverture du rapport et la consultation des offres dans l’application Google.

<a id="configuration-https"></a>

### Étape 3 : activer le déchiffrement HTTPS, installer le certificat et lui faire confiance

1. Ouvrez l’onglet **Configuration** de Shadowrocket, puis touchez **ⓘ à droite de la configuration utilisée**.
2. Ouvrez **Déchiffrement HTTPS** (HTTPS Decryption) et activez-le.
3. Générez et installez le certificat depuis cet écran. Si vous disposez déjà d’un certificat Shadowrocket fonctionnel et approuvé, vous pouvez le réutiliser.
4. Dans iOS, ouvrez **Réglages → Général → VPN et gestion de l’appareil** et installez le profil du certificat Shadowrocket.
5. Ouvrez ensuite **Réglages → Général → Informations → Réglages des certificats** et activez la confiance pour le certificat racine Shadowrocket correspondant.

**Le point d’entrée est le bouton ⓘ à droite de la configuration actuelle, encadré en rouge ci-dessous :**

<p align="center">
  <img src="docs-config-entry-example.png" alt="Capture traduite en français : onglet Configuration de Shadowrocket, avec le bouton d’information de la configuration actuelle encadré en rouge" width="420">
</p>

*Illustration traduite de la capture d’origine. Touchez le bouton ⓘ encadré, à droite du fichier de configuration ; cet écran ne sert pas à ajouter un serveur proxy.*

### Étape 4 : installer le module de ce projet

Copiez cette adresse du module, fixée à la version française :

```text
https://cdn.jsdelivr.net/gh/networkchannel/g1-acq-francais@v7.13.0-fr.1/g1-acq-ultra-discount.sgmodule
```

**Adresse de la page de gestion des SKU après installation :** <https://one.google.com/g1-sku-report>

1. Dans Shadowrocket, ouvrez **Configuration → Modules**, ajoutez le lien ci-dessus et installez le module.
2. Activez **G1 ACQ — Gestion des SKU**. Si d’anciens modules G1 ou d’autres copies du script sont installés, désactivez-les pour ne garder qu’un seul script de réécriture actif.
3. Revenez au **Déchiffrement HTTPS** de la configuration actuelle et vérifiez que la liste `hostname` contient `one.google.com`. Le module ajoute automatiquement ce domaine avec `%APPEND%`.
4. Déconnectez puis reconnectez Shadowrocket pour appliquer le module et la configuration de déchiffrement.

Le module contient déjà le script de réécriture des réponses et celui de la page de gestion. Il n’est pas nécessaire de les ajouter séparément.

### Étape 5 : ouvrir la page de gestion et appliquer un modèle

**Copiez l’adresse complète suivante et ouvrez-la dans Safari, sur le téléphone où le module est installé :**

```text
https://one.google.com/g1-sku-report
```

1. Gardez Shadowrocket connecté et collez l’adresse complète dans Safari pour ouvrir la **page de gestion des SKU**.
2. Vérifiez la présence du badge **Page prise en charge par le script local · v7.13.0-fr.1**.
3. Dans **Modèles de correspondances prédéfinis**, cliquez sur **Appliquer le modèle** de la carte choisie et attendez le message de confirmation.
4. Rouvrez l’offre correspondante dans **l’application Google (icône G multicolore) → Gestion de Google One** : pour Pro à 1 yuan, vérifiez les offres mensuelles Pro ou IA ; pour les modèles Turquie, les offres 20 To ou 30 To.
5. Revenez dans Safari et actualisez le rapport. Consultez le **nombre de remplacements pour ce modèle**, les compteurs par SKU source et les cibles effectivement utilisées. La dernière version d’exécution doit être `g1-acq-v7.13-mappings`.
6. Depuis l’offre correspondante, ouvrez le parcours d’abonnement et vérifiez le produit, le prix et la période renvoyés par l’App Store.

**Appliquer un modèle enregistre d’abord la configuration locale. Les nouvelles règles sont lues lors de la prochaine réponse correspondante d’une page d’offres.** Quittez puis rouvrez une page déjà affichée. Les compteurs du rapport décrivent les remplacements de texte dans les réponses HTTP ; vérifiez séparément l’écran d’achat et les avantages du compte sur le téléphone.

**Exemple d’écran d’offres Ultra, traduit en français :**

<p align="center">
  <img src="docs-ultra-plans-example.png" alt="Capture traduite en français : offres Google One Ultra de 20 To et 30 To, avec le bouton Souscrire à cette offre encadré sur la carte 20 To" width="420">
</p>

*Cette capture d’origine présente des prix en dollars taïwanais (NT$). Elle sert à repérer les cartes d’offres et le bouton de souscription ; elle n’illustre pas un prix garanti par le module. Les textes ont été traduits avec imagegen, et les montants ainsi que les repères rouges ont été conservés.*

## Changer de modèle et gérer les correspondances manuelles

- **Pro à 1 yuan et les modèles Turquie 20 To et 30 To peuvent coexister**, car leurs SKU sources diffèrent.
- **Les modèles Turquie et Ultra −75 % partagent les sources 20 To et 30 To.** Pour un même SKU source et un même type de correspondance, la dernière cible appliquée l’emporte. Ultra −75 % met à jour les deux règles ensemble.
- **Les règles exactes sont prioritaires sur les préfixes.** Le modèle « 12 mois à −90 % » ne remplace pas les deux règles mensuelles exactes de Pro à 1 yuan. Pour retrouver l’ancien comportement par préfixe, désactivez d’abord ces deux règles dans la gestion des correspondances.
- Après une mise à jour depuis une ancienne version, appliquer à nouveau Pro à 1 yuan désactive les anciennes règles qui redirigeaient tout le préfixe 2 To ou la source 20 To vers cette même cible à 1 yuan. Les autres cibles et les historiques sont conservés.
- La page permet aussi d’ajouter, de modifier, d’activer, de désactiver et de supprimer des correspondances, dans la limite de **30 règles**. **Rétablir les correspondances par défaut** réinstalle les trois règles initiales.

Si la page affiche « En attente d’une nouvelle réponse utilisant la configuration actuelle », rouvrez l’offre, puis actualisez. Si elle indique **0 remplacement** pour la configuration actuelle, comparez la liste des SKU d’origine avec les sources du modèle.

Le **[guide détaillé](docs/pro-annual-test.md)** décrit le dépannage, les champs et la manière de consigner les résultats.

## Vérifications de développement

Avec **Node.js 22 ou ultérieur**, exécutez ces commandes à la racine du dépôt :

```sh
node tools/build-variants.cjs --check
node --test tests/*.test.cjs
```

## Remerciements

Merci à [@cehomecambodia-lang](https://github.com/cehomecambodia-lang) ([PR nº 3](https://github.com/crhywun/g1-acq/pull/3)) et à [@duwqijlk](https://github.com/duwqijlk) ([PR nº 8](https://github.com/crhywun/g1-acq/pull/8)) pour leurs contributions.
