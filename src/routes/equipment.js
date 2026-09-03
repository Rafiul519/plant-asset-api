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

async function getEquipment(db, id) {
  return await db
    .prepare(`
      SELECT
        e.*,

        ee.id AS electrical_id,
        ee.voltage,
        ee.power_kw,
        ee.hp,
        ee.current,
        ee.ampere,
        ee.grease,
        ee.frequency,
        ee.rpm,
        ee.phase,

        ea.id AS additional_id,
        ea.note AS additional_note,
        ea.last_maintenance

      FROM equipment e

      LEFT JOIN equipment_electrical ee
        ON ee.equipment_id = e.id

      LEFT JOIN equipment_additional ea
        ON ea.equipment_id = e.id

      WHERE e.id = ?
    `)
    .bind(id)
    .first();
}

function cleanValue(value) {
  if (value === undefined) return null;
  return value;
}

export default async function equipmentRoutes(request, env) {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method;
  const db = env.DB;

  /*
   * GET /api/equipment/search?q=
   */
  if (path === "/api/equipment/search" && method === "GET") {
    const q = (url.searchParams.get("q") || "").trim();

    if (!q) {
      return response({
        success: true,
        data: []
      });
    }

    const search = `%${q}%`;

    const result = await db
      .prepare(`
        SELECT
          id,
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
          created_at,
          updated_at
        FROM equipment
        WHERE
          tag_number LIKE ?
          OR equipment_name LIKE ?
          OR equipment_type LIKE ?
          OR mcc LIKE ?
          OR feeder LIKE ?
          OR location_reference LIKE ?
          OR section LIKE ?
          OR area LIKE ?
          OR building LIKE ?
          OR exact_location LIKE ?
        ORDER BY
          CASE
            WHEN tag_number = ? THEN 0
            WHEN tag_number LIKE ? THEN 1
            ELSE 2
          END,
          id DESC
        LIMIT 100
      `)
      .bind(
        search,
        search,
        search,
        search,
        search,
        search,
        search,
        search,
        search,
        search,
        q,
        `${q}%`
      )
      .all();

    return response({
      success: true,
      data: result.results || []
    });
  }

  /*
   * GET /api/equipment
   */
  if (path === "/api/equipment" && method === "GET") {
    const q = (url.searchParams.get("q") || "").trim();
    const status = (url.searchParams.get("status") || "").trim();

    let page = Number(url.searchParams.get("page") || 1);
    let limit = Number(url.searchParams.get("limit") || 50);

    if (!Number.isInteger(page) || page < 1) page = 1;
    if (!Number.isInteger(limit) || limit < 1) limit = 50;

    limit = Math.min(limit, 200);

    const offset = (page - 1) * limit;

    const conditions = [];
    const values = [];

    if (q) {
      const search = `%${q}%`;

      conditions.push(`
        (
          tag_number LIKE ?
          OR equipment_name LIKE ?
          OR equipment_type LIKE ?
          OR mcc LIKE ?
          OR feeder LIKE ?
          OR location_reference LIKE ?
          OR section LIKE ?
          OR area LIKE ?
          OR building LIKE ?
          OR exact_location LIKE ?
        )
      `);

      values.push(
        search,
        search,
        search,
        search,
        search,
        search,
        search,
        search,
        search,
        search
      );
    }

    if (status) {
      conditions.push("status = ?");
      values.push(status);
    }

    const where = conditions.length
      ? `WHERE ${conditions.join(" AND ")}`
      : "";

    const countResult = await db
      .prepare(`
        SELECT COUNT(*) AS total
        FROM equipment
        ${where}
      `)
      .bind(...values)
      .first();

    const result = await db
      .prepare(`
        SELECT *
        FROM equipment
        ${where}
        ORDER BY id DESC
        LIMIT ? OFFSET ?
      `)
      .bind(...values, limit, offset)
      .all();

    const total = Number(countResult?.total || 0);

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
   * POST /api/equipment
   * Admin only
   */
  if (path === "/api/equipment" && method === "POST") {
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

    const body = await request.json();

    const tagNumber = String(body.tag_number || "").trim();
    const equipmentName = String(body.equipment_name || "").trim();
    const equipmentType = String(body.equipment_type || "").trim();

    if (!tagNumber || !equipmentName || !equipmentType) {
      return response(
        {
          success: false,
          message:
            "tag_number, equipment_name and equipment_type are required"
        },
        400
      );
    }

    const status = body.status || "ACTIVE";

    try {
      await db.batch([
        db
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
            cleanValue(body.mcc),
            cleanValue(body.feeder),
            cleanValue(body.location_reference),
            cleanValue(body.section),
            cleanValue(body.area),
            cleanValue(body.building),
            cleanValue(body.exact_location),
            cleanValue(body.location_note),
            status,
            admin.id,
            admin.id
          ),

        db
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
            AND NOT EXISTS (
              SELECT 1
              FROM equipment_electrical
              WHERE equipment_id = equipment.id
            )
          `)
          .bind(
            cleanValue(body.voltage),
            cleanValue(body.power_kw),
            cleanValue(body.hp),
            cleanValue(body.current),
            cleanValue(body.ampere),
            cleanValue(body.grease),
            cleanValue(body.frequency),
            cleanValue(body.rpm),
            cleanValue(body.phase),
            tagNumber
          ),

        db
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
            AND NOT EXISTS (
              SELECT 1
              FROM equipment_additional
              WHERE equipment_id = equipment.id
            )
          `)
          .bind(
            cleanValue(body.note),
            cleanValue(body.last_maintenance),
            tagNumber
          ),

        db
          .prepare(`
            INSERT INTO activity_history (
              equipment_id,
              action,
              old_value,
              new_value,
              performed_by
            )
            SELECT
              id,
              'CREATE',
              NULL,
              ?,
              ?
            FROM equipment
            WHERE tag_number = ?
          `)
          .bind(
            JSON.stringify({
              tag_number: tagNumber,
              equipment_name: equipmentName,
              equipment_type: equipmentType
            }),
            admin.id,
            tagNumber
          )
      ]);

      const created = await db
        .prepare(`
          SELECT id
          FROM equipment
          WHERE tag_number = ?
        `)
        .bind(tagNumber)
        .first();

      return response(
        {
          success: true,
          message: "Equipment created successfully",
          data: await getEquipment(db, created.id)
        },
        201
      );
    } catch (error) {
      if (error.message?.includes("UNIQUE")) {
        return response(
          {
            success: false,
            message: "Tag number already exists"
          },
          409
        );
      }

      throw error;
    }
  }

  /*
   * GET /api/equipment/:tagNumber OR :id
   */
  if (
    path.startsWith("/api/equipment/") &&
    method === "GET"
  ) {
    const identifier = decodeURIComponent(
      path.replace("/api/equipment/", "")
    );

    if (!identifier) {
      return response(
        {
          success: false,
          message: "Equipment identifier required"
        },
        400
      );
    }

    let equipment;

    if (/^\d+$/.test(identifier)) {
      equipment = await db
        .prepare("SELECT id FROM equipment WHERE id = ?")
        .bind(Number(identifier))
        .first();
    } else {
      equipment = await db
        .prepare("SELECT id FROM equipment WHERE tag_number = ?")
        .bind(identifier)
        .first();
    }

    if (!equipment) {
      return response(
        {
          success: false,
          message: "Equipment not found"
        },
        404
      );
    }

    return response({
      success: true,
      data: await getEquipment(db, equipment.id)
    });
  }

  /*
   * PATCH /api/equipment/:id
   * Admin only
   */
  if (
    path.startsWith("/api/equipment/") &&
    method === "PATCH"
  ) {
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

    const identifier = decodeURIComponent(
      path.replace("/api/equipment/", "")
    );

    if (!/^\d+$/.test(identifier)) {
      return response(
        {
          success: false,
          message: "Numeric equipment ID required"
        },
        400
      );
    }

    const equipmentId = Number(identifier);

    const current = await getEquipment(db, equipmentId);

    if (!current) {
      return response(
        {
          success: false,
          message: "Equipment not found"
        },
        404
      );
    }

    const body = await request.json();

    const changes = [];

    for (const field of EQUIPMENT_FIELDS) {
      if (Object.prototype.hasOwnProperty.call(body, field)) {
        let newValue = body[field];

        if (
          field === "tag_number" ||
          field === "equipment_name" ||
          field === "equipment_type"
        ) {
          newValue = String(newValue || "").trim();

          if (!newValue) {
            return response(
              {
                success: false,
                message: `${field} cannot be empty`
              },
              400
            );
          }
        }

        const oldValue = current[field];

        if (String(oldValue ?? "") !== String(newValue ?? "")) {
          changes.push({
            table: "equipment",
            field,
            oldValue,
            newValue
          });
        }
      }
    }

    for (const field of ELECTRICAL_FIELDS) {
      if (Object.prototype.hasOwnProperty.call(body, field)) {
        const oldValue = current[field];

        if (String(oldValue ?? "") !== String(body[field] ?? "")) {
          changes.push({
            table: "equipment_electrical",
            field,
            oldValue,
            newValue: body[field]
          });
        }
      }
    }

    if (
      Object.prototype.hasOwnProperty.call(body, "note")
    ) {
      const oldValue = current.additional_note;

      if (String(oldValue ?? "") !== String(body.note ?? "")) {
        changes.push({
          table: "equipment_additional",
          field: "note",
          oldValue,
          newValue: body.note
        });
      }
    }

    if (
      Object.prototype.hasOwnProperty.call(body, "last_maintenance")
    ) {
      const oldValue = current.last_maintenance;

      if (
        String(oldValue ?? "") !==
        String(body.last_maintenance ?? "")
      ) {
        changes.push({
          table: "equipment_additional",
          field: "last_maintenance",
          oldValue,
          newValue: body.last_maintenance
        });
      }
    }

    if (changes.length === 0) {
      return response({
        success: true,
        message: "No changes detected",
        data: current
      });
    }

    const statements = [];

    const equipmentChanges = changes.filter(
      (change) => change.table === "equipment"
    );

    if (equipmentChanges.length) {
      const setParts = [];
      const values = [];

      for (const change of equipmentChanges) {
        setParts.push(`${change.field} = ?`);
        values.push(change.newValue);
      }

      setParts.push("updated_at = CURRENT_TIMESTAMP");
      setParts.push("updated_by = ?");

      values.push(admin.id);
      values.push(equipmentId);

      statements.push(
        db
          .prepare(`
            UPDATE equipment
            SET ${setParts.join(", ")}
            WHERE id = ?
          `)
          .bind(...values)
      );
    }

    const electricalChanges = changes.filter(
      (change) => change.table === "equipment_electrical"
    );

    if (electricalChanges.length) {
      const fields = {
        voltage: current.voltage,
        power_kw: current.power_kw,
        hp: current.hp,
        current: current.current,
        ampere: current.ampere,
        grease: current.grease,
        frequency: current.frequency,
        rpm: current.rpm,
        phase: current.phase
      };

      for (const change of electricalChanges) {
        fields[change.field] = change.newValue;
      }

      statements.push(
        db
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
            fields.voltage ?? null,
            fields.power_kw ?? null,
            fields.hp ?? null,
            fields.current ?? null,
            fields.ampere ?? null,
            fields.grease ?? null,
            fields.frequency ?? null,
            fields.rpm ?? null,
            fields.phase ?? null
          )
      );
    }

    const additionalChanges = changes.filter(
      (change) => change.table === "equipment_additional"
    );

    if (additionalChanges.length) {
      let note = current.additional_note;
      let lastMaintenance = current.last_maintenance;

      for (const change of additionalChanges) {
        if (change.field === "note") {
          note = change.newValue;
        }

        if (change.field === "last_maintenance") {
          lastMaintenance = change.newValue;
        }
      }

      statements.push(
        db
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
              last_maintenance = excluded.last_maintenance,
              updated_at = CURRENT_TIMESTAMP
          `)
          .bind(
            equipmentId,
            note ?? null,
            lastMaintenance ?? null
          )
      );
    }

    for (const change of changes) {
      statements.push(
        db
          .prepare(`
            INSERT INTO activity_history (
              equipment_id,
              action,
              field_name,
              old_value,
              new_value,
              performed_by
            )
            VALUES (?, 'UPDATE', ?, ?, ?, ?)
          `)
          .bind(
            equipmentId,
            change.field,
            change.oldValue == null
              ? null
              : String(change.oldValue),
            change.newValue == null
              ? null
              : String(change.newValue),
            admin.id
          )
      );
    }

    try {
      await db.batch(statements);
    } catch (error) {
      if (error.message?.includes("UNIQUE")) {
        return response(
          {
            success: false,
            message: "Tag number already exists"
          },
          409
        );
      }

      throw error;
    }

    return response({
      success: true,
      message: "Equipment updated successfully",
      data: await getEquipment(db, equipmentId)
    });
  }

  /*
   * DELETE /api/equipment/:id
   * Admin only
   */
  if (
    path.startsWith("/api/equipment/") &&
    method === "DELETE"
  ) {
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

    const identifier = decodeURIComponent(
      path.replace("/api/equipment/", "")
    );

    if (!/^\d+$/.test(identifier)) {
      return response(
        {
          success: false,
          message: "Numeric equipment ID required"
        },
        400
      );
    }

    const equipmentId = Number(identifier);

    const equipment = await getEquipment(db, equipmentId);

    if (!equipment) {
      return response(
        {
          success: false,
          message: "Equipment not found"
        },
        404
      );
    }

    await db.batch([
      db
        .prepare(`
          INSERT INTO activity_history (
            equipment_id,
            action,
            old_value,
            performed_by
          )
          VALUES (?, 'DELETE', ?, ?)
        `)
        .bind(
          equipmentId,
          JSON.stringify(equipment),
          admin.id
        ),

      db
        .prepare(`
          DELETE FROM equipment
          WHERE id = ?
        `)
        .bind(equipmentId)
    ]);

    return response({
      success: true,  if (url.pathname.startsWith(prefix)) {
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
