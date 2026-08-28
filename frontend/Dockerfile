FROM node:20-alpine

WORKDIR /workspace

# Copy dependency definitions
COPY package*.json ./

# Install npm dependencies
RUN npm install

# Copy frontend source files
COPY . .

EXPOSE 5173

# Start Vite dev server
CMD ["npm", "run", "dev"]
