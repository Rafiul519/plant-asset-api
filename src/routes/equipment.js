import { requireAdmin } from "./admin.js";

const EQUIPMENT_FIELDS = [
  "tag_number",
  "equipment_name",
  "equipment_type",
  "mcc",
  "feeder",
  "location_reference",
  "section",
  "area",
  "building",
  "exact_location",
  "location_note",
  "status"
];

const ELECTRICAL_FIELDS = [
  "voltage",
  "power_kw",
  "hp",
  "current",
  "ampere",
  "grease",
  "frequency",
  "rpm",
  "phase"
];

const ADDITIONAL_FIELDS = [
  "note",
  "last_maintenance"
];

function response(data, status = 200) {
  return Response.json(data, { status });
}

function generateToken() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);

  return Array.from(bytes)
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function valueToString(value) {
  if (value === null || value === undefined) return null;
  return String(value);
}

async function getEquipmentSnapshot(db, equipmentId) {
  return await db
    .prepare(`
      SELECT
        e.*,
        ee.voltage,
        ee.power_kw,
        ee.hp,
        ee.current,
        ee.ampere,
        ee.grease,
        ee.frequency,
        ee.rpm,
        ee.phase,
        ea.note AS additional_note,
        ea.last_maintenance
      FROM equipment e
      LEFT JOIN equipment_electrical ee
        ON ee.equipment_id = e.id
      LEFT JOIN equipment_additional ea
        ON ea.equipment_id = e.id
      WHERE e.id = ?
    `)
    .bind(equipmentId)
    .first();
}

async function getRequest(db, id) {
  const request = await db
    .prepare(`
      SELECT
        r.*,
        a.username AS reviewer_username
      FROM requests r
      LEFT JOIN admins a
        ON a.id = r.reviewed_by
      WHERE r.id = ?
    `)
    .bind(id)
    .first();

  if (!request) return null;

  const changes = await db
    .prepare(`
      SELECT
        id,
        request_id,
        field_name,
        old_value,
        new_value
      FROM request_changes
      WHERE request_id = ?
      ORDER BY id ASC
    `)
    .bind(id)
    .all();

  return {
    ...request,
    changes: changes.results || []
  };
}

/*
 * POST /api/requests
 *
 * User submits ADD or EDIT request.
 */
