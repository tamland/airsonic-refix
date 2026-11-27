FROM nginx:alpine

EXPOSE 80

RUN apk add gettext
COPY docker/nginx.conf /etc/nginx/nginx.conf
COPY docker/env.js.template /env.js.template
COPY docker/docker-entrypoint.sh /docker-entrypoint.sh
RUN sed -i 's/\r$//' /docker-entrypoint.sh && chmod +x /docker-entrypoint.sh
COPY dist/ /var/www/html/
RUN touch /var/www/html/env.js && chown nginx:nginx /var/www/html/env.js

USER nginx
ENTRYPOINT ["/docker-entrypoint.sh"]
CMD ["nginx", "-g", "daemon off;"]
