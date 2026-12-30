#!/bin/sh
# Démarrage du conteneur (Dockerfile) : préparation, tâches de fond, puis serveur web.
set -e

php artisan config:clear
php artisan route:clear
# --seed : sur une base neuve (une base gratuite de Render est supprimée après expiration), l'API recrée
# seule ses données de référence : rangs, badges et catégories. Sans rang, aucun candidat ne peut s'inscrire.
# DatabaseSeeder garde les rangs et les catégories déjà en base et redonne aux badges leur définition du code :
# il peut tourner à chaque démarrage.
php artisan migrate --force --seed

# Création de l'admin uniquement si explicitement demandée via variable d'environnement
if [ "${RUN_CREATE_ADMIN}" = "true" ]; then
  php artisan app:create-admin || true
fi

# File d'attente (analyse des CV, notes des candidatures, e-mails et notifications) et tâches planifiées
# (relances toutes les heures). Chacune tourne en boucle en arrière-plan : si elle s'arrête, elle repart
# 10 secondes plus tard, et le serveur web ne l'attend jamais.
( while true; do php artisan queue:work --max-time=3600 || true; sleep 10; done ) &
( while true; do php artisan schedule:work || true; sleep 10; done ) &

# Plusieurs requêtes à la fois : PHP_CLI_SERVER_WORKERS (Dockerfile) n'est pris en compte qu'avec --no-reload
exec php artisan serve --host=0.0.0.0 --port=80 --no-reload