async function createRequest(request, env) {
  const db = env.DB;
  const body = await request.json();

  const requestType = String(
    body.request_type || ""
  ).toUpperCase();

  if (!["ADD", "EDIT"].includes(requestType)) {
    return response(
      {
        success: false,
        message: "request_type must be ADD or EDIT"
      },
      400
    );
  }

  const submittedBy = Number(body.submitted_by);

  if (!Number.isInteger(submittedBy) || submittedBy < 1) {
    return response(
      {
        success: false,
        message: "submitted_by is required"
      },
      400
    );
  }

  let equipmentId = null;
  let current = null;

  if (requestType === "EDIT") {
    equipmentId = Number(body.equipment_id);

    if (!Number.isInteger(equipmentId)) {
      return response(
        {
          success: false,
          message: "equipment_id is required for EDIT request"
        },
        400
      );
    }

    current = await getEquipmentSnapshot(db, equipmentId);

    if (!current) {
      return response(
        {
          success: false,
          message: "Equipment not found"
        },
        404
      );
    }
  }

  const changes = [];

  /*
   * Accept changes either as:
   *
   * changes: {
   *   tag_number: "...",
   *   equipment_name: "..."
   * }
   *
   * OR direct fields in body.
   */
  const inputChanges =
    body.changes && typeof body.changes === "object"
      ? body.changes
      : body;

  for (const field of EQUIPMENT_FIELDS) {
    if (
      Object.prototype.hasOwnProperty.call(
        inputChanges,
        field
      )
    ) {
      const newValue = inputChanges[field];

      let oldValue = null;

      if (current) {
        oldValue = current[field];
      }

      changes.push({
        field_name: field,
        old_value: valueToString(oldValue),
        new_value: valueToString(newValue)
      });
    }
  }

  for (const field of ELECTRICAL_FIELDS) {
    if (
      Object.prototype.hasOwnProperty.call(
        inputChanges,
        field
      )
    ) {
      const oldValue = current
        ? current[field]
        : null;

      changes.push({
        field_name: `electrical.${field}`,
        old_value: valueToString(oldValue),
        new_value: valueToString(inputChanges[field])
      });
    }
  }

  if (
    Object.prototype.hasOwnProperty.call(
      inputChanges,
      "note"
    )
  ) {
    changes.push({
      field_name: "additional.note",
      old_value: valueToString(
        current?.additional_note ?? null
      ),
      new_value: valueToString(inputChanges.note)
    });
  }

  if (
    Object.prototype.hasOwnProperty.call(
      inputChanges,
      "last_maintenance"
    )
  ) {
    changes.push({
      field_name: "additional.last_maintenance",
      old_value: valueToString(
        current?.last_maintenance ?? null
      ),
      new_value: valueToString(
        inputChanges.last_maintenance
      )
    });
  }

  /*
   * ADD request must contain the minimum equipment data.
   */
  if (requestType === "ADD") {
    const fields = Object.fromEntries(
      changes.map((item) => [
        item.field_name,
        item.new_value
      ])
    );

    if (
      !fields.tag_number ||
      !fields.equipment_name ||
      !fields.equipment_type
    ) {
      return response(
        {
          success: false,
          message:
            "ADD request requires tag_number, equipment_name and equipment_type"
        },
        400
      );
    }
  }

  if (changes.length === 0) {
    return response(
      {
        success: false,
        message: "No changes supplied"
      },
      400
    );
  }

  const token = generateToken();

  const reason =
    body.reason == null
      ? null
      : String(body.reason).trim();

  const result = await db
    .prepare(`
      INSERT INTO requests (
        token,
        request_type,
        equipment_id,
        submitted_by,
        status,
        reason
      )
      VALUES (?, ?, ?, ?, 'PENDING', ?)
    `)
    .bind(
      token,
      requestType,
      equipmentId,
      submittedBy,
      reason
    )
    .run();

  const requestId = result.meta.last_row_id;

  const statements = [];

  for (const change of changes) {
    statements.push(
      db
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
          change.old_value,
          change.new_value
        )
    );
  }

  await db.batch(statements);

  return response(
    {
      success: true,
      message: "Request submitted successfully",
      data: {
        id: requestId,
        token,
        request_type: requestType,
        equipment_id: equipmentId,
        status: "PENDING"
      }
    },
    201
  );
}

/*
 * GET /api/requests/token/:token
 *
 * User can check their request using the secret token.
 */
async function getByToken(request, env, token) {
  const data = await env.DB
    .prepare(`
      SELECT
        r.id,
        r.token,
        r.request_type,
        r.equipment_id,
        r.status,
        r.reason,
        r.rejection_reason,
        r.created_at,
        r.reviewed_at,
        a.username AS reviewer_username
      FROM requests r
      LEFT JOIN admins a
        ON a.id = r.reviewed_by
      WHERE r.token = ?
    `)
    .bind(token)
    .first();

  if (!data) {
    return response(
      {
        success: false,
        message: "Request not found"
      },
      404
    );
  }

  const changes = await env.DB
    .prepare(`
      SELECT
        field_name,
        old_value,
        new_value
      FROM request_changes
      WHERE request_id = ?
      ORDER BY id ASC
    `)
    .bind(data.id)
    .all();

  return response({
    success: true,
    data: {
      ...data,
      changes: changes.results || []
    }
  });
}

