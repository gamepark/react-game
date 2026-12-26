# Portrait et mobile dans le framework

Statut : **étapes 1 à 4 codées**. L'étape 5 (zoom du plateau) fera l'objet d'une proposition séparée.

## En bref

- Le jeu donne ses locators et ses dimensions de table pour le portrait, à côté de ceux du paysage. Le framework choisit, et replace les pièces quand on tourne le téléphone.
- Les fenêtres du framework (aide, tutoriel, résultat), le bandeau, les menus, le journal et le chat s'affichent bien en portrait sans rien écrire dans le thème.
- Seul un jeu qui déclare `portrait` (ou `orientation="any"` ou `"portrait"`) est concerné. Les autres ne changent pas.
- Le zoom du plateau seul (deux doigts sur le plateau) est traité à part, en dernier : c'est le plus gros morceau, et un seul jeu en a besoin.

## Ce qui existe déjà

| Dans le framework | Ce qui manque |
|---|---|
| `orientation="any"` sur `GameProvider` | Ne sert qu'à ne pas verrouiller l'écran en plein écran. Rien d'autre ne le lit. |
| `GameTable` accepte n'importe quelles dimensions, donc aussi une table haute | Le jeu doit savoir seul quand en changer. |
| `locationOrigin` : un locator peut s'accrocher au bas ou à droite de la table | Rien. Utile quand la hauteur varie. |
| `zoom={false}` laisse le zoom natif de la page | Interdit si un doigt est posé sur une pièce déplaçable (`touch-action: none` dans `DraggableMaterial`). |
| `--gp-scale` agrandit l'interface sur téléphone | Les largeurs restent pensées pour le paysage. |

Pourquoi The Hunger a dû passer par une variable globale : un locator n'a pas accès aux hooks, et `MaterialContext` ne dit rien de l'écran. De plus, les pièces sont mémorisées selon leur position : sans signal, elles ne bougent pas quand on tourne le téléphone. D'où le `key` qui remonte toute la table.

Pourquoi les fenêtres débordent : leurs tailles sont en `em`, et l'`em` est environ deux fois plus grand, par rapport à la largeur, quand la table est haute. Le tutoriel fait 80 em, soit de 135 à 165 % de la largeur d'un iPhone avec la table de The Hunger, selon que les barres de Safari sont visibles ou non.

## 1. Tri des contournements de The Hunger

| Contournement | Destination |
|---|---|
| `screen.ts`, `useScreen.ts` : écoute de l'écran, hauteur de table par paliers | **Framework, option** : `screen` et `fitTableHeight` |
| Locators qui lisent l'écran dans une variable globale | **Framework, option** : `context.screen` |
| `key={useScreen()}` qui remonte la table | **Framework, défaut** : les pièces se replacent seules. Reste au jeu, jusqu'à l'étape 5, la remise à zéro de la vue du plateau. |
| Bandeau sur plusieurs lignes, centré, sans passer sous les boutons | **Framework, défaut** |
| Popups à 94 % de la largeur, police bornée | **Framework, défaut** |
| Aide : image au-dessus du texte, défilement | **Framework, défaut** |
| Résultat qui défile | **Framework, défaut** |
| Tutoriel plus large, texte plus grand | **Framework, défaut** |
| Positions de popups du tutoriel (`place()` avec des getters) | **Framework, option** : `popup.portrait` |
| Zoom de page possible depuis une pièce déplaçable (`TableViews.tsx`) | **Framework, défaut** |
| Zoom et déplacement du plateau (`useViewGestures`, `useTableViewState`, `viewGeometry`, `clip`) | **Framework, option**, mais à part (étape 5) |
| `TableLayout`, `landscapePlaces`, `portraitPlaces` : les coordonnées | **Jeu** : c'est sa mise en page |
| `useTableLayout.ts` | **Jeu**, réduit à lire `useScreen()` du framework |
| Survol gardé dans l'écran (`hoverSize.ts`) | **Jeu** : lié à son effet de survol. À revoir si un second jeu le demande. |
| `ShortPanel`, `Salon`, `ChoiceWindow` | **Jeu** : ce sont ses propres composants |
| Textes courts du bandeau en portrait | **Jeu**, avec `useScreen()` |
| Boutons plus grands au doigt, `touchAreaCss` | **Jeu** : en faire un défaut changerait les jeux actuels sur téléphone |
| Requêtes média de `touch.ts` | **Jeu** : `@media (orientation: portrait)` et `(pointer: coarse)` sont du CSS standard, rien à ajouter |

