FROM python:3.11-slim

WORKDIR /app

# System dependencies for OSMnx and spatial libraries
RUN apt-get update && apt-get install -y \
    libgeos-dev libproj-dev gdal-bin \
    libspatialindex-dev \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

RUN mkdir -p data/cache/osmnx ml/models

EXPOSE 8000

CMD ["uvicorn", "api.main:app", "--host", "0.0.0.0", "--port", "8000"]