# SORATRO

## Version 0.13.0 · Atelier plus accessible

- Mobile : Piano Roll, Solfa, voix active et clavier à portée de main. Le bouton Outils ouvre les groupes de commandes sans réduire en permanence la zone musicale. Touchez une note puis Modifier la sélection pour corriger le degré, la hauteur ou la durée.
- Le menu Projet et paramètres permet de revenir à l’interface classique sans effacer les préférences existantes.
- PC : Ctrl+K (Cmd+K sur Mac) ou Commandes ouvre une recherche d’actions. Accédez à l’édition Solfa, aux paroles, à la mise en page et à l’export sans faire défiler le ruban.
- La bibliothèque filtre les titres, même sans accents. Pas de modification du format de projet ni de migration IndexedDB.

## Version 0.12.0 · Nouvelle partition à partir de média

Dans **Nouvelle partition → Nouvelle partition à partir de média**, choisissez une source :

- **Fichier audio local** : analyse hors ligne d’une mélodie monodique (voix ou instrument isolé), jusqu’à 15 minutes et 80 Mo. Le fichier n’est pas envoyé en ligne. Ce mode ne sépare pas les instruments d’un mix.
- **Lien YouTube public** : transcription expérimentale via Gemini. Une clé API personnelle est requise et n’est pas conservée. Le lien est transmis à Google pour analyse. Selon le modèle et le quota, ce mode peut échouer ; l’import local reste disponible.

Relisez les premières notes et vérifiez la dernière position détectée, puis corrigez le tempo, la mesure ou le **Do de référence**. La tonalité modifie les syllabes Solfa sans transposer les hauteurs du piano roll. La validation crée un nouveau projet et ne touche pas aux partitions existantes. Les notes restent éditables dans le piano roll ou la partition.

## Version 0.11.0

L’audio de référence se charge depuis **Composition → Audio de référence → Importer / régler l’audio**. Sa forme d’onde partage le curseur musical. Configurez le BPM ou plusieurs ancrages (instant source = mesure/temps), puis enregistrez au clavier pendant son écoute. Audio maître suit le tempo du fichier ; SORATRO maître adapte sa durée avec un traitement WSOLA local qui conserve la hauteur. Le précompte peut être désactivé.

Play, Stop, REC et Aller à… partagent désormais la ligne du logo. Les actions de projet se trouvent dans le menu **Projet et paramètres** sur les petits écrans. **Ctrl+Q** quantifie la sélection, ou la voix active en son absence. Replace conserve les silences entre les intervalles réellement joués ; un Punch explicitement activé remplace sa région. Les prises et Ctrl+Z restent disponibles.

**Analyser les notes** propose une transcription monodique locale d’un passage de 3 minutes maximum. Corrigez les hauteurs, octaves, débuts/fins, fusionnez ou scindez les notes dans l’aperçu, choisissez la voix et la transposition instrumentale, puis validez l’insertion. Les résultats ne sont pas insérés sans validation. Un mixage accompagné nécessite d’abord une piste isolée ; la séparation et la reconnaissance polyphonique restent à développer. Les tests synthétiques ne constituent pas une qualification de saxophone ou de voix réels.

Les originaux restent dans la base audio séparée, les paramètres dans le projet. **Audio portable** inclut aussi la piste de référence ; `.soratro` conserve sa référence sans embarquer le son. Limites : fichier de 80 Mo, 15 minutes et 32 millions d’échantillons décodés/rendus ; la première limite atteinte s’applique. Aucune nouvelle dépendance, aucun envoi d’audio. Voir [l’audit](docs/AUDIT-AUDIO-V0.11.md) et [le rapport](docs/RAPPORT-AUDIO-V0.11.md).

### Version 0.9.1

L’atelier utilise un ruban compact à onglets **Composition, Partition et Répétition**, avec des groupes de commandes nommés. Les anciens bandeaux Transport, Outils, Modes et Sous-modes partagent une seule rangée. La flèche **Rabattre le ruban** et le double-clic sur un onglet masquent les groupes détaillés ; Lecture, Stop, REC et Aller à… restent accessibles. Le choix est mémorisé dans la préférence d’affichage existante. Sur téléphone, balayez horizontalement les groupes ou utilisez les flèches du ruban. Voir [le rapport de vérification](docs/RAPPORT-V0.9.1.md).

### Version 0.9.0