The Hunger a corrigé son bandeau, mais pas les menus, le journal ni le chat. Leurs défauts en portrait sont traités dans la partie 3.

## 2. L'API proposée

Un seul mot à retenir : `portrait`. Le jeu y donne ce qui change en portrait, et le framework prend la bonne version. Ce qui n'est pas redéfini reste celui du paysage.

```tsx
// Les locators (et au besoin les descriptions) propres au portrait
<GameProvider
  material={Material}
  locators={Locators}
  portrait={{ locators: PortraitLocators }}   // et material: PortraitMaterial si besoin
/>

// Les dimensions de la table
<GameTable xMin={-50} xMax={50} yMin={-28} yMax={28}
           portrait={{ xMin: -28, xMax: 28, yMin: -50, yMax: 50 }} />

// Une popup du tutoriel
popup: { text, position: { x: 32, y: -2 }, portrait: { position: { y: 28 } } }
```

```ts
// locators/PortraitLocators.ts : seulement ce qui change de place
export const PortraitLocators: Partial<typeof Locators> = {
  [LocationType.Hand]: new PortraitHandLocator(),
  [LocationType.Deck]: new PortraitDeckLocator()
}

class PortraitHandLocator extends PlayerHandLocator {
  coordinates = { x: 0, y: 42 }
}
```

Aucun `if` dans les locators, aucune écoute de l'écran, aucun `key`. `portrait` sur `GameProvider` suffit à dire que le jeu se joue dans les deux sens : `orientation="any"` devient inutile, mais reste accepté.

Règle à respecter : un locator ou une description se lit par `context.locators` et `context.material`. Un jeu qui importe directement l'instance obtient toujours la version paysage.

Sans `popup.portrait`, le tutoriel ignore le décalage horizontal en portrait : la popup prend toute la largeur.

### Quand on tourne le téléphone

Ni rechargement de la page, ni écran de chargement. Recharger ferait attendre le joueur à chaque rotation, même involontaire, et lui ferait perdre ce qu'il avait à l'écran : message en cours, aide ouverte, pièce sélectionnée, animation.

- Les pièces prennent leur nouvelle place d'un coup, sans glisser à travers l'écran.
- Les images propres au portrait (`portrait.material`) sont chargées au démarrage avec les autres : rien ne manque à la rotation.
- Un déplacement au doigt en cours est annulé : la pièce revient à sa place.
- À vérifier en image : une rotation pendant une animation.

### Pour les composants du jeu

```ts
useScreen()   // { orientation: 'landscape' } ou { orientation: 'portrait', ratio }
```

Il sert aux panneaux, au bandeau (texte court) et aux fenêtres du jeu.

### Pour un jeu dont la hauteur suit l'écran, comme The Hunger

Les iPhone n'ont pas tous les mêmes proportions. Une table de taille fixe convient à la plupart des jeux : elle laisse un peu de vide. The Hunger, lui, agrandit son plateau et sa piste selon la hauteur. Il lui faut deux choses de plus :

```ts
context.screen                                     // le même objet que useScreen(), dans un locator
fitTableHeight(screen, width, { min, max })        // la hauteur qui remplit l'écran sous le bandeau
```

Le `ratio` avance par petits paliers : une barre du navigateur qui bouge un peu ne déplace pas la table.

### The Hunger, avant et après

