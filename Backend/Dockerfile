# Use Python 3.11 slim
FROM python:3.11-slim

WORKDIR /app

# Install Java (OpenJDK 17), curl, and git
RUN apt-get update && apt-get install -y --no-install-recommends \
    default-jdk \
    curl \
    git \
    && rm -rf /var/lib/apt/lists/*

# Set JAVA_HOME
ENV JAVA_HOME=/usr/lib/jvm/java-17-openjdk-amd64
ENV PATH=$JAVA_HOME/bin:$PATH

# Copy project files
COPY . .

# Upgrade pip
RUN pip install --upgrade pip

# Install PySpark
RUN pip install pyspark==4.0.0

# Install all other Python dependencies
RUN pip install --no-cache-dir -r requirements.txt

EXPOSE 8000

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
