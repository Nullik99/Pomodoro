
FROM node:current-alpine3.23

WORKDIR /app

# Копируем package.json и package-lock.json
COPY package*.json ./

# Устанавливаем зависимости
RUN npm ci --only=production

# Копируем остальной код
COPY . .

# Порт, который слушает приложение
EXPOSE 3000

# Команда для запуска
CMD ["node", "server.js"]