FROM node:20-alpine
WORKDIR /app
COPY apps/api/package.json ./package.json
COPY apps/api/src ./src
EXPOSE 3000
CMD ["npm", "start"]
