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

      if (path === "/api/equipment/search" && method === "GET") {
        return await searchEquipment(request, env);
      }

      const equipmentMatch = path.match(/^\/api\/equipment\/(\d+)$/);

      if (equipmentMatch && method === "GET") {
        return await getEquipment(equipmentMatch[1], env);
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
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Content-Type": "application/json"
  };
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: corsHeaders()
  });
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

async function searchEquipment(request, env) {
  const url = new URL(request.url);
  const query = url.searchParams.get("q")?.trim() || "";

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
