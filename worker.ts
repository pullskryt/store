import { GET, POST } from "./app/api/route";
export default {
  fetch(request: Request) {
    if (new URL(request.url).pathname !== "/api")
      return new Response("Not found", { status: 404 });
    if (request.method === "GET") return GET(request);
    if (request.method === "POST") return POST(request);
    return new Response(null, { status: 405 });
  },
};
