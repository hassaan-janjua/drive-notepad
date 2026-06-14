.PHONY: install dev build docker docker-prod compose-prod

install:
	npm install

dev:
	docker compose up --build

build:
	npm run build

docker:
	docker build -t react-node-docker-app .

docker-prod:
	docker build -f Dockerfile.prod -t react-node-docker-app:prod .

compose-prod:
	docker compose -f docker-compose.prod.yml up --build
