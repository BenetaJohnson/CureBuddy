FROM python:3.11-slim

# Install system dependencies needed for FAISS and PDF parsing
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    libgomp1 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /workspace

# Copy and install dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy source code
COPY . .

# Expose port
EXPOSE 8000

# Set environment defaults
ENV DATABASE_URL=sqlite:///./curebuddy.db
ENV UPLOAD_DIR=data/uploads
ENV INDEX_DIR=data/indices

# Run FastAPI app using uvicorn
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