**Mise en page → Mesures et alignement** propose une densité horizontale de 70 à 150 %, enregistrée dans chaque partition. Elle ajuste les espaces sans réduire la taille Solfa. Le nombre de mesures par ligne accepte 0 (Auto) ou 1 à 32. Les feuilles gardent les dimensions du papier et une pagination normale ; les dernières lignes conservent leurs colonnes, y compris dans les modes indépendant et adaptatif. Les points sont des cercles vectoriels et les virgules de tiers descendent près de la ligne de notation.

Un nombre de colonnes incompatible produit un avertissement chiffré et un aperçu provisoire éditable, sans modifier les réglages sauvegardés. L’export attend leur correction. Si une seule mesure dépasse la largeur utile, un message explique les réglages à adapter. Aucun changement de schéma IndexedDB ni suppression de données. Voir [l’audit](docs/AUDIT-V0.9.md) et [le rapport de vérification](docs/RAPPORT-V0.9.md).

### Version 0.8.0

Les symboles Solfa sont centrés dans leurs cellules musicales, avec leurs altérations et marques d'octave. Un curseur de travail commun à Partition, Piano Roll et au transport permet de naviguer, démarrer la lecture et insérer des notes à une mesure, un temps ou une subdivision. Il reste indépendant de la sélection et de la tête audio, se déplace au doigt et survit au rechargement. Le bouton de position ouvre **Aller à…** et les commandes de lecture explicites. Voir [le guide du curseur](docs/WEB-CURSOR-V0.8.md), [l'audit initial](docs/AUDIT-V0.8.md) et [le rapport de qualification](docs/RAPPORT-V0.8.md).


La gravure utilise une conversion temporelle proportionnelle dans chaque mesure, commune aux voix SATB : temps, demis, quarts et tiers conservent leurs rapports exacts. Les ponctuations sont centrées sur leurs frontières musicales et proposent Normal, Renforcé par défaut et Personnalisé. Masquer les noms libère leur réserve sans décaler les colonnes. Mise en page regroupe désormais les commandes dans Mesures et alignement, Typographie et Voix et paroles. Voir [le guide Web](docs/WEB-LAYOUT-V0.7.md), [l’audit initial](docs/AUDIT-V0.7.md) et [le rapport de livraison](docs/RAPPORT-V0.7.md).

La grille des lignes incomplètes, la taille Solfa exacte, les avertissements de densité, le zoom indépendant, les favoris, le panneau de réglages mobile, le tactile et le partage Web de la V0.6 sont conservés. Son [rapport de livraison](docs/RAPPORT-V0.6.md) reste disponible.

Les crédits multilingues et multiples, la numérotation, la justification et les symboles par clic complètent la gravure traditionnelle. Le Tap Tempo et la source Vocal utilisent le transport, le Recorder et les prises existants. L’analyse de hauteur et les audios originaux facultatifs restent locaux. Voir [le guide](docs/VOCAL-TAP-PRESENTATION.md), [le rapport](docs/RAPPORT-V0.5.md), [l’audit](docs/AUDIT-V0.5.md) et [les notes de version](docs/RELEASE-V0.5.md).


Atelier de composition chorale en notation Solfa : jouer au piano, enregistrer le timing, corriger, quantifier, lire les quatre voix et sauvegarder sur l’appareil.

La V0.1 reprend la structure SATB et les regroupements en 6/8 de la partition IRAKA fournie comme référence. L’étude de démonstration est un exemple, pas une transcription intégrale d’IRAKA.

## Site Web

Adresse GitHub Pages : https://zonampoina.github.io/soratro/

Le workflow `.github/workflows/pages.yml` compile, vérifie les tests et publie automatiquement les changements de `main`. Il peut également être lancé depuis l’onglet Actions. Dans Settings → Pages, la source de publication doit être **GitHub Actions**.

Pour compiler cette version localement : `npm run build:pages`, puis `npm run preview -- --base=/soratro/` pour l’aperçu correspondant. Les ressources, l’installation PWA et le cache hors ligne restent dans le dossier `/soratro/`. La commande `npm run build` conserve une compilation pour une adresse à la racine.

## Lancement

Node.js 22.18+ (24 recommandé), npm et Chrome / Edge récents.

```sh
npm ci
npm run dev
```

Ouvrir l’adresse affichée par Vite. Pour tester l’installation et le cache hors ligne :

```sh
npm run build
npm run preview
```

