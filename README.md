# OTO — homepage

Homepage e-commerce animée pour OTO, marque audio londonienne. Mobile-first, HTML/CSS/JS faits main, sans framework, sans build, sans vidéo.

## Lancer

Ouvrir `index.html` dans un navigateur, ou servir le dossier :

```bash
python3 -m http.server 8000   # puis http://localhost:8000
```

Les polices (Anton, Inter Tight) viennent de Google Fonts. Tout le reste est local.

## Structure

```
index.html            balisage + sprite SVG (rendus produits, icônes)
assets/css/styles.css styles, mobile-first (points de rupture 768 / 900 / 1000 / 1200 px)
assets/js/main.js     toutes les interactions (~850 lignes, sans dépendance)
assets/cutouts/       détourages PNG transparents des 4 produits × 4 coloris
assets/photos/        emplacements photo (voir PROMPTS.md)
PROMPTS.md            fiche photos : noms, ratios, prompts, cohérence produit
```

## Sections

| Section | Ce qui bouge | Repli tactile / mouvement réduit |
|---|---|---|
| Barre d'annonce + nav | Messages qui défilent, fermeture mémorisée, compteurs qui « pop », recherche, panier/wishlist en tiroir | — |
| Hero, slide 1 | Fond qui change de coloris par balayage circulaire, casque qui tourne et se recolore, anneaux sonores, suivi 3D du curseur (rotation, inclinaison, dérive, reflet et ombre mobiles) | Balancement automatique sur tactile ; image fixe en mouvement réduit |
| Hero, slide 2 | Photo N&B, loupe lumineuse qui révèle la couleur sous le curseur ou le doigt | La loupe se promène seule ; fixe en mouvement réduit |
| Hero (commun) | Avance auto 9 s, barres de progression, flèches, pause, swipe, clavier ←/→ | Lecture auto coupée en mouvement réduit |
| Trending now | Cartes qui entrent une à une, tilt 3D, blob coloré, pastilles qui recolorent le produit, cœur qui rebondit, « + » qui envoie un point vers le panier | La carte centrée devient « active » (blob + flottement) |
| How it's made | Mots qui s'écartent au scroll, 3 cartes collantes qui s'empilent et rétrécissent | Mots en position finale, pas de rétrécissement |
| Sound is everything | Cartes UGC verticales, zoom lent, lecture simulée (barre de progression, sous-titres karaoké, égaliseur) | — |
| Try them for 30 nights | Photo inclinée qui se redresse au scroll, pastilles flottantes, CTA en forme de ticket | Photo fixe |
| Why buy from us | Icônes qui passent au rouge et s'inclinent au survol | Animation au défilement sur tactile |
| Footer | Validation e-mail (vide, format, succès, `aria-live`), wordmark géant qui monte | — |

## Personnaliser

- **Coloris et produits** : objets `COLOURS` et `PRODUCTS` dans `assets/js/main.js`. Les rendus SVG lisent `--p` (coque), `--p2` (coussins, accents) et `--m` (métal), donc tout nouveau coloris marche partout.
- **Coloris du hero** : tableau `CW` dans `main.js` (fond + couleur du produit).
- **Durées** : `SLIDE_MS` (9 s), `CW_MS` (3 s par coloris), `CLIP_MS` (durée d'un clip UGC).

## Limites connues

- Démo front uniquement : panier et wishlist en mémoire, pas de checkout, liens internes factices.
- Produits en rendus vectoriels stylisés, pas en photo : à remplacer par un vrai shooting avant un lancement.
- Les contenus UGC (pseudos, likes, légendes) sont des placeholders. Voir l'avertissement juridique dans `PROMPTS.md`.
