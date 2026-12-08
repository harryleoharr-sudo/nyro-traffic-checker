export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/traffic") {
      if (request.method !== "GET") {
        return Response.json(
          { error: "Only GET requests are allowed." },
          { status: 405 }
        );
      }

      const domainInput = url.searchParams.get("domain");

      if (!domainInput) {
        return Response.json(
          { error: "Please enter a website domain." },
          { status: 400 }
        );
      }

      let domain;

      try {
        const parsed = new URL(
          domainInput.includes("://")
            ? domainInput
            : "https://" + domainInput
        );

        domain = parsed.hostname.toLowerCase().replace(/^www\./, "");

        if (
          !domain.includes(".") ||
          domain.includes("..") ||
          parsed.username ||
          parsed.password ||
          !/^[a-z0-9.-]+$/.test(domain)
        ) {
          throw new Error("Invalid domain");
        }
      } catch {
        return Response.json(
          { error: "Please enter a valid website domain." },
          { status: 400 }
        );
      }

      if (!env.VANEFORM_API_KEY) {
        return Response.json(
          { error: "Traffic API key is not configured." },
          { status: 500 }
        );
      }

      try {
        const apiResponse = await fetch(
          `https://vaneform.com/api/v1/domains/${encodeURIComponent(domain)}?include=scale`,
          {
            headers: {
              Authorization: `Bearer ${env.VANEFORM_API_KEY}`
            }
          }
        );

        const data = await apiResponse.json();

        return Response.json(data, {
          status: apiResponse.status
        });
      } catch {
        return Response.json(
          { error: "Unable to connect to the traffic provider." },
          { status: 502 }
        );
      }
    }

    return env.ASSETS.fetch(request);
  }
};