```tsx
// Avant : écoute de l'écran maison, variable globale, table remontée à la rotation
export const getTableLayout = (player) => {
  const height = getPortraitHeight()
  return height !== undefined ? portraitLayout(height, player) : landscapeLayout(player)
}
<TableViews key={useScreen()}><GameTable {...table} zoom={false}>

// Après : les mêmes locators, l'écran vient du contexte
export const getTableLayout = (screen: Screen, player) =>
  screen.orientation === 'portrait'
    ? portraitLayout(fitTableHeight(screen, 56, { min: 82, max: 124 }), player)
    : landscapeLayout(player)

class HuntDeckLocator extends Locator {
  getCoordinates(_, { screen, player }) { return getTableLayout(screen, player).huntDeck }
}
```

The Hunger calcule déjà toutes ses places dans un seul objet : il n'a pas besoin de locators séparés. Un nouveau jeu, lui, commencerait par `portrait.locators`.

### Pistes écartées

- **Seulement `context.screen`, avec un `if` dans chaque locator** : ma première version. Elle marche, mais elle oblige chaque jeu à mêler les deux mises en page.
- **Les dimensions de la table dans `GameProvider`** : beaucoup de jeux les calculent selon le nombre de joueurs ou l'état de la partie. Elles restent donc sur `GameTable`.
- **Des clés portrait dans le thème** : le CSS a déjà `@media (orientation: portrait)`, et de bons défauts suffisent.

## 3. Bandeau, menus, journal et chat

Ils appartiennent au framework : aucun jeu ne devrait avoir à les corriger. Constats lus dans le code, tailles calculées pour un iPhone de 390 px de large, à confirmer en image. Tous les changements ne valent que pour les jeux portrait.

### Bandeau

| Constat | Proposition |
|---|---|
| Une seule ligne, coupée par « … » : il reste environ 260 px, soit une vingtaine de caractères | Jusqu'à 3 lignes, centrées, taille de texte adaptée à la largeur |
| Le bouton d'annulation (et celui d'exclusion) glisse à gauche du menu, par-dessus le texte | Le texte est centré sur l'écran, et se décale à gauche tant qu'un bouton est sorti à côté du menu |
| Deux boutons surgissants côte à côte prendraient trop de largeur | Le second se place sous le bouton de menu |

La hauteur du bandeau reste de 7 em : la table n'a rien à changer. Une phrase trop longue pour 3 lignes se raccourcit dans le jeu, avec `useScreen()`.

### Menu

| Constat | Proposition |
|---|---|
| Le fond sombre a pour hauteur la **largeur** de l'écran : en portrait il ne couvre que le haut, et toucher plus bas ne ferme pas le menu | Il couvre tout l'écran |
| Un menu plus haut que l'écran est coupé, sans défilement | Il défile |
| `FullscreenDialog` demande de tourner l'écran | Il ne s'affiche pas pour un jeu qui se joue en portrait |

### Journal et chat

| Constat | Proposition |
|---|---|
| Panneau de 35 % de la largeur, soit 136 px, dont une soixantaine pour les deux onglets | Toute la largeur, sauf le bouton de menu |
| Champ de saisie en 11 à 13 px : sous 16 px, Safari iOS zoome la page dès qu'on touche le champ | 16 px au minimum |
| Le clavier iOS recouvre le bas du panneau, là où l'on écrit | Le panneau suit la hauteur visible tant que le champ est actif |
| Le champ prend le focus à l'ouverture, ce qui peut faire surgir le clavier sur les messages | En portrait, le clavier ne vient que si l'on touche le champ |
| Les bulles de chat des avatars font jusqu'à 45 em (environ 300 px) et s'ouvrent sur le côté : elles peuvent sortir de l'écran | Largeur bornée, bulle gardée dans l'écran |

Le point le moins sûr est le clavier : dans l'iframe de la plateforme, le jeu ne connaît pas forcément la hauteur visible. Il faudra l'essayer sur iPhone, et la page de la plateforme devra peut-être aider.

Le thème garde ses entrées actuelles (`header.bar`, `menu.panel`, `journal.panel`, `journal.chatBar`…). Aucune nouvelle n'est nécessaire.

