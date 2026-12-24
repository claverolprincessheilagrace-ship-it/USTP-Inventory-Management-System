FROM node:24-bookworm-slim
WORKDIR /app
RUN mkdir /data && chown node:node /data
COPY server.cjs index.html logo.png ./
ENV BIND_ADDRESS=0.0.0.0 DB_PATH=/data/inventory.db
USER node
EXPOSE 3389
CMD ["node","server.cjs"]


