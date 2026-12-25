FROM node:24-bookworm-slim
WORKDIR /workspace
COPY scripts/start-dev.sh /usr/local/bin/start-dev
CMD ["bash", "/usr/local/bin/start-dev"]
