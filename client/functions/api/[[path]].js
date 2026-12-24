function proxyError(status, message) {
  return Response.json({ error: { code: "API_PROXY_ERROR", message } }, { status });
}

export async function onRequest(context) {
  let apiOrigin;

  try {
    apiOrigin = new URL(context.env.API_ORIGIN);
  } catch {
    return proxyError(503, "The API is not configured.");
  }

  if (apiOrigin.protocol !== "https:" || apiOrigin.pathname !== "/" || apiOrigin.search || apiOrigin.hash) {
    return proxyError(503, "The API is not configured.");
  }

  const requestUrl = new URL(context.request.url);
  apiOrigin.pathname = requestUrl.pathname;
  apiOrigin.search = requestUrl.search;

  try {
    return await fetch(new Request(apiOrigin, context.request));
  } catch {
    return proxyError(502, "The API is temporarily unavailable.");
  }
}
