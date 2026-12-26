# Portrait et mobile

Un jeu peut se jouer sur un écran vertical avec un seul mot : `portrait`. Il y donne ce qui change, et le framework prend la bonne version. Ce qui n'est pas redéfini reste celui du paysage.

## Déclarer le portrait

```tsx
// Les locators, et au besoin les descriptions, propres au portrait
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

- `portrait` sur `GameProvider` suffit à dire que le jeu se joue dans les deux sens. `orientation="any"` reste accepté.
- `orientation="portrait"` : la table est toujours en portrait. L'interface (bandeau, menus, dialogues) suit la fenêtre : sur ordinateur, elle reste celle du paysage.
- `materialI18n` traduit aussi les descriptions du portrait, sauf les images qu'elles redéfinissent. Celles-ci se traduisent avec `portrait.materialI18n`.
- Un locator ou une description se lit par `context.locators` et `context.material`. Un jeu qui importe directement l'instance obtient toujours la version paysage.
- Sans `popup.portrait`, le tutoriel ignore le décalage horizontal en portrait : la popup prend toute la largeur.

## Lire l'écran

```ts
useScreen()      // dans un composant : { orientation: 'landscape' } ou { orientation: 'portrait', ratio }
context.screen   // le même objet, dans un locator

// La hauteur de table qui remplit l'écran sous le bandeau
fitTableHeight(screen, width, { min, max })
```

Une table de taille fixe convient à la plupart des jeux : elle laisse un peu de vide sur les téléphones les plus hauts. `fitTableHeight` sert à ceux dont la mise en page suit la hauteur de l'écran. Le `ratio` avance par petits paliers : une barre du navigateur qui bouge un peu ne déplace pas la table.

## Quand on tourne le téléphone

Ni rechargement de la page, ni écran de chargement : le joueur garde son message en cours, son aide ouverte et sa pièce sélectionnée.

- Les pièces prennent leur nouvelle place d'un coup, sans glisser à travers l'écran.
- Les images propres au portrait (`portrait.material`) sont chargées au démarrage avec les autres.
- Un déplacement au doigt en cours est annulé : la pièce revient à sa place.

## Zoom et doigts

- **`zoom={false}`** laisse le zoom natif de la page. Deux doigts zooment aussi depuis une pièce déplaçable ; un doigt la déplace toujours.
- **`maxZoom`** sur `GameTable` : combien de fois plus grand que la table entière le zoom peut aller. La table est dessinée à la taille où on la voit d'abord. Dessinée plus grande, elle occupe la mémoire de sa plus grande taille en permanence, et Safari ferme la page quand il n'en a plus.
- **`isHeldToDrag`** sur une `MaterialDescription` : il faut garder le doigt immobile un instant avant de déplacer la pièce. Utile dans une zone qui défile : un doigt qui glisse sur la pièce fait défiler la zone.

## Ce que le framework adapte seul

| Élément | En portrait |
|---|---|
| Bandeau | Jusqu'à 3 lignes, centrées sur l'écran. Le texte se décale à gauche tant qu'un bouton est sorti à côté du menu. Sa hauteur reste de 7 em. |
| Menu | Le fond couvre tout l'écran, et un menu trop haut défile. L'invitation à tourner l'écran ne s'affiche pas. |
| Journal et chat | Toute la largeur, sauf le bouton de menu. Champ de saisie de 16 px au minimum, sans quoi Safari iOS zoome la page. Le panneau suit la hauteur visible quand le clavier est ouvert, et le clavier ne vient que si l'on touche le champ. |
| Aide, résultat, tutoriel | Bornés à la largeur de l'écran, avec défilement. Dans l'aide, l'image passe au-dessus du texte. |

Une phrase du bandeau trop longue pour 3 lignes se raccourcit dans le jeu, avec `useScreen()`. Les réglages du thème passent toujours après ces défauts. Pour le reste, `@media (orientation: portrait)` suffit.

## Compatibilité et performances

- Sans `portrait`, et si `orientation` n'est pas donnée (ou vaut `"landscape"`), l'écran est toujours `{ orientation: 'landscape' }`, même sur un téléphone tenu en portrait. Aucun style portrait, aucune écoute de l'écran. Des tests fixent cette règle.
- Un seul composant, `ScreenProvider`, écoute l'écran. En paysage, un redimensionnement ne provoque aucun rendu. En portrait, les pièces se redessinent une fois à chaque palier de hauteur franchi.

## À vérifier sur un vrai téléphone

Chrome headless ne reproduit pas Safari : le zoom à deux doigts, le clavier du chat et l'effet des barres du navigateur se vérifient à la main, y compris dans la page de la plateforme, où le jeu est dans une iframe.
