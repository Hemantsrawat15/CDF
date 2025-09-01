# Stage 1: Build the Vite app
FROM node:20-slim AS build

WORKDIR /app

# Copy only package files first (for caching deps)
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy rest of the app
COPY . .

# Build production files
RUN npm run build

# Stage 2: Serve with a lightweight server
FROM node:20-slim

WORKDIR /app

# Install 'serve' globally
RUN npm install -g serve

# Copy build files from previous stage
COPY --from=build /app/dist ./dist

# Expose frontend port
EXPOSE 3000

# Start app
CMD ["serve", "-s", "dist", "-l", "3000"]
