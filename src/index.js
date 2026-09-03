import {
  hashPassword,
  verifyPassword,
  createSession,
  verifySession,
  sessionCookie,
  clearSessionCookie
} from "./auth.js";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const method = request.method;
    const path = url.pathname;

    if (method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: corsHeaders()
      });
    }

    try {
      if (path === "/api/health" && method === "GET") {
        return await healthCheck(env);
      }

      if (path === "/api/admin/login" && method === "POST") {
        return await adminLogin(request, env);
      }

      if (path === "/api/admin/logout" && method === "POST") {
        return await adminLogout();
      }

      if (path === "/api/admin/me" && method === "GET") {
        return await adminMe(request, env);
      }

      if (path === "/api/equipment/search" && method === "GET") {
        return await searchEquipment(request, env);
      }

      const equipmentMatch = path.match(
        /^\/api\/equipment\/(\d+)$/
      );

      if (equipmentMatch && method === "GET") {
        return await getEquipment(
          equipmentMatch[1],
          env
        );
      }

      return jsonResponse(
        {
          success: false,
          error: "API endpoint not found"
        },
        404
      );
    } catch (error) {
      console.error(error);

      return jsonResponse(
        {
          success: false,
          error: "Internal server error"
        },
        500
      );
    }
  }
};

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods":
      "GET, POST, PUT, DELETE, OPTIONS",
    "Access-Control-Allow-Headers":
      "Content-Type, Authorization",
    "Content-Type": "application/json"
  };
}

function jsonResponse(data, status = 200, extraHeaders = {}) {
  return new Response(
    JSON.stringify(data),
    {
      status,
      headers: {
        ...corsHeaders(),
        ...extraHeaders
      }
    }
  );
}

async function healthCheck(env) {
  const result = await env.DB
    .prepare("SELECT 1 AS ok")
    .first();

  if (!result || result.ok !== 1) {
    return jsonResponse(
      {
        success: false,
        error: "Database connection failed"
      },
      500
    );
  }

  return jsonResponse({
    success: true,
    message: "PLANT ASSET HUB API is running",
    database: "connected"
  });
}

async function adminLogin(request, env) {
  const body = await request.json();

  const username = body.username?.trim();
  const password = body.password;

  if (!username || !password) {
    return jsonResponse(
      {
        success: false,
        error: "Username and password are required"
      },
      400
    );
  }

  const admin = await env.DB
    .prepare(`
      SELECT
        id,
        username,
        password_hash
      FROM admins
      WHERE username = ?1
      LIMIT 1
    `)
    .bind(username)
    .first();

  if (!admin) {
    return jsonResponse(
      {
        success: false,
        error: "Invalid username or password"
      },
      401
    );
  }

  const validPassword = await verifyPassword(
    password,
    admin.password_hash
  );

  if (!validPassword) {
    return jsonResponse(
      {
        success: false,
        error: "Invalid username or password"
      },
      401
    );
  }

  await env.DB
    .prepare(`
      UPDATE admins
      SET last_login_at = CURRENT_TIMESTAMP
      WHERE id = ?1
    `)
    .bind(admin.id)
    .run();

  const token = await createSession(
    {
      id: admin.id,
      username: admin.username
    },
    env
  );

  return jsonResponse(
    {
      success: true,
      message: "Login successful",
      admin: {
        id: admin.id,
        username: admin.username
      }
    },
    200,
    {
      "Set-Cookie": sessionCookie(token)
    }
  );
}

async function adminLogout() {
  return jsonResponse(
    {
      success: true,
      message: "Logout successful"
    },
    200,
    {
      "Set-Cookie": clearSessionCookie()
    }
  );
}

async function adminMe(request, env) {
  const session = await verifySession(
    request,
    env
  );

  if (!session) {
    return jsonResponse(
      {
        success: false,
        error: "Not authenticated"
      },
      401
    );
  }

  return jsonResponse({
    success: true,
    admin: {
      id: session.id,
      username: session.username
    }
  });
}

async function searchEquipment(request, env) {
  const url = new URL(request.url);
  const query =
    url.searchParams.get("q")?.trim() || "";

  if (!query) {
    return jsonResponse({
      success: true,
      results: []
    });
  }

  const search = `%${query}%`;

  const result = await env.DB
    .prepare(`
      SELECT
        id,
        tag_number,
        equipment_name,
        equipment_type,
        status,
        feeder,
        mcc,
        load_center,
        section,
        area,
        building,
        exact_location
      FROM equipment
      WHERE
        tag_number LIKE ?1
        OR equipment_name LIKE ?1
        OR equipment_type LIKE ?1
        OR feeder LIKE ?1
        OR mcc LIKE ?1
        OR load_center LIKE ?1
        OR section LIKE ?1
        OR area LIKE ?1
        OR building LIKE ?1
        OR exact_location LIKE ?1
      ORDER BY
        CASE
          WHEN LOWER(tag_number) = LOWER(?2) THEN 1
          WHEN LOWER(tag_number) LIKE LOWER(?2) || '%' THEN 2
          WHEN LOWER(equipment_name) LIKE LOWER(?2) || '%' THEN 3
          ELSE 4
        END,
        equipment_name ASC
      LIMIT 10
    `)
    .bind(search, query)
    .all();

  return jsonResponse({
    success: true,
    count: result.results.length,
    results: result.results
  });
}

async function getEquipment(id, env) {
  const equipment = await env.DB
    .prepare(`
      SELECT
        id,
        tag_number,
        equipment_name,
        equipment_type,
        status,

        feeder,
        mcc,
        load_center,

        section,
        area,
        building,
        exact_location,
        location_note,

        voltage,
        power,
        hp,
        current,
        ampere,
        grease,
        frequency,
        rpm,
        phase,

        additional_note,
        last_maintenance,

        created_at,
        updated_at,
        created_by,
        updated_by

      FROM equipment
      WHERE id = ?1
      LIMIT 1
    `)
    .bind(id)
    .first();

  if (!equipment) {
    return jsonResponse(
      {
        success: false,
        error: "Equipment not found"
      },
      404
    );
  }

  return jsonResponse({
    success: true,
    equipment
  });
    }
