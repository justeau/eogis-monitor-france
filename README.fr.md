# EoGIS France

[English](README.md)

La France et ses 35 000 communes dans un seul fichier HTML : population, économie, risques, eau, énergie, transports, services et paysage, avec les cartes et photos anciennes.

![La Grande-Motte vue du ciel entre 1950 et 1965, avant la construction de la ville](docs/time-travel.png)

## L'utiliser

**[Essayer en ligne](https://justeau.github.io/eogis-monitor-france/)**, ou garder le fichier sur votre ordinateur :

1. **[Télécharger EoGIS-France.html](https://github.com/justeau/eogis-monitor-france/releases/latest/download/EoGIS-France.html)** (environ 5 Mo, dernière version).
2. Double-cliquez sur le fichier.

**Sur un téléphone :** ouvrez la version en ligne dans Chrome, puis choisissez *Ajouter à l'écran d'accueil* et *Installer* dans le menu. EoGIS France s'ouvre alors comme une application, sans la barre du navigateur, et se met à jour tout seul.

Aucune installation obligatoire, aucun compte, aucune clé. Internet est nécessaire pour le fond de carte et les données en direct ; les chiffres de l'INSEE et les prix sont dans le fichier. Testé avec Chrome et Firefox.

## Ce qu'il fait

- **Deux niveaux :** la France entière, ou une commune, comparée à son département et à la France.
- **Huit thèmes**, plus un aperçu et « Ma vue », où l'on mélange les couches de son choix.
- **Remonter le temps :** onze époques, de la carte de Cassini aux photos récentes.
- **Recherche (`Ctrl K`) :** commune, code postal, département, gare, aéroport, thème.
- **Outils :** légende, distances, surfaces, repères, textes et dessins, export et import GeoJSON.
- **Thèmes clair et sombre**, couleur au choix.

![Thème Énergie : production électrique par région, centrales nucléaires et lignes à très haute tension](docs/energy.png)

![Thème Risques en mode sombre : zones inondables à Orléans](docs/risks.png)

## Vie privée

Aucun serveur EoGIS, aucun suivi. La version en ligne est un simple fichier hébergé par GitHub Pages. Vos réglages restent dans votre navigateur. La page interroge directement les services publics, qui voient donc votre adresse IP, comme pour tout site. Les entreprises apparaissent en nombres ; un site classé n'est nommé que si sa raison sociale ressemble à celle d'une société.

## Limites à connaître

- **Ne pas s'en servir pour une décision de sécurité.** Pour un achat, l'état des risques officiel se demande sur Géorisques.
- **Vigilance météo :** la copie ouverte est arrêtée depuis le 17 décembre 2026. La page le dit et renvoie vers Météo-France. Elle réapparaîtra si la copie reprend.
- **Zones inondables :** cartographiées seulement dans les grands territoires à risque. Une absence de couleur ne prouve pas une absence de risque.
- **Restrictions d'eau :** la carte montre le niveau le plus élevé du département ; la fiche de la commune donne ce qui la concerne.
- **Outre-mer :** pas de gares, de prix de carburants ni de carte des argiles. Mayotte n'a pas les chiffres détaillés de l'INSEE. Certaines époques manquent.
- **Électricité par région :** la source recharge ses régions une à une ; l'une d'elles peut manquer quelques minutes. La Corse et l'outre-mer n'y figurent pas.
- **Prix immobiliers :** absents d'Alsace, de Moselle et de Mayotte, que la base nationale ne couvre pas ; affichés à partir de cinq ventes.
- **Chômage :** au sens du recensement, plus élevé que le taux officiel trimestriel.
- **Météo et air :** service gratuit limité en nombre de demandes par jour.
- Un service public peut changer ou s'arrêter sans prévenir.

## Voir aussi

[EoGIS Monitor](https://github.com/justeau/eogis-monitor), la version monde, en anglais.

## Données et licences

Le code est sous [licence MIT](LICENSE), qui **ne couvre pas les données**. Voir [CREDITS.md](CREDITS.md).

## Le modifier

La source est dans `src/`, avec un code et des commentaires en anglais. Avec Node.js :

```bash
npm run build
```

[docs/GUIDE.md](docs/GUIDE.md) (en anglais) explique l'organisation du code, comment ajouter un indicateur, une image ou un service public, et comment refaire les données intégrées.
