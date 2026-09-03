

export default async function historyRoutes(request, env) {
  const url = new URL(request.url);

  // GET /api/history
  // Saari activity history
  if (request.method === "GET" && url.pathname === "/api/history") {
    try {
      const result = await env.DB
        .prepare(`
          SELECT *
          FROM activity_history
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

  // GET /api/history/equipment/:equipmentId
  // Specific equipment ki history
  if (
    request.method === "GET" &&
    url.pathname.startsWith("/api/history/equipment/")
  ) {
    const equipmentId = url.pathname.split("/").pop();

    try {
      const result = await env.DB
        .prepare(`
          SELECT *
          FROM activity_history
          WHERE equipment_id = ?
          ORDER BY id DESC
        `)
        .bind(equipmentId)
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

  return Response.json(
    {
      success: false,
      message: "History endpoint not found"
    },
    { status: 404 }
  );
}