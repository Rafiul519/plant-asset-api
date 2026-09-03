import { requireAdmin } from "./admin.js";

function json(data, status = 200) {
  return Response.json(data, { status });
}

export default async function historyRoutes(request, env) {
  const url = new URL(request.url);

  const admin = await requireAdmin(request, env);
  if (admin instanceof Response) return admin;

  // GET /api/history
  if (request.method === "GET" && url.pathname === "/api/history") {
    const equipmentId = url.searchParams.get("equipment_id");
    const action = url.searchParams.get("action");
    const limit = Math.min(
      Number(url.searchParams.get("limit") || 50),
      100
    );

    let sql = `
      SELECT
        h.*,
        e.tag_number,
        e.equipment_name,
        a.username AS performed_by_username
      FROM activity_history h
      LEFT JOIN equipment e ON e.id = h.equipment_id
      LEFT JOIN admins a ON a.id = h.performed_by
      WHERE 1 = 1
    `;

    const params = [];

    if (equipmentId) {
      sql += ` AND h.equipment_id = ?`;
      params.push(Number(equipmentId));
    }

    if (action) {
      sql += ` AND h.action = ?`;
      params.push(action);
    }

    sql += `
      ORDER BY h.created_at DESC
      LIMIT ?
    `;

    params.push(limit);

    const result = await env.DB
      .prepare(sql)
      .bind(...params)
      .all();

    return json({
      success: true,
      data: result.results || []
    });
  }

  // GET /api/history/equipment/:id
  const match = url.pathname.match(
    /^\/api\/history\/equipment\/(\d+)$/
  );

  if (request.method === "GET" && match) {
    const equipmentId = Number(match[1]);

    const result = await env.DB
      .prepare(`
        SELECT
          h.*,
          a.username AS performed_by_username
        FROM activity_history h
        LEFT JOIN admins a ON a.id = h.performed_by
        WHERE h.equipment_id = ?
        ORDER BY h.created_at DESC
      `)
      .bind(equipmentId)
      .all();

    return json({
      success: true,
      equipment_id: equipmentId,
      data: result.results || []
    });
  }

  return json(
    {
      success: false,
      message: "History endpoint not found"
    },
    404
  );
}
