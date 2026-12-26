FROM node:22-alpine

WORKDIR /app
COPY package.json LICENSE README.md ./
COPY bin/ ./bin/
COPY src/ ./src/

RUN chmod +x /app/bin/mcplint.mjs && ln -s /app/bin/mcplint.mjs /usr/local/bin/mcplint

ENTRYPOINT ["mcplint"]
CMD ["--help"]
