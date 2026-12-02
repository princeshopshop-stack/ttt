# Fiche photos — homepage OTO

La page fonctionne sans photo : chaque emplacement affiche un visuel de remplacement (fond couleur + rendu produit) avec une étiquette indiquant le nom de fichier attendu.

**Pour remplacer un emplacement :** déposer le fichier, avec le nom exact, dans `assets/photos/`. La page le détecte au chargement, l'affiche en fondu et l'étiquette disparaît. Aucun code à toucher.

## Fichiers attendus

| Fichier | Où | Ratio | Taille mini | Contrainte de cadrage |
|---|---|---|---|---|
| `hero-lie-back.jpg` | Hero, slide 2 (N&B + loupe couleur) | 16:9 | 2400×1350 | Sujet dans la moitié droite, tiers gauche vide (titre en bas à gauche) |
| `made-1.jpg` | « How it's made », carte 01 | 4:3 | 1600×1200 | Centré, lisible en petit sur mobile |
| `made-2.jpg` | « How it's made », carte 02 | 4:3 | 1600×1200 | Idem |
| `made-3.jpg` | « How it's made », carte 03 | 4:3 | 1600×1200 | Idem |
| `ugc-1.jpg` … `ugc-5.jpg` | Reel « Sound is everything » | 9:16 | 1080×1920 | Garder le tiers bas calme (pseudo, légende, tag produit) |
| `trial.jpg` | « Try them for 30 nights » | 4:5 | 1600×2000 | Visage dans le tiers haut (les pastilles couvrent les bords) |

Export : JPG qualité 75–80 %, < 350 Ko par image (< 250 Ko pour les UGC).

## Cohérence produit (important)

Les produits du site sont des rendus vectoriels (`assets/cutouts/*.png`). Un générateur d'images inventera **un casque différent à chaque photo** si on ne le contraint pas. Pour limiter l'écart :

1. joindre le détourage correspondant comme **image de référence** (ex. `assets/cutouts/oto-one-cream.png`) ;
2. garder la description produit ci-dessous mot pour mot dans chaque prompt.

> **OTO One :** chunky over-ear headphones with a thick rounded headband, tall oval ear cups with a thin ring detail, slim silver sliders, matte finish
> **OTO Sport :** open earbuds with a flexible ear hook, an oval speaker pod in front of the ear and a small battery pod behind it
> **OTO Buds :** small round wireless earbuds and a pebble-shaped charging case
> **OTO Roam :** pill-shaped portable speaker with fabric mesh, a rope carry strap and three buttons on top

Même avec une référence, le résultat ne sera pas identique au produit réel. Pour un lancement, il faut un vrai shooting produit.

## Prompts (en anglais, plus fiables pour les modèles)

Suffixe à ajouter à chaque prompt éditorial :
`editorial fashion magazine quality, natural skin texture, no text, no logos, no watermark`

**hero-lie-back.jpg — 16:9**
```
Overhead editorial photograph of a young woman lying back on a sunny yellow seamless backdrop, eyes closed, serene smile, hair fanned out around her head, wearing tomato-red OTO One headphones (chunky over-ear headphones with a thick rounded headband, tall oval ear cups with a thin ring detail, slim silver sliders, matte finish). Hard midday sunlight with crisp graphic shadows, vivid saturated yellow, cream knit top. Subject in the right half of the frame, left third empty yellow backdrop.
```
Cette image s'affiche en noir et blanc, sauf sous la loupe. Un fort contraste de couleurs (jaune et rouge tomate) rend la révélation spectaculaire. Une image déjà terne en couleur la rend plate.

**made-1.jpg — 4:3**
```
Documentary photo inside a small East London design studio: hands sketching over-ear headphone concepts with a black marker on large paper sheets, foam and clay headphone prototypes on the desk, tomato-red accents, warm window light, shallow depth of field, no faces.
```

**made-2.jpg — 4:3**
```
An audio engineer with eyes closed, listening intently through cream OTO One headphones inside an anechoic chamber lined with grey foam wedges, single dramatic key light, dark espresso-brown tones, 50mm editorial portrait.
```

**made-3.jpg — 4:3**
```
Overhead knolling flat-lay of over-ear headphone parts neatly arranged on an espresso-brown surface: two ear cushions, a headband, two drivers, a small battery, tiny screws and a screwdriver, tomato-red accents, soft even studio light, crisp shadows.
```

**ugc-1.jpg … ugc-5.jpg — 9:16** (suffixe : `authentic smartphone photo, unpolished, slight grain, no text`)
```
ugc-1  Vertical front-camera selfie of a young woman on a London Underground train wearing cream OTO One headphones, eyes half closed, relaxed smile, fluorescent light, motion blur behind.
ugc-2  Vertical handheld photo of a young man jogging along the Thames at sunrise wearing butter-yellow OTO Sport open earbuds with ear hooks, mid-stride, golden backlight, slightly tilted framing.
ugc-3  Vertical selfie of a traveller in a plane window seat wearing small blush-pink OTO Buds earbuds, cosy hoodie, blue-hour light through the window.
ugc-4  Vertical photo of friends picnicking in a London park at golden hour, a tomato-red OTO Roam pill-shaped speaker with a rope strap on the blanket in the foreground, people laughing out of focus.
ugc-5  Vertical mirror selfie of a student at a desk in a messy bedroom wearing espresso-brown OTO One headphones, a drum kit blurred through the open door behind, playful expression, warm lamp light.
```
Les légendes du reel (`index.html`) correspondent à ces scènes. Si une scène change, il faut changer aussi la légende.

**trial.jpg — 4:5**
```
Editorial fashion portrait of a model wearing tomato-red OTO One headphones against a plum-purple seamless backdrop, direct on-camera flash, confident gaze to camera, cream oversized shirt, bold colour blocking, 85mm.
```

## Point de vigilance juridique (à faire valider)

Présenter des images générées par IA, avec de faux pseudos et de faux compteurs de likes, **comme du contenu client réel** est très probablement considéré comme trompeur au Royaume-Uni (code CAP de l'ASA, règles de la CMA sur les faux avis et témoignages). Je ne suis pas juriste : à faire confirmer.

Pour la production, deux options : de vrais contenus clients avec autorisation écrite, ou un reel clairement présenté comme une campagne de marque. Les pseudos et compteurs actuels sont des placeholders.
