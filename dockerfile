# ========== FRONTEND BUILD STAGE ==========
FROM node:20-slim AS frontend-build

WORKDIR /frontend

# Install deps
COPY frontend/package*.json ./
RUN npm install

# Copy source and build
COPY frontend/ .
RUN npm run build


# ========== BACKEND STAGE ==========
FROM python:3.11-slim

WORKDIR /app

# Install Java (needed for PySpark) + system tools
RUN apt-get update && apt-get install -y --no-install-recommends \
    default-jdk \
    curl \
    git \
    && rm -rf /var/lib/apt/lists/*

# Set JAVA_HOME
ENV JAVA_HOME=/usr/lib/jvm/java-17-openjdk-amd64
ENV PATH=$JAVA_HOME/bin:$PATH

# Copy backend code
COPY backend/ .

# Upgrade pip + install requirements
RUN pip install --upgrade pip
RUN pip install pyspark==4.0.0
RUN pip install --no-cache-dir -r requirements.txt

# Copy built frontend into backend's static folder
COPY --from=frontend-build /frontend/dist /app/static

# Expose backend port
EXPOSE 8000

# Start FastAPI
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
