import equipmentRoutes from "./routes/equipment.js";
import requestRoutes from "./routes/requests.js";
import adminRoutes from "./routes/admin.js";
import historyRoutes from "./routes/history.js";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Health Check
    if (url.pathname === "/api/health") {
      try {
        const result = await env.DB
          .prepare("SELECT 1 AS ok")
          .first();

        return Response.json({
          success: true,
          database: "connected",
          result
        });
      } catch (error) {
        return Response.json(
          {
            success: false,
            database: "error",
            error: error.message
          },
          { status: 500 }
        );
      }
    }

    // Equipment API
    if (url.pathname.startsWith("/api/equipment")) {
      return equipmentRoutes(request, env);
    }

    // Request API
    if (url.pathname.startsWith("/api/requests")) {
      return requestRoutes(request, env);
    }

    // Admin API
    if (url.pathname.startsWith("/api/admin")) {
      return adminRoutes(request, env);
    }

    // History API
    if (url.pathname.startsWith("/api/history")) {
      return historyRoutes(request, env);
    }

    return Response.json(
      {
        success: false,
        message: "API endpoint not found"
      },
      { status: 404 }
    );
  }
};

