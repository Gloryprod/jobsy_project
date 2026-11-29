FROM php:8.3-fpm

# Installation des dépendances système, de nginx et des extensions pdo_pgsql pour PostgreSQL
RUN apt-get update && apt-get install -y \
    git unzip libpng-dev libonig-dev libxml2-dev zip curl libpq-dev \
    && docker-php-ext-install pdo_pgsql pgsql mbstring exif pcntl bcmath gd

# Installer Composer
COPY --from=composer:latest /usr/bin/composer /usr/bin/composer

WORKDIR /var/www/html

# Copier les fichiers du projet
COPY . .

# Installer les dépendances Composer sans les packages de dev
RUN composer install --no-dev --optimize-autoloader

# Configurer les permissions Laravel pour le stockage et le cache
RUN chown -R www-data:www-data /var/www/html/storage /var/www/html/bootstrap/cache

# Exposer le port (Render utilise le port 80 ou celui défini par la variable PORT)
EXPOSE 80

# Nombre de requêtes traitées en même temps par le serveur PHP (modifiable dans les variables de Render)
ENV PHP_CLI_SERVER_WORKERS=4

# Démarrage : nettoie le cache, lance les migrations obligatoires (--force), la file d'attente
# et les tâches planifiées en arrière-plan, puis le serveur (voir demarrage.sh)
CMD ["sh", "demarrage.sh"]