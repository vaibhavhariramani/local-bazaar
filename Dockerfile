# The Local Bazaar landing page and blog, served by nginx.
#
#   docker run --rm -p 8080:80 ghcr.io/vaibhavhariramani/local-bazaar
#
# Then open http://localhost:8080. Each app also ships its own demo image with
# seeded sample data; see the README.
FROM nginx:alpine
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY landing-page/ /usr/share/nginx/html/
LABEL org.opencontainers.image.title="Local Bazaar landing page" \
      org.opencontainers.image.description="Landing page and blog for the Local Bazaar multi-store platform" \
      org.opencontainers.image.source="https://github.com/vaibhavhariramani/local-bazaar" \
      org.opencontainers.image.licenses="MIT"
EXPOSE 80