Le service worker est activé dans la version compilée. La PWA demande HTTPS, ou `localhost` sur le PC ; une simple adresse HTTP du réseau local n’offre pas les mêmes garanties. Sur Android, ouvrir l’URL HTTPS déployée une première fois, attendre « Disponible hors ligne », puis installer l’application depuis Chrome.

## Premier essai

1. Créer IRAKA : SATB, Do = Db, 6/8, ♩. = 72. Choisir l’unité de tempo affichée.
2. Choisir Soprano, appuyer sur REC et attendre le décompte.
3. Jouer avec la souris, les doigts, un clavier MIDI, ou les touches du PC.
4. Arrêter, quantifier, puis déplacer une note ou modifier sa durée.
5. Lire, sélectionner Alto et enregistrer une seconde voix.

Clavier PC : A W S E D F T G Y H U J K O L P ;. Z / X changent l’octave. Espace lit ou met en pause ; pendant REC, Espace arrête. B ouvre le Tap Tempo ; R lance ou arrête REC. Ctrl+Z annule, Ctrl+Shift+Z ou Ctrl+Y rétablit, Suppr supprime la note sélectionnée.

## Convention musicale

La timeline est exprimée en noires, indépendamment du tempo. En 6/8, une mesure contient 3 unités et six croches de 0,5 unité. Le BPM interne correspond à la noire ; l’interface peut exprimer le tempo à la noire pointée ou à la croche sans changer la musique. Les croches 1 et 4 portent les accents fort et moyen. Une noire pointée dure 1,5 unité.

Le Do mobile dépend de la tonalité choisie : C D E F G en Do=C et Db Eb F Gb Ab en Do=Db deviennent d r m f s. Les hauteurs MIDI restent inchangées. Les octaves et altérations sont des données structurées avant leur affichage.

Les secondes brutes NOTE ON/OFF, les positions originales et les positions quantifiées sont conservées séparément. Les modifications de notes utilisent les positions éditées sans effacer le timing brut. La restauration du jeu original concerne le timing.

## Stockage et confidentialité

Les projets et préférences sont enregistrés dans IndexedDB, sur cet appareil et pour ce navigateur. Aucun compte, serveur musical ou service cloud n’est nécessaire. La sauvegarde se déclenche à chaque modification terminée et chaque note relâchée. Une note tenue se termine lorsque l’enregistrement s’arrête ou quand l’application passe à l’arrière-plan.

Exporter régulièrement un fichier `.soratro` protège contre l’effacement des données du navigateur. Importer ce fichier sur un autre appareil restaure la composition complète. Historique prévisualise et restaure des snapshots espacés, avec duplication préalable activée par défaut. Aucun cloud n’est nécessaire. Voir [le format](docs/FORMAT-SORATRO.md).

## Architecture

- `src/music/` : projet, pistes, notes, métrique en temps.
- `src/audio/` : synthèse légère, mixer, métronome et scheduling Web Audio anticipé.
- `src/recording/` : événements NOTE ON/OFF et sessions d’enregistrement.
- `src/quantization/` : quantification non destructive et restauration.
- `src/solfa/` et `src/score/` : Do mobile et placement vectoriel commun aux quatre voix.
- `src/storage/` : IndexedDB, autosave, historique Undo/Redo.
- `src/midi/` : entrées Web MIDI et gestion de la déconnexion.
- `src/ui/` : interface React, piano tactile, Piano Roll et partition SVG.
- `scripts/generate-sw.mjs` : cache de tous les fichiers locaux de la version compilée.

Le projet Capacitor 8 est dans `android/`, avec sélecteur de fichiers, partage, impression et MIDI natif. Le workflow Android est désormais manuel ; la publication Web ne produit ni ne publie d’APK. Voir [Android](docs/ANDROID.md) pour les travaux natifs antérieurs. La PWA reste installable et hors ligne. Une mise à jour attend la sauvegarde avant activation. Pour le premier passage V0.1 → V0.2, fermez tous les onglets SORATRO et la PWA, puis rouvrez le site : la V0.1 ne possède pas encore le bouton de mise à jour. Ne supprimez pas les données du navigateur.

## Vérification

```sh
npm run build:pages
npm test
npx playwright install chromium
npm run test:browser
```

Les tests automatisés couvrent le cœur musical, le stockage et le cache hors ligne à la racine ainsi que sous `/soratro/`. Le [rapport V0.3](docs/RAPPORT-V0.3.md) détaille les nouveautés, tests et limites. Le [rapport V0.2](docs/RAPPORT-V0.2.md) est conservé pour le suivi des évolutions. Le [rapport V0.1 conservé](SORATRO_V0.1_Rapport.md) détaille les résultats initiaux et les essais qui nécessitent encore un téléphone ou un vrai clavier MIDI. Le banc de test navigateur est accessible en développement à `/tests/browser.html`.

