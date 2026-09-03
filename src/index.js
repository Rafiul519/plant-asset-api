import equipmentRoutes from "./routes/equipment.js";
import requestRoutes from "./routes/requests.js";
import adminRoutes from "./routes/admin.js";
import historyRoutes from "./routes/history.js";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PATCH, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization"
};

function json(data, status = 200) {
  return Response.json(data, {
    status,
    headers: corsHeaders
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // CORS preflight
    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: corsHeaders
      });
    }

    // Health check
    if (url.pathname === "/api/health") {
      try {
        const result = await env.DB
          .prepare("SELECT 1 AS ok")
          .first();

        return json({
          success: true,
          database: "connected",
          result
        });
      } catch (error) {
        return json(
          {
            success: false,
            database: "error",
            error: error.message
          },
          500
        );
      }
    }

    try {
      if (url.pathname === "/api/equipment" ||
          url.pathname.startsWith("/api/equipment/")) {
        return await equipmentRoutes(request, env);
      }

      if (url.pathname === "/api/requests" ||
          url.pathname.startsWith("/api/requests/")) {
        return await requestRoutes(request, env);
      }

      if (url.pathname === "/api/admin" ||
          url.pathname.startsWith("/api/admin/")) {
        return await adminRoutes(request, env);
      }

      if (url.pathname === "/api/history" ||
          url.pathname.startsWith("/api/history/")) {
        return await historyRoutes(request, env);
      }

      return json(
        {
          success: false,
          message: "API endpoint not found"
        },
        404
      );
    } catch (error) {
      return json(
        {
          success: false,
          message: "Internal server error",
          error: error.message
        },
        500
      );
    }
  }
};    }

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

