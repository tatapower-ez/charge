(() => {
  const localHosts = new Set(["localhost", "127.0.0.1", "::1"]);
  const apiOrigin = "https://tata.powerez.in";
  if (localHosts.has(window.location.hostname)) {
    const port = window.location.port === "5174" ? "8082" : window.location.port;
    window.EZ_API_BASE_URL = `${window.location.protocol}//${window.location.hostname}${port ? `:${port}` : ""}/api/`;
    return;
  }

  window.EZ_API_BASE_URL =
    window.location.hostname === "tatapower-ez.github.io"
      ? `${apiOrigin}/api/`
      : `${window.location.origin}/api/`;
})();
