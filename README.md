# React + Node Docker App

## Setup

1. Build the Docker image:
   ```bash
   docker build -t react-node-docker-app .
   ```

2. Start the container:
   ```bash
   docker run --rm -p 3000:3000 react-node-docker-app
   ```

3. Visit `http://localhost:3000`

## Development

1. Install dependencies locally:
   ```bash
   npm install
   ```

2. Copy the example environment file:
   ```bash
   copy .env.example .env
   ```

3. Start with Docker Compose:
   ```bash
   docker compose up --build
   ```

4. Open `http://localhost:3000`

The default `docker-compose.yml` now works with `docker-compose.override.yml` for local hot reload.

The `.env` file sets:
- `PORT` for local development
- `PROD_PORT` for production compose
- `NODE_ENV` defaults for each compose file

## Production Docker image

1. `cd c:\work\docker`
2. `docker build -f Dockerfile.prod -t react-node-docker-app:prod .`
3. `docker run --rm -p 80:80 react-node-docker-app:prod`

Open `http://localhost`

## Production Compose

1. `cd c:\work\docker`
2. `docker compose -f docker-compose.prod.yml up --build`

Open `http://localhost`

## Health check

The production container reports healthy once `/api/status` returns a successful response.

## Project Structure

- `src/` React application source
- `server.js` Express server
- `Dockerfile` build and runtime container setup
- `Dockerfile.prod` production image with Nginx and Node proxy
- `docker-compose.yml` development compose config
- `nginx.conf` Nginx config for frontend and API routing
- `entrypoint.sh` production startup script
