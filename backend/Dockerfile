FROM golang:1.23 AS builder

WORKDIR /src/backend

# Copy go modules first for caching
COPY backend/go.mod backend/go.sum ./

# Copy source
COPY backend/ ./

# Build with CGO enabled for sqlite3
RUN CGO_ENABLED=1 go build -o homiepay .

FROM alpine:3.18
RUN apk add --no-cache ca-certificates sqlite
WORKDIR /app

COPY --from=builder /src/backend/homiepay ./homiepay
COPY backend/homiepay.db ./homiepay.db

EXPOSE 8080
CMD ["./homiepay"]