## Fonctions V0.2

- **Enregistrement** : Overdub/Replace, Punch, pré-roll, prises de boucle, audition et choix. **Audio → Calibration** : clics/frappes, compensation et réglage manuel.
- **Mesures / Structure** : passages multivoix, timeline, repères, signatures/tempo ponctuels, levée, reprises avec fins 1/2. Formation flexible et renommage des voix.
- **Piano Roll** : sélection multiple/rectangle, copie/duplication, zoom, snap, ghost notes, menu contextuel. Quantification 1/2–1/32, triolets, Auto et Strength.
- **Paroles** : espaces/tirets, syllabes corrigibles, liens aux notes, assignation Espace en lecture/clic, mélismes, couplets, refrain et texte commun.
- **Partition / PDF / Export** : mêmes données musicales, mise en page par systèmes/pages, alignement des voix et paroles, PDF vectoriel A4/A5/Letter avec police locale, SVG/PNG et impression.
- **Répétition** : voix seule/dominante 100 % / 30 %/ensemble, 50–120 % sans changer la hauteur, boucle par mesures finie/infinie.
- **Audio/MIDI** : quatre sons locaux légers, pan/master, sustain CC64, reconnexion et PANIC.

Raccourcis ajoutés : R (REC), M (métronome), L dans le Piano Roll (boucle), Ctrl+C/X/V/D (copier/couper/coller/dupliquer), Ctrl+A dans le Piano Roll, flèches (déplacement). Les champs et dialogues suspendent les raccourcis musicaux. F10 active Immersion et Échap restaure la disposition précédente. Les fonctions et limites de qualification sont détaillées dans le rapport.


## Espace de travail V0.3

Les vues Piano Roll et Solfa restent montées lorsque le mode change. Zoom, défilement, voix active et sélection sont mémorisés par projet ; les panneaux, dimensions, préréglages et préférences Solfa sont enregistrés séparément sur l’appareil.

- **Disposition** : pistes ouvertes/réduites/masquées, ruban et clavier rabattables, inspecteur facultatif, séparateurs souris/tactile/clavier et cinq dispositions. F10 / Échap : Immersion avec restauration de la disposition. Le plein écran Partition possède sa propre commande et un repli interne.
- **Navigation** : sélection commune par identifiant, synchronisation facultative, zoom sur la sélection, cadrages automatiques du Piano Roll et de la partition, navigateur pages/systèmes/mesures/repères. La navigation manuelle suspend le suivi de lecture pendant quatre secondes ; « Revenir à la lecture » le reprend immédiatement.
- **Édition** : Ctrl/Cmd ajoute ou retire, Shift étend, glisser le fond trace un rectangle. Le bouton Multi remplace Ctrl au tactile. Flèches, copie/duplication/suppression, quantification et alignements s’appliquent au groupe en une opération Undo. Les cadenas bloquent l’édition et REC sans empêcher lecture, sélection ou mixer.
- **Solfa** : silences masqués par défaut, prolongations et séparateurs réglables, trois préréglages. L’inspecteur change degré, altération, octave, MIDI, position et durée directement dans la partition en respectant le Do mobile. Une préécoute courte peut être désactivée ou réglée.
- **Export** : fenêtre responsive à paramètres et aperçu indépendants, pied toujours accessible, redimensionnement PC, navigation et zoom multipage. Papier, orientation, marges, notes, paroles et pagination restent dans le projet. Format, fenêtre et cadrage d’aperçu restent sur l’appareil. PDF vectoriel, SVG, PNG et impression utilisent la même gravure ; les couleurs de voix sont facultatives à l’export, désactivées par défaut.

« Réinitialiser la disposition » restaure les panneaux standard sans toucher à la musique. La sauvegarde `.soratro`, les projets V0.1/V0.2, les prises, les paroles et les timings originaux sont conservés. Voir [l’audit](docs/AUDIT-V0.3.md), [les notes de version](docs/RELEASE-V0.3.md) et [le rapport](docs/RAPPORT-V0.3.md).

`npm run benchmark` mesure la gravure du scénario de 100 mesures SATB avec 2 400 notes et huit couplets. Les résultats dépendent du matériel et ne remplacent pas la qualification sur téléphone physique.
