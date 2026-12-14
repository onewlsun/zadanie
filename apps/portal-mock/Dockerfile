FROM node:20-alpine
WORKDIR /app
COPY apps/portal-mock/package.json ./package.json
COPY apps/portal-mock/src ./src
EXPOSE 3001
CMD ["npm", "start"]
