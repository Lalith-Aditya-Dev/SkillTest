FROM node:24-alpine@sha256:ce166af54f8f6a6ce49ff4d576967e3011bdc81b3d78d85e8c6e2e5e8feacbd8
RUN addgroup -S skilltest && adduser -S -G skilltest -u 10001 skilltest
USER 10001:10001
WORKDIR /workspace
ENTRYPOINT ["node"]
