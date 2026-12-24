# PdfStudio

Éditeur de PDF qui fonctionne **entièrement dans le navigateur**, dans l'esprit
d'iLovePDF mais plus ergonomique. Aucun fichier n'est envoyé sur un serveur.

En production : https://pdfstudio-six.vercel.app

## Mise en ligne

**Automatique.** Chaque `git push` sur `master` déclenche un redéploiement Vercel.
Autrement dit : commiter sans pousser ne change rien en ligne. Toujours pousser.

## Comment c'est fait

React, TypeScript, Vite, Tailwind CSS v4.

| Bibliothèque | Rôle |
|---|---|
| `pdf-lib` | manipulation des PDF |
| `pdfjs-dist` | rendu et extraction de texte |
| `@dnd-kit` | réorganisation par glisser-déposer |
| `jszip` | archives, et génération maison des `.xlsx` |
| `docx` | génération des `.docx` |
| `tesseract.js` | reconnaissance de texte, en WebAssembly |

## Outils livrés

Organiser, Fusionner, Diviser, Images vers PDF, Filigrane, Numéros de page,
Compresser (léger et fort, avec estimation du gain), PDF vers HTML, PDF vers Word,
PDF vers Excel, Image vers texte.

## Interface actuelle

- L'interface reprend un atelier PDF : en-tête bleu nuit, navigation commune
  vers les vrais outils, fond gris bleuté, import central et actions dorées.
  Chaque outil conserve son propre fichier et son propre bouton de résultat :
  il n'existe pas de document partagé entre les routes.
- L'accueil met en avant Organiser, Fusionner et Compresser, puis regroupe les
  autres outils par usage. La mention du filigrane indique du texte : l'outil
  ne pose pas de filigrane image.
- La fusion suit trois étapes visibles : ajouter, ajuster, télécharger. Les
  commandes de page restent accessibles sur mobile et au clavier. Une édition
  des pages invalide le PDF déjà généré pour éviter un téléchargement périmé.
- `vercel.json` renvoie les routes de l'application vers `index.html` : les
  liens directs et l'actualisation de `/fusion` fonctionnent en production.
- **Les actions restent toujours visibles** : `ToolWorkspace` les place à droite sur
  grand écran et en bas de l'écran sur mobile. Tout outil qui affiche des pages ou des
  réglages passe par lui. Compresser et Image vers texte gardent leur propre mise en page.
- « Annuler » revient sur la dernière modification des pages (l'historique est dans
  `usePageEntries`, les cases cochées n'en font pas partie). Le bouton qui ferme le
  document s'appelle « Changer de fichier » ou « Tout effacer », jamais « Annuler ».
- Un clic sur une vignette l'agrandit. La grille demande l'image à l'outil par
  `getPreview`, car elle ne connaît pas le fichier d'origine.
- Diviser et PDF vers images acceptent une saisie du type « 1-3, 5, 8 »
  (`parsePageRanges`). Les numéros sont ceux affichés sous les vignettes.
- L'ouverture d'un PDF affiche sa progression : `PdfDropzone` fournit `onProgress` à
  `onFiles`, et ignore un second dépôt tant que le premier n'est pas fini.

## Pièges connus

- **pdf.js range à part les images présentes sur plusieurs pages** (identifiant en
  `g_`, dans `page.commonObjs`). Les chercher dans `page.objs` attend sans fin :
  passer par `getImageObject` dans `pdfToWordLogic.ts`.
- **pdf-lib dessine sans tenir compte de la rotation ni du recadrage de la page.**
  Tout nouvel ajout de texte passe par `visibleFrame` dans `textStamp.ts`.
- **pdf-lib ignore l'orientation EXIF des photos.** « Images vers PDF » la lit et
  pivote la page, sans recompresser l'image.
- **Les erreurs des bibliothèques sont techniques et en anglais.** Ne jamais afficher
  `err.message` : utiliser `toUserMessage`, et `UserError` pour un message déjà rédigé.
- **Toute modification (pages, réglages, fichier) doit périmer le résultat.** Passer par
  `useResult` : `clearResult` retire le fichier déjà prêt et fait ignorer celui qui est
  encore en cours de génération. Un simple `setState(null)` laissait revenir l'ancien
  fichier quand on modifiait pendant le traitement.
- **Un panneau collé en bas ne fonctionne pas dans une grille CSS** : il reste enfermé
  dans sa ligne. D'où la colonne flex de `ToolWorkspace` sur mobile.

## Décisions à ne pas rouvrir sans redemander

- **Le presse-papiers de l'OCR reste du texte simple.** Une version écrivait aussi un
  tableau HTML riche. Retiré le 11/07/2026 : l'usage réel, ce sont des documents
  scolaires OpenOffice, qui veulent du texte éditable, pas un objet tableau inséré.
  Ne pas réintroduire `text/html` pour cet outil sans confirmation.
- **Le paquet npm `xlsx` (SheetJS) n'est pas utilisé**, à cause de failles non
  corrigées sur le registre npm. L'écriture des `.xlsx` est faite à la main avec
  `jszip`, dans `src/lib/xlsx/buildXlsx.ts`. Ne pas ajouter cette dépendance.

## Limite connue et assumée

Le gras et l'italique ne sont pas détectables de façon fiable par l'API publique de
pdf.js : `fontFamily` renvoie toujours un générique du type « sans-serif ». C'est une
limite technique, pas une lacune de l'outil.

## Hors périmètre pour l'instant

Les conversions dans l'autre sens (Word, Excel ou HTML vers PDF), et la protection ou
le déverrouillage par mot de passe, qui demanderait qpdf-wasm : `pdf-lib` ne gère pas
le chiffrement.

## Façon de travailler attendue

- **Tenir ce fichier à jour.** À chaque livraison, avant de considérer le travail
  fini : ce qui a changé dans le projet, une décision prise, un piège découvert.
  Consigne de Hugues, 31/08/2026. Un CLAUDE.md qui ment coûte plus cher que pas de
  CLAUDE.md du tout.
- Le code et les commentaires sont **en français**. Les commentaires disent
  *pourquoi*, pas *quoi*.
- Dans le texte écrit pour l'utilisateur : **des tirets classiques, jamais de tiret
  cadratin**.
- Préférer tester et admettre une incertitude plutôt que de deviner.
