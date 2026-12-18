# Règles du dépôt — WarLike Crypte

## Ce dépôt

Un coffre chiffré local et autonome dans le navigateur : identifiants et mots de passe chiffrés dans le `localStorage` (PBKDF2-SHA256 à 600 000 itérations, AES-GCM 256 bits), sauvegardes chiffrées, verrouillage automatique. Site statique sans API ni backend. `vault-tools.js` porte les fonctions pures, `app.js` l'interface et le chiffrement. **Version expérimentale non auditée.**

## Avant de proposer un changement

```sh
npm test
python3 -m http.server 8765 --bind 127.0.0.1 &   # puis, avec Playwright :
node tests/browser-smoke.mjs && node tests/browser-batch.mjs
```

## Interdit ici

- Tout appel réseau, compte, synchronisation, mesure d'audience ou bibliothèque externe (WL-LOCAL-001). La politique est `default-src 'none'`, `connect-src 'none'` ; elle ne s'assouplit pas.
- Écrire en clair, où que ce soit, la phrase maîtresse, une clé ou un mot de passe : stockage, journal, URL, message d'erreur, export. Les sauvegardes sont chiffrées, toujours.
- Affaiblir le chiffrement : moins d'itérations, réutilisation d'un sel ou d'un IV, autre algorithme, chiffrement « maison ». Un changement de paramètres se fait par migration, avec relecture des anciens coffres.
- Casser l'ouverture d'un coffre ou d'une sauvegarde existants : les nouveaux champs sont facultatifs (WL-DATA-001). Un import se déchiffre et se confirme avant de remplacer quoi que ce soit.
- Retirer le verrouillage à l'inactivité ou quand l'onglet est masqué, ou la détection d'une modification depuis un autre onglet.
- Présenter l'application comme auditée, comme un remplacement d'un gestionnaire éprouvé, ou le contrôle du coffre comme une vérification de fuite (WL-HONEST-001).
- Un script ou un style écrit dans la page, un `onclick="…"` (WL-WEB-004).

## Autorisations

- Travail sur branche dédiée ; cinq pull requests ouvertes au plus (WL-PR-005).
- Ouvrir une PR, fusionner, modifier `main`, déployer ou toucher à Cloudflare : autorisation explicite du propriétaire (WL-PR-006).

## Règles communes

Ce dépôt suit la bible de production WarLike (dépôt `WarLike-Bible-`). Quand les capacités changent, le README et la version changent dans la même PR (WL-WORK-004).
