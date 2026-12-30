FROM docker.io/library/nginx:alpine

RUN rm /etc/nginx/conf.d/default.conf

COPY --chmod=644 nginx.conf /etc/nginx/conf.d/default.conf

# Página de presentación de budodesk.com
COPY landing /usr/share/nginx/landing
RUN chmod -R a+rX /usr/share/nginx/landing

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
