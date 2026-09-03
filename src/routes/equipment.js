

export default async function equipmentRoutes(request, env) {
  const url = new URL(request.url);

  // ==========================================
  // GET /api/equipment
  // Get all equipment
  // ==========================================
  if (url.pathname === "/api/equipment") {
    try {
      const result = await env.DB
        .prepare("SELECT * FROM equipment ORDER BY id DESC")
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
  // GET /api/equipment/:tagNumber
  // Get equipment by tag number
  // ==========================================
  const prefix = "/api/equipment/";

  if (url.pathname.startsWith(prefix)) {
    const tagNumber = decodeURIComponent(
      url.pathname.slice(prefix.length)
    );

    if (!tagNumber) {
      return Response.json(
        {
          success: false,
          message: "Tag number is required"
        },
        { status: 400 }
      );
    }

    try {
      const result = await env.DB
        .prepare(
          "SELECT * FROM equipment WHERE tag_number = ?"
        )
        .bind(tagNumber)
        .first();

      if (!result) {
        return Response.json(
          {
            success: false,
            message: "Equipment not found"
          },
          { status: 404 }
        );
      }

      return Response.json({
        success: true,
        data: result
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
  // GET /api/equipment/search?q=...
  // Search equipment
  // ==========================================
  if (url.pathname === "/api/equipment/search") {
    const query = url.searchParams.get("q")?.trim();

    if (!query) {
      return Response.json(
        {
          success: false,
          message: "Search query is required"
        },
        { status: 400 }
      );
    }

    try {
      const search = `%${query}%`;

      const result = await env.DB
        .prepare(`
          SELECT *
          FROM equipment
          WHERE tag_number LIKE ?
             OR equipment_name LIKE ?
             OR equipment_type LIKE ?
          ORDER BY id DESC
        `)
        .bind(search, search, search)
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
  // Endpoint not found
  // ==========================================
  return Response.json(
    {
      success: false,
      message: "Equipment endpoint not found"
    },
    { status: 404 }
  );
}