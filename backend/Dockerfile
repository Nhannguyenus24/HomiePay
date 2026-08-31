# syntax=docker/dockerfile:1
# Build context is the repo root (see docker-compose.yml: context: .)

# 1) Build the React SPA
FROM node:20-alpine AS frontend
WORKDIR /src/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# 2) Build the Go binary with the SPA embedded (pure Go, no CGO -> static)
FROM golang:1.23-alpine AS backend
WORKDIR /src/backend
COPY backend/go.mod backend/go.sum ./
RUN go mod download
COPY backend/ ./
# Drop in the built SPA so //go:embed picks up the real assets
RUN rm -rf web/dist
COPY --from=frontend /src/frontend/dist ./web/dist
RUN CGO_ENABLED=0 go build -ldflags="-s -w" -o homiepay .

# 3) Minimal runtime image
FROM alpine:3.20
RUN apk add --no-cache ca-certificates
WORKDIR /app
COPY --from=backend /src/backend/homiepay ./homiepay

# Persist the SQLite file (and its WAL sidecars) on a mounted directory.
ENV DB_PATH=/app/data/homiepay.db
# Keep Go's runtime friendly to a small (0.5 CPU / 1 GB) container.
ENV GOMAXPROCS=1 GOMEMLIMIT=768MiB
VOLUME ["/app/data"]

EXPOSE 8080
CMD ["./homiepay"]
