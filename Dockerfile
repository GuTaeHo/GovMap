FROM nginx:1.28.0-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY index.html style.css organizations.js institution-details.js ranks.js rank-details-civil.js rank-details-uniformed.js extra-ranks.js public-ranks.js education-ranks.js foreign-ranks.js preferences.js official-websites.js sidebar.js badges.js chart.js zoom.js rank-sidebar.js segments.js /usr/share/nginx/html/
