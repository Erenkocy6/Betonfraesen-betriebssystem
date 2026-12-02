# Nachbau des IONOS-Webhostings zum Testen: PHP 8.3 + Apache mit mod_rewrite und .htaccess
FROM php:8.3-apache
RUN docker-php-ext-install pdo_mysql && a2enmod rewrite headers \
 && sed -ri 's/AllowOverride None/AllowOverride All/g' /etc/apache2/apache2.conf
