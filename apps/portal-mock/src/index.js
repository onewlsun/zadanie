import http from "node:http";

const port = Number(process.env.PORT ?? 3001);

http.createServer((request, response) => {
  response.setHeader("Content-Type", "application/json");

  if (request.method === "GET" && request.url === "/health/live") {
    response.statusCode = 200;
    response.end(JSON.stringify({ status: "ok" }));
    return;
  }

  response.statusCode = 404;
  response.end(JSON.stringify({ error: "Not found" }));
}).listen(port, "0.0.0.0", () => {
  console.log(JSON.stringify({ event: "portal-mock.started", port }));
});
