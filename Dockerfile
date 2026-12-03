FROM node:20-alpine
WORKDIR /app
COPY package.json ./
COPY src ./src
ENV PORT=8402
EXPOSE 8402
CMD ["node","src/server.js"]