export default async function requestRoutes(request, env) {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method;

  /*
   * POST /api/requests
   */
  if (path === "/api/requests" && method === "POST") {
    return await createRequest(request, env);
  }

  /*
   * GET /api/requests/token/:token
   *
   * This must come before /api/requests/:id.
   */
  if (
    path.startsWith("/api/requests/token/") &&
    method === "GET"
  ) {
    const token = decodeURIComponent(
      path.replace("/api/requests/token/", "")
    );

    if (!token) {
      return response(
        {
          success: false,
          message: "Token required"
        },
        400
      );
    }

    return await getByToken(request, env, token);
  }

  /*
   * All remaining request management endpoints
   * are admin-only.
   */
  const admin = await requireAdmin(request, env);

  if (!admin.ok) {
    return response(
      {
        success: false,
        message: admin.message
      },
      admin.status
    );
  }

  /*
   * GET /api/requests
   */
  if (path === "/api/requests" && method === "GET") {
    const status = (
      url.searchParams.get("status") || ""
    ).trim();

    let page = Number(
      url.searchParams.get("page") || 1
    );

    let limit = Number(
      url.searchParams.get("limit") || 50
    );

    if (!Number.isInteger(page) || page < 1) {
      page = 1;
    }

    if (!Number.isInteger(limit) || limit < 1) {
      limit = 50;
    }

    limit = Math.min(limit, 200);

    const offset = (page - 1) * limit;

    let countQuery = `
      SELECT COUNT(*) AS total
      FROM requests
    `;

    let listQuery = `
      SELECT
        r.*,
        a.username AS reviewer_username
      FROM requests r
      LEFT JOIN admins a
        ON a.id = r.reviewed_by
    `;

    const values = [];

    if (status) {
      countQuery += ` WHERE status = ?`;
      listQuery += ` WHERE r.status = ?`;
      values.push(status);
    }

    listQuery += `
      ORDER BY
        CASE WHEN r.status = 'PENDING' THEN 0 ELSE 1 END,
        r.id DESC
      LIMIT ? OFFSET ?
    `;

    const count = await env.DB
      .prepare(countQuery)
      .bind(...values)
      .first();

    const result = await env.DB
      .prepare(listQuery)
      .bind(...values, limit, offset)
      .all();

    const total = Number(count?.total || 0);

    return response({
      success: true,
      data: result.results || [],
      pagination: {
        page,
        limit,
        total,
        total_pages: Math.ceil(total / limit)
      }
    });
  }

  /*
   * GET /api/requests/:id
   */
  if (
    path.startsWith("/api/requests/") &&
    method === "GET"
  ) {
    const identifier = path.replace(
      "/api/requests/",
      ""
    );

    if (!/^\d+$/.test(identifier)) {
      return response(
        {
          success: false,
          message: "Invalid request ID"
        },
        400
      );
    }

    const data = await getRequest(
      env.DB,
      Number(identifier)
    );

    if (!data) {
      return response(
        {
          success: false,
          message: "Request not found"
        },
        404
      );
    }

    return response({
      success: true,
      data
    });
  }

  /*
   * PATCH /api/requests/:id/review
   *
   * APPROVED:
   * - ADD creates equipment
   * - EDIT applies changes
   *
   * REJECTED:
   * - request is rejected
   */
  if (
    path.startsWith("/api/requests/") &&
    path.endsWith("/review") &&
    method === "PATCH"
  ) {
    const idText = path
      .replace("/api/requests/", "")
      .replace("/review", "");

    if (!/^\d+$/.test(idText)) {
      return response(
        {
          success: false,
          message: "Invalid request ID"
        },
        400
      );
    }

    const requestId = Number(idText);

    const body = await request.json();

    const decision = String(
      body.status || ""
    ).toUpperCase();

    if (!["APPROVED", "REJECTED"].includes(decision)) {
      return response(
        {
          success: false,
          message:
            "status must be APPROVED or REJECTED"
        },
        400
      );
    }

    const existing = await getRequest(
      env.DB,
      requestId
    );

    if (!existing) {
      return response(
        {
          success: false,
          message: "Request not found"
        },
        404
      );
    }

    if (existing.status !== "PENDING") {
      return response(
        {
          success: false,
          message:
            "Only PENDING requests can be reviewed"
        },
        409
      );
    }

    const reviewedAt = new Date().toISOString();

    /*
     * REJECT
     */
    if (decision === "REJECTED") {
      const rejectionReason =
        body.rejection_reason == null
          ? null
          : String(body.rejection_reason).trim();

      await env.DB.batch([
        env.DB
          .prepare(`
            UPDATE requests
            SET
              status = 'REJECTED',
              reviewed_by = ?,
              reviewed_at = ?,
              rejection_reason = ?
            WHERE id = ?
            AND status = 'PENDING'
          `)
          .bind(
            admin.id,
            reviewedAt,
            rejectionReason,
            requestId
          ),

        env.DB
          .prepare(`
            INSERT INTO activity_history (
              equipment_id,
              action,
              request_id,
              performed_by
            )
            VALUES (?, 'REJECT_REQUEST', ?, ?)
          `)
          .bind(
            existing.equipment_id,
            requestId,
            admin.id
          )
      ]);

      return response({
        success: true,
        message: "Request rejected successfully",
        data: await getRequest(env.DB, requestId)
      });
    }

    /*
     * APPROVE ADD
     */
    if (existing.request_type === "ADD") {
      const values = {};

      for (const change of existing.changes) {
        if (
          !change.field_name.includes(".")
        ) {
          values[change.field_name] =
            change.new_value;
        }
      }

      const tagNumber = values.tag_number;
      const equipmentName = values.equipment_name;
      const equipmentType = values.equipment_type;

      if (
        !tagNumber ||
        !equipmentName ||
        !equipmentType
      ) {
        return response(
          {
            success: false,
            message:
              "Request does not contain required equipment data"
          },
          400
        );
      }

      const existingTag = await env.DB
        .prepare(`
          SELECT id
          FROM equipment
          WHERE tag_number = ?
        `)
        .bind(tagNumber)
        .first();

      if (existingTag) {
        return response(
          {
            success: false,
            message:
              "Cannot approve: tag number already exists"
          },
          409
        );
      }

      const electrical = {};

      const additional = {};

      for (const change of existing.changes) {
        if (
          change.field_name.startsWith(
            "electrical."
          )
        ) {
          electrical[
            change.field_name.replace(
              "electrical.",
              ""
            )
          ] = change.new_value;
        }

        if (
          change.field_name.startsWith(
            "additional."
          )
        ) {
          additional[
            change.field_name.replace(
              "additional.",
              ""
            )
          ] = change.new_value;
        }
      }

      await env.DB.batch([
        env.DB
          .prepare(`
            INSERT INTO equipment (
              tag_number,
              equipment_name,
              equipment_type,
              mcc,
              feeder,
              location_reference,
              section,
              area,
              building,
              exact_location,
              location_note,
              status,
              created_by,
              updated_by
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `)
          .bind(
            tagNumber,
            equipmentName,
            equipmentType,
            values.mcc ?? null,
            values.feeder ?? null,
            values.location_reference ?? null,
            values.section ?? null,
            values.area ?? null,
            values.building ?? null,
            values.exact_location ?? null,
            values.location_note ?? null,
            values.status || "ACTIVE",
            admin.id,
            admin.id
          ),

        env.DB
          .prepare(`
            INSERT INTO equipment_electrical (
              equipment_id,
              voltage,
              power_kw,
              hp,
              current,
              ampere,
              grease,
              frequency,
              rpm,
              phase
            )
            SELECT
              id, ?, ?, ?, ?, ?, ?, ?, ?, ?
            FROM equipment
            WHERE tag_number = ?
          `)
          .bind(
            electrical.voltage ?? null,
            electrical.power_kw ?? null,
            electrical.hp ?? null,
            electrical.current ?? null,
            electrical.ampere ?? null,
            electrical.grease ?? null,
            electrical.frequency ?? null,
            electrical.rpm ?? null,
            electrical.phase ?? null,
            tagNumber
          ),

        env.DB
          .prepare(`
            INSERT INTO equipment_additional (
              equipment_id,
              note,
              last_maintenance
            )
            SELECT
              id, ?, ?
            FROM equipment
            WHERE tag_number = ?
          `)
          .bind(
            additional.note ?? null,
            additional.last_maintenance ?? null,
            tagNumber
          ),

        env.DB
          .prepare(`
            INSERT INTO activity_history (
              equipment_id,
              action,
              request_id,
              performed_by
            )
            SELECT
              id,
              'CREATE',
              ?,
              ?
            FROM equipment
            WHERE tag_number = ?
          `)
          .bind(
            requestId,
            admin.id,
            tagNumber
          ),

        env.DB
          .prepare(`
            UPDATE requests
            SET
              status = 'APPROVED',
              equipment_id = (
                SELECT id
                FROM equipment
                WHERE tag_number = ?
              ),
              reviewed_by = ?,
              reviewed_at = ?
            WHERE id = ?
            AND status = 'PENDING'
          `)
          .bind(
            tagNumber,
            admin.id,
            reviewedAt,
            requestId
          ),

        env.DB
          .prepare(`
            INSERT INTO activity_history (
              equipment_id,
              action,
              request_id,
              performed_by
            )
            SELECT
              id,
              'APPROVE_REQUEST',
              ?,
              ?
            FROM equipment
            WHERE tag_number = ?
          `)
          .bind(
            requestId,
            admin.id,
            tagNumber
          )
      ]);

      return response({
        success: true,
        message: "ADD request approved successfully",
        data: await getRequest(
          env.DB,
          requestId
        )
      });
    }

    /*
     * APPROVE EDIT
     */
    * APPROVE EDIT
     */
    if (existing.request_type === "EDIT") {
      const equipmentId = existing.equipment_id;

      const equipment = await getEquipmentSnapshot(
        env.DB,
        equipmentId
      );

      if (!equipment) {
        return response(
          {
            success: false,
            message:
              "Equipment linked to this request no longer exists"
          },
          404
        );
      }

      const equipmentUpdates = [];
      const equipmentValues = [];

      const electrical = {
        voltage: equipment.voltage,
        power_kw: equipment.power_kw,
        hp: equipment.hp,
        current: equipment.current,
        ampere: equipment.ampere,
        grease: equipment.grease,
        frequency: equipment.frequency,
        rpm: equipment.rpm,
        phase: equipment.phase
      };

      const additional = {
        note: equipment.additional_note,
        last_maintenance:
          equipment.last_maintenance
      };

      for (const change of existing.changes) {
        if (
          EQUIPMENT_FIELDS.includes(
            change.field_name
          )
        ) {
          equipmentUpdates.push(
            `${change.field_name} = ?`
          );

          equipmentValues.push(
            change.new_value
          );
        }

        if (
          change.field_name.startsWith(
            "electrical."
          )
        ) {
          const field =
            change.field_name.replace(
              "electrical.",
              ""
            );

          if (
            ELECTRICAL_FIELDS.includes(field)
          ) {
            electrical[field] =
              change.new_value;
          }
        }

        if (
          change.field_name.startsWith(
            "additional."
          )
        ) {
          const field =
            change.field_name.replace(
              "additional.",
              ""
            );

          if (
            ADDITIONAL_FIELDS.includes(field)
          ) {
            additional[field] =
              change.new_value;
          }
        }
      }

      const statements = [];

      if (equipmentUpdates.length) {
        equipmentUpdates.push(
          "updated_at = CURRENT_TIMESTAMP"
        );

        equipmentUpdates.push(
          "updated_by = ?"
        );

        equipmentValues.push(admin.id);
        equipmentValues.push(equipmentId);

        statements.push(
          env.DB
            .prepare(`
              UPDATE equipment
              SET ${equipmentUpdates.join(", ")}
              WHERE id = ?
            `)
            .bind(...equipmentValues)
        );
      }

      const hasElectricalChanges =
        existing.changes.some((change) =>
          change.field_name.startsWith(
            "electrical."
          )
        );

      if (hasElectricalChanges) {
        statements.push(
          env.DB
            .prepare(`
              INSERT INTO equipment_electrical (
                equipment_id,
                voltage,
                power_kw,
                hp,
                current,
                ampere,
                grease,
                frequency,
                rpm,
                phase
              )
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
              ON CONFLICT(equipment_id)
              DO UPDATE SET
                voltage = excluded.voltage,
                power_kw = excluded.power_kw,
                hp = excluded.hp,
                current = excluded.current,
                ampere = excluded.ampere,
                grease = excluded.grease,
                frequency = excluded.frequency,
                rpm = excluded.rpm,
                phase = excluded.phase,
                updated_at = CURRENT_TIMESTAMP
            `)
            .bind(
              equipmentId,
              electrical.voltage ?? null,
              electrical.power_kw ?? null,
              electrical.hp ?? null,
              electrical.current ?? null,
              electrical.ampere ?? null,
              electrical.grease ?? null,
              electrical.frequency ?? null,
              electrical.rpm ?? null,
              electrical.phase ?? null
            )
        );
      }

      const hasAdditionalChanges =
        existing.changes.some((change) =>
          change.field_name.startsWith(
            "additional."
          )
        );

      if (hasAdditionalChanges) {
        statements.push(
          env.DB
            .prepare(`
              INSERT INTO equipment_additional (
                equipment_id,
                note,
                last_maintenance
              )
              VALUES (?, ?, ?)
              ON CONFLICT(equipment_id)
              DO UPDATE SET
                note = excluded.note,
                last_maintenance =
                  excluded.last_maintenance,
                updated_at = CURRENT_TIMESTAMP
            `)
            .bind(
              equipmentId,
              additional.note ?? null,
              additional.last_maintenance ?? null
            )
        );
      }

      for (const change of existing.changes) {
        statements.push(
          env.DB
            .prepare(`
              INSERT INTO activity_history (
                equipment_id,
                action,
                field_name,
                old_value,
                new_value,
                performed_by,
                request_id
              )
              VALUES (?, 'UPDATE', ?, ?, ?, ?, ?)
            `)
            .bind(
              equipmentId,
              change.field_name,
              change.old_value,
              change.new_value,
              admin.id,
              requestId
            )
        );
      }

      statements.push(
        env.DB
          .prepare(`
            UPDATE requests
            SET
              status = 'APPROVED',
              reviewed_by = ?,
              reviewed_at = ?
            WHERE id = ?
            AND status = 'PENDING'
          `)
          .bind(
            admin.id,
            reviewedAt,
            requestId
          )
      );

      statements.push(
        env.DB
          .prepare(`
            INSERT INTO activity_history (
              equipment_id,
              action,
              request_id,
              performed_by
            )
            VALUES (?, 'APPROVE_REQUEST', ?, ?)
          `)
          .bind(
            equipmentId,
            requestId,
            admin.id
          )
      );

      try {
        await env.DB.batch(statements);
      } catch (error) {
        if (error.message?.includes("UNIQUE")) {
          return response(
            {
              success: false,
              message:
                "Cannot approve: tag number already exists"
            },
            409
          );
        }

        throw error;
      }

      return response({
        success: true,
        message: "EDIT request approved successfully",
        data: await getRequest(
          env.DB,
          requestId
        )
      });
    }
  }

  /*
   * DELETE /api/requests/:id
   * Admin only.
   */
  if (
    path.startsWith("/api/requests/") &&
    method === "DELETE"
  ) {
    const identifier = path.replace(
      "/api/requests/",
      ""
    );

    if (!/^\d+$/.test(identifier)) {
      return response(
        {
          success: false,
          message: "Invalid request ID"
        },
        400
      );
    }

    const requestId = Number(identifier);

    const existing = await getRequest(
      env.DB,
      requestId
    );

    if (!existing) {
      return response(
        {
          success: false,
          message: "Request not found"
        },
        404
      );
    }

    if (existing.status === "PENDING") {
      return response(
        {
          success: false,
          message:
            "Pending request cannot be deleted"
        },
        409
      );
    }

    await env.DB
      .prepare(`
        DELETE FROM requests
        WHERE id = ?
      `)
      .bind(requestId)
      .run();

    return response({
      success: true,
      message: "Request deleted successfully"
    });
  }

  return response(
    {
      success: false,
      message: "Request endpoint not found"
    },
    404
  );
          }
    