## 4. Compatibilité

- La règle : sans `portrait`, et si `orientation` n'est pas donnée (ou vaut `"landscape"`), `screen` est toujours le même objet `{ orientation: 'landscape' }`, même sur un téléphone tenu en portrait. Aucun style portrait, aucun nouveau rendu, aucune écoute de l'écran.
- Les réglages du thème d'un jeu passent toujours après les défauts du framework.
- `context.screen` est un champ de plus dans un type que le framework construit. Une recherche dans les jeux présents sur ce poste n'en a trouvé aucun qui fabrique ce contexte à la main.
- Pas de changement dans `react-client` ni `rules-api` : les animations prendront l'écran et les bons locators dans le framework lui-même.
- Des tests fixeront cette règle : jeu sans `orientation`, écran en portrait, résultat identique à aujourd'hui.

## 5. Étapes

Chaque étape se livre seule.

| Étape | Contenu | The Hunger peut supprimer |
|---|---|---|
| **1. L'écran** | `portrait` sur `GameProvider` et `GameTable`, `useScreen`, `context.screen`, `fitTableHeight`. Les pièces se replacent quand on tourne le téléphone. | `screen.ts`, `useScreen.ts`, la variable globale, le `key` sur la table |
| **2. Bandeau, menus, journal, chat** | Tout le contenu de la partie 3 | Les surcharges portrait du bandeau dans `theme/index.ts` |
| **3. Les fenêtres** | Défauts portrait : popups, aide, résultat, tutoriel, plus `popup.portrait` | Les autres surcharges portrait de `theme/index.ts`, `place()` dans `Tutorial.tsx` |
| **4. Le zoom de la page** | Avec `zoom={false}`, deux doigts zooment aussi depuis une pièce déplaçable ; un doigt la déplace toujours | La règle `touch-action` de `TableViews.tsx` |
| **5. Le zoom du plateau** | Une zone de la table qui zoome et glisse seule. **Proposition séparée, après un prototype.** | À préciser : l'essentiel de `useViewGestures`, `useTableViewState`, `viewGeometry`, et une partie de `clip` |

### Pourquoi l'étape 5 à part

Le framework place chaque pièce séparément sur la table : il n'y a pas de boîte « plateau » à zoomer. Une zone zoomable doit donc transformer et découper chaque pièce, y compris pendant les animations et les déplacements. C'est faisable, mais l'API ne peut pas être promise simple avant un prototype.

Elle réglerait aussi la limite connue : quand le premier doigt est sur un pion, le framework peut annuler le déplacement à l'arrivée du second doigt. Un jeu ne le peut pas proprement.

En attendant, The Hunger garde son code de zoom, qui marche.

### Vérification

- Tests vitest : choix des locators et des dimensions selon l'écran, calcul de la hauteur, règle de compatibilité, animations.
- `yarn build`, puis captures Chrome headless : iPhone SE, iPhone récent, tablette, paysage, et rotation en cours de partie.
- **Sur votre iPhone** : Chrome headless ne reproduit pas Safari. À vérifier à la main : le zoom à deux doigts, le clavier du chat, l'effet des barres de Safari, la rotation. À vérifier aussi dans la page de la plateforme : le jeu y est dans une iframe, et le zoom natif dépend alors de la page qui l'entoure.

## 6. Décisions

1. API `portrait={{ locators, material }}` et choix de la partie 3 : validés.
2. Zoom du plateau : plus tard, après un prototype.
3. Étape 4 : seulement pour les jeux qui se jouent en portrait.

## 7. Performances

Un seul composant, `ScreenProvider`, écoute l'écran, et seulement pour un jeu qui se joue en portrait. Mesuré sur The Hunger (111 coups joués par des robots, même hasard) : autant de rendus qu'avant, en paysage comme en portrait. Un redimensionnement en paysage n'en provoque aucun. En portrait, la hauteur avance par paliers : à chaque palier franchi, les pièces se redessinent une fois.
