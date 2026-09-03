
export default async function adminRoutes(request, env) {
  const url = new URL(request.url);

  // ==========================================
  // GET /api/admin
  // Get admin accounts
  // ==========================================
  if (request.method === "GET" && url.pathname === "/api/admin") {
    try {
      const result = await env.DB
        .prepare(`
          SELECT
            id,
            username,
            role,
            status,
            created_at,
            last_login_at
          FROM admins
          ORDER BY id DESC
        `)
        .all();

      return Response.json({
        success: true,
        data: result.results
      });
    } catch (error) {
      return Response.json(
        {
          success: false,
          error: error.message
        },
        { status: 500 }
      );
    }
  }

  // ==========================================
  // GET /api/admin/:id
  // Get one admin
  // ==========================================
  if (
    request.method === "GET" &&
    url.pathname.startsWith("/api/admin/")
  ) {
    const adminId = url.pathname.replace("/api/admin/", "");

    if (!adminId) {
      return Response.json(
        {
          success: false,
          message: "Admin ID is required"
        },
        { status: 400 }
      );
    }

    try {
      const admin = await env.DB
        .prepare(`
          SELECT
            id,
            username,
            role,
            status,
            created_at,
            last_login_at
          FROM admins
          WHERE id = ?
        `)
        .bind(adminId)
        .first();

      if (!admin) {
        return Response.json(
          {
            success: false,
            message: "Admin not found"
          },
          { status: 404 }
        );
      }

      return Response.json({
        success: true,
        data: admin
      });
    } catch (error) {
      return Response.json(
        {
          success: false,
          error: error.message
        },
        { status: 500 }
      );
    }
  }

  // ==========================================
  // POST /api/admin/login
  // Admin login
  // ==========================================
  if (
    request.method === "POST" &&
    url.pathname === "/api/admin/login"
  ) {
    try {
      const body = await request.json();

      const { username, password } = body;

      if (!username || !password) {
        return Response.json(
          {
            success: false,
            message: "Username and password are required"
          },
          { status: 400 }
        );
      }

      const admin = await env.DB
        .prepare(`
          SELECT *
          FROM admins
          WHERE username = ?
            AND status = 'ACTIVE'
        `)
        .bind(username)
        .first();

      if (!admin) {
        return Response.json(
          {
            success: false,
            message: "Invalid username or password"
          },
          { status: 401 }
        );
      }

      // Password verification will be implemented
      // with secure hashing/authentication layer later.
      return Response.json({
        success: true,
        message: "Admin account found",
        admin: {
          id: admin.id,
          username: admin.username,
          role: admin.role,
          status: admin.status
        }
      });
    } catch (error) {
      return Response.json(
        {
          success: false,
          error: error.message
        },
        { status: 500 }
      );
    }
  }

  return Response.json(
    {
      success: false,
      message: "Admin endpoint not found"
    },
    { status: 404 }
  );
}
