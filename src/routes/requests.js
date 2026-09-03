export default async function requestRoutes(request, env) {
  const url = new URL(request.url);

  // ==========================================
  // GET /api/requests
  // Get all requests
  // ==========================================
  if (request.method === "GET" && url.pathname === "/api/requests") {
    try {
      const result = await env.DB
        .prepare(`
          SELECT *
          FROM requests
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
  // GET /api/requests/:id
  // Get one request + its changes
  // ==========================================
  if (
    request.method === "GET" &&
    url.pathname.startsWith("/api/requests/")
  ) {
    const requestId = url.pathname.replace(
      "/api/requests/",
      ""
    );

    if (!requestId) {
      return Response.json(
        {
          success: false,
          message: "Request ID is required"
        },
        { status: 400 }
      );
    }

    try {
      const requestData = await env.DB
        .prepare("SELECT * FROM requests WHERE id = ?")
        .bind(requestId)
        .first();

      if (!requestData) {
        return Response.json(
          {
            success: false,
            message: "Request not found"
          },
          { status: 404 }
        );
      }

      const changes = await env.DB
        .prepare(`
          SELECT *
          FROM request_changes
          WHERE request_id = ?
          ORDER BY id ASC
        `)
        .bind(requestId)
        .all();

      return Response.json({
        success: true,
        data: {
          request: requestData,
          changes: changes.results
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

  // ==========================================
  // POST /api/requests
  // Create ADD / EDIT request
  // ==========================================
  if (
    request.method === "POST" &&
    url.pathname === "/api/requests"
  ) {
    try {
      const body = await request.json();

      const {
        token,
        request_type,
        equipment_id,
        submitted_by,
        reason,
        changes = []
      } = body;

      if (!token || !request_type || !submitted_by) {
        return Response.json(
          {
            success: false,
            message: "token, request_type and submitted_by are required"
          },
          { status: 400 }
        );
      }

      if (!["ADD", "EDIT"].includes(request_type)) {
        return Response.json(
          {
            success: false,
            message: "request_type must be ADD or EDIT"
          },
          { status: 400 }
        );
      }

      const requestResult = await env.DB
        .prepare(`
          INSERT INTO requests (
            token,
            request_type,
            equipment_id,
            submitted_by,
            reason
          )
          VALUES (?, ?, ?, ?, ?)
        `)
        .bind(
          token,
          request_type,
          equipment_id ?? null,
          submitted_by,
          reason ?? null
        )
        .run();

      const requestId = requestResult.meta.last_row_id;

      // Save field-level changes
      for (const change of changes) {
        await env.DB
          .prepare(`
            INSERT INTO request_changes (
              request_id,
              field_name,
              old_value,
              new_value
            )
            VALUES (?, ?, ?, ?)
          `)
          .bind(
            requestId,
            change.field_name,
            change.old_value ?? null,
            change.new_value ?? null
          )
          .run();
      }

      return Response.json(
        {
          success: true,
          message: "Request created successfully",
          request_id: requestId
        },
        { status: 201 }
      );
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
  // PATCH /api/requests/:id/review
  // Approve / Reject request
  // ==========================================
  if (
    request.method === "PATCH" &&
    url.pathname.startsWith("/api/requests/") &&
    url.pathname.endsWith("/review")
  ) {
    const requestId = url.pathname
      .replace("/api/requests/", "")
      .replace("/review", "");

    try {
      const body = await request.json();

      const {
        status,
        reviewed_by,
        rejection_reason
      } = body;

      if (!["APPROVED", "REJECTED"].includes(status)) {
        return Response.json(
          {
            success: false,
            message: "Status must be APPROVED or REJECTED"
          },
          { status: 400 }
        );
      }

      const result = await env.DB
        .prepare(`
          UPDATE requests
          SET
            status = ?,
            reviewed_by = ?,
            reviewed_at = CURRENT_TIMESTAMP,
            rejection_reason = ?
          WHERE id = ?
            AND status = 'PENDING'
        `)
        .bind(
          status,
          reviewed_by ?? null,
          rejection_reason ?? null,
          requestId
        )
        .run();

      if (result.meta.changes === 0) {
        return Response.json(
          {
            success: false,
            message: "Request not found or already reviewed"
          },
          { status: 404 }
        );
      }

      return Response.json({
        success: true,
        message: `Request ${status.toLowerCase()} successfully`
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
      message: "Request endpoint not found"
    },
    { status: 404 }
  );
}

