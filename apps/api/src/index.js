import http from "node:http";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const port = Number(process.env.PORT ?? 3000);

export function createServer() {
  return http.createServer((request, response) => {
    response.setHeader("Content-Type", "application/json");
    response.setHeader("X-Correlation-ID", request.headers["x-correlation-id"] ?? crypto.randomUUID());

    if (request.method === "GET" && request.url === "/health/live") {
      response.statusCode = 200;
      response.end(JSON.stringify({ status: "ok" }));
      return;
    }

    if (request.method === "GET" && request.url === "/health/ready") {
      response.statusCode = 200;
      response.end(JSON.stringify({ status: "ready" }));
      return;
    }

    if (request.method === "GET" && request.url === "/metrics") {
      response.setHeader("Content-Type", "text/plain");
      response.statusCode = 200;
      response.end([
        "# HELP ncis_api_up API process availability",
        "# TYPE ncis_api_up gauge",
        "ncis_api_up 1",
      ].join("\n"));
      return;
    }

    response.statusCode = 404;
    response.end(JSON.stringify({ error: "Not found" }));
  });
}

const isMainModule =
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href;

if (isMainModule) {
  createServer().listen(port, "0.0.0.0", () => {
    console.log(JSON.stringify({ event: "api.started", port }));
  });
}
