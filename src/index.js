import {
    hashPassword,
    verifyPassword,
    createSession,
    verifySession,
    sessionCookie,
    clearSessionCookie
} from "./auth.js";


const ALLOWED_EQUIPMENT_FIELDS = [
    "tag_number",
    "equipment_name",
    "equipment_type",
    "status",
    "feeder",
    "mcc",
    "load_center",
    "section",
    "area",
    "building",
    "exact_location",
    "location_note",
    "voltage",
    "power",
    "hp",
    "current",
    "ampere",
    "grease",
    "frequency",
    "rpm",
    "phase",
    "additional_note",
    "last_maintenance"
];


const SECTION_FIELDS = {
    "power-location": [
        "feeder",
        "mcc",
        "load_center"
    ],

    "powerLocation": [
        "feeder",
        "mcc",
        "load_center"
    ],

    "power_location": [
        "feeder",
        "mcc",
        "load_center"
    ],

    "site-location": [
        "section",
        "area",
        "building",
        "exact_location",
        "location_note"
    ],

    "siteLocation": [
        "section",
        "area",
        "building",
        "exact_location",
        "location_note"
    ],

    "site_location": [
        "section",
        "area",
        "building",
        "exact_location",
        "location_note"
    ],

    "electrical": [
        "voltage",
        "power",
        "hp",
        "current",
        "ampere",
        "grease",
        "frequency",
        "rpm",
        "phase"
    ],

    "electrical-details": [
        "voltage",
        "power",
        "hp",
        "current",
        "ampere",
        "grease",
        "frequency",
        "rpm",
        "phase"
    ],

    "electricalDetails": [
        "voltage",
        "power",
        "hp",
        "current",
        "ampere",
        "grease",
        "frequency",
        "rpm",
        "phase"
    ],

    "electrical_details": [
        "voltage",
        "power",
        "hp",
        "current",
        "ampere",
        "grease",
        "frequency",
        "rpm",
        "phase"
    ],

    "additional": [
        "additional_note",
        "last_maintenance"
    ],

    "additional-information": [
        "additional_note",
        "last_maintenance"
    ],

    "additionalInformation": [
        "additional_note",
        "last_maintenance"
    ],

    "additional_information": [
        "additional_note",
        "last_maintenance"
    ]
};


export default {
    async fetch(request, env) {

        const url = new URL(request.url);
        const method = request.method;
        const path = url.pathname;

        const cors = corsHeaders(request);

        if (method === "OPTIONS") {

            return new Response(null, {
                status: 204,
                headers: cors
            });

        }


        try {

            if (
                path === "/api/health" &&
                method === "GET"
            ) {
                return await healthCheck(
                    env,
                    cors
                );
            }


            if (
                path === "/api/auth/login" &&
                method === "POST"
            ) {
                return await adminLogin(
                    request,
                    env,
                    cors
                );
            }


            if (
                path === "/api/auth/me" &&
                method === "GET"
            ) {
                return await getCurrentAdmin(
                    request,
                    env,
                    cors
                );
            }


            if (
                path === "/api/auth/logout" &&
                method === "POST"
            ) {
                return await adminLogout(
                    request,
                    env,
                    cors
                );
            }


            if (
                path === "/api/equipment/search" &&
                method === "GET"
            ) {
                return await searchEquipment(
                    request,
                    env,
                    cors
                );
            }


            const equipmentMatch =
                path.match(
                    /^\/api\/equipment\/(\d+)$/
                );


            if (
                equipmentMatch &&
                method === "GET"
            ) {

                return await getEquipment(
                    equipmentMatch[1],
                    env,
                    cors
                );

            }


            if (
                path === "/api/requests/equipment" &&
                method === "POST"
            ) {

                return await createEquipmentRequest(
                    request,
                    env,
                    cors
                );

            }


            if (
                path === "/api/requests/edit" &&
                method === "POST"
            ) {

                return await createEditRequest(
                    request,
                    env,
                    cors
                );

            }


            if (
                path === "/api/admin/equipment" &&
                method === "GET"
            ) {

                return await adminGetEquipment(
                    request,
                    env,
                    cors
                );

            }


            if (
                path === "/api/admin/equipment" &&
                method === "POST"
            ) {

                return await adminAddEquipment(
                    request,
                    env,
                    cors
                );

            }


            const adminEquipmentMatch =
                path.match(
                    /^\/api\/admin\/equipment\/(\d+)$/
                );


            if (
                adminEquipmentMatch &&
                method === "PUT"
            ) {

                return await adminUpdateEquipment(
                    request,
                    env,
                    adminEquipmentMatch[1],
                    cors
                );

            }


            if (
                adminEquipmentMatch &&
                method === "DELETE"
            ) {

                return await adminDeleteEquipment(
                    request,
                    env,
                    adminEquipmentMatch[1],
                    cors
                );

            }


            if (
                path === "/api/admin/requests" &&
                method === "GET"
            ) {

                return await adminGetRequests(
                    request,
                    env,
                    cors
                );

            }


            const approveMatch =
                path.match(
                    /^\/api\/admin\/requests\/(\d+)\/approve$/
                );


            if (
                approveMatch &&
                method === "POST"
            ) {

                return await adminApproveRequest(
                    request,
                    env,
                    approveMatch[1],
                    cors
                );

            }


            const rejectMatch =
                path.match(
                    /^\/api\/admin\/requests\/(\d+)\/reject$/
                );


            if (
                rejectMatch &&
                method === "POST"
            ) {

                return await adminRejectRequest(
                    request,
                    env,
                    rejectMatch[1],
                    cors
                );

            }


            if (
                path === "/api/admin/admins" &&
                method === "POST"
            ) {

                return await createNewAdmin(
                    request,
                    env,
                    cors
                );

            }


            if (
                path === "/api/admin/password" &&
                method === "POST"
            ) {

                return await changeAdminPassword(
                    request,
                    env,
                    cors
                );

            }


            return jsonResponse(
                {
                    success: false,
                    error: "API endpoint not found"
                },
                404,
                cors
            );


        } catch (error) {

            console.error(error);

            return jsonResponse(
                {
                    success: false,
                    error: "Internal server error"
                },
                500,
                cors
            );

        }

    }
};


/* ========================================
   CORS
======================================== */

function corsHeaders(request) {

    const origin =
        request.headers.get("Origin");

    const headers = {
        "Access-Control-Allow-Origin":
            origin || "*",

        "Access-Control-Allow-Methods":
            "GET, POST, PUT, DELETE, OPTIONS",

        "Access-Control-Allow-Headers":
            "Content-Type, Authorization",

        "Access-Control-Allow-Credentials":
            "true",

        "Vary": "Origin",

        "Content-Type":
            "application/json"
    };

    return headers;
}


/* ========================================
   RESPONSE
======================================== */

function jsonResponse(
    data,
    status = 200,
    headers = {}
) {

    return new Response(
        JSON.stringify(data),
        {
            status,
            headers
        }
    );

}


/* ========================================
   JSON BODY
======================================== */

async function readJson(request) {

    try {

        return await request.json();

    } catch {

        throw new Error(
            "Invalid JSON request body"
        );

    }

}


/* ========================================
   HEALTH
======================================== */

async function healthCheck(
    env,
    cors
) {

    const result =
        await env.DB
            .prepare(
                "SELECT 1 AS ok"
            )
            .first();


    if (
        !result ||
        result.ok !== 1
    ) {

        return jsonResponse(
            {
                success: false,
                error:
                    "Database connection failed"
            },
            500,
            cors
        );

    }


    return jsonResponse(
        {
            success: true,
            message:
                "PLANT ASSET HUB API is running",
            database:
                "connected"
        },
        200,
        cors
    );

}


/* ========================================
   AUTH LOGIN
======================================== */

async function adminLogin(
    request,
    env,
    cors
) {

    const body =
        await readJson(request);


    const username =
        cleanString(
            body.username
        );

    const password =
        typeof body.password === "string"
            ? body.password
            : "";


    if (!username || !password) {

        return jsonResponse(
            {
                success: false,
                error:
                    "Username and password are required."
            },
            400,
            cors
        );

    }


    const admin =
        await env.DB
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
                error:
                    "Invalid username or password."
            },
            401,
            cors
        );

    }


    const valid =
        await verifyPassword(
            password,
            admin.password_hash
        );


    if (!valid) {

        return jsonResponse(
            {
                success: false,
                error:
                    "Invalid username or password."
            },
            401,
            cors
        );

    }


    const token =
        await createSession(
            {
                id: admin.id,
                username: admin.username
            },
            env
        );


    await env.DB
        .prepare(`
            UPDATE admins
            SET
                last_login_at =
                    CURRENT_TIMESTAMP,
                updated_at =
                    CURRENT_TIMESTAMP
            WHERE id = ?1
        `)
        .bind(admin.id)
        .run();


    return new Response(
        JSON.stringify({
            success: true,
            message:
                "Login successful.",
            admin: {
                id: admin.id,
                username: admin.username
            }
        }),
        {
            status: 200,
            headers: {
                ...cors,
                "Set-Cookie":
                    sessionCookie(token)
            }
        }
    );

}


/* ========================================
   CURRENT ADMIN
======================================== */

async function getCurrentAdmin(
    request,
    env,
    cors
) {

    const admin =
        await requireAdmin(
            request,
            env
        );


    if (!admin) {

        return jsonResponse(
            {
                success: false,
                error:
                    "Authentication required."
            },
            401,
            cors
        );

    }


    return jsonResponse(
        {
            success: true,
            admin: {
                id: admin.id,
                username: admin.username
            }
        },
        200,
        cors
    );

}


/* ========================================
   LOGOUT
======================================== */

async function adminLogout(
    request,
    env,
    cors
) {

    return new Response(
        JSON.stringify({
            success: true,
            message:
                "Logged out successfully."
        }),
        {
            status: 200,
            headers: {
                ...cors,
                "Set-Cookie":
                    clearSessionCookie()
            }
        }
    );

}


/* ========================================
   PUBLIC SEARCH
======================================== */

async function searchEquipment(
    request,
    env,
    cors
) {

    const url =
        new URL(request.url);

    const query =
        cleanString(
            url.searchParams.get("q")
        );


    if (!query) {

        return jsonResponse(
            {
                success: true,
                count: 0,
                results: []
            },
            200,
            cors
        );

    }


    const search =
        `%${query}%`;


    const result =
        await env.DB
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
                        WHEN LOWER(tag_number) =
                            LOWER(?2)
                        THEN 1

                        WHEN LOWER(tag_number) LIKE
                            LOWER(?2) || '%'
                        THEN 2

                        WHEN LOWER(equipment_name) LIKE
                            LOWER(?2) || '%'
                        THEN 3

                        ELSE 4
                    END,
                    equipment_name ASC
                LIMIT 10
            `)
            .bind(
                search,
                query
            )
            .all();


    return jsonResponse(
        {
            success: true,
            count:
                result.results.length,
            results:
                result.results
        },
        200,
        cors
    );

}


/* ========================================
   GET EQUIPMENT
======================================== */

async function getEquipment(
    id,
    env,
    cors
) {

    const equipment =
        await env.DB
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
                error:
                    "Equipment not found"
            },
            404,
            cors
        );

    }


    return jsonResponse(
        {
            success: true,
            equipment
        },
        200,
        cors
    );

}


/* ========================================
   PUBLIC ADD EQUIPMENT REQUEST
======================================== */
async function createEquipmentRequest(
    request,
    env,
    cors
) {

    const body =
        await readJson(request);


    const data =
        normalizeEquipmentData(
            body
        );


    if (!data.tag_number) {

        return jsonResponse(
            {
                success: false,
                error:
                    "Tag number is required."
            },
            400,
            cors
        );

    }


    if (!data.equipment_name) {

        return jsonResponse(
            {
                success: false,
                error:
                    "Equipment name is required."
            },
            400,
            cors
        );

    }


    const existing =
        await env.DB
            .prepare(`
                SELECT id
                FROM equipment
                WHERE LOWER(tag_number) =
                    LOWER(?1)
                LIMIT 1
            `)
            .bind(data.tag_number)
            .first();


    if (existing) {

        return jsonResponse(
            {
                success: false,
                error:
                    "An equipment with this tag number already exists."
            },
            409,
            cors
        );

    }


    const requestCode =
        await generateRequestCode(
            env.DB
        );


    const requestResult =
        await env.DB
            .prepare(`
                INSERT INTO requests (
                    request_code,
                    request_type,
                    status,
                    reason
                )
                VALUES (
                    ?1,
                    'ADD_EQUIPMENT',
                    'PENDING',
                    ?2
                )
            `)
            .bind(
                requestCode,
                cleanString(body.reason)
            )
            .run();


    const requestId =
        requestResult.meta.last_row_id;


    const changes =
        ALLOWED_EQUIPMENT_FIELDS
            .map(
                field => ({
                    field_name: field,
                    old_value: null,
                    new_value:
                        data[field]
                })
            )
            .filter(
                change =>
                    hasValue(
                        change.new_value
                    )
            );


    if (changes.length > 0) {

        const statements =
            changes.map(
                change =>
                    env.DB
                        .prepare(`
                            INSERT INTO request_changes (
                                request_id,
                                field_name,
                                old_value,
                                new_value
                            )
                            VALUES (
                                ?1,
                                ?2,
                                ?3,
                                ?4
                            )
                        `)
                        .bind(
                            requestId,
                            change.field_name,
                            change.old_value,
                            change.new_value
                        )
            );


        await env.DB.batch(
            statements
        );

    }


    return jsonResponse(
        {
            success: true,
            message:
                "Equipment request submitted successfully.",
            request_code:
                requestCode,
            request: {
                id: requestId,
                request_code:
                    requestCode,
                status:
                    "PENDING"
            }
        },
        201,
        cors
    );

}


/* ========================================
   PUBLIC EDIT REQUEST
======================================== */

async function createEditRequest(
    request,
    env,
    cors
) {

    const body =
        await readJson(request);


    const equipmentId =
        Number(
            body.equipment_id ??
            body.equipmentId ??
            body.id
        );


    if (
        !Number.isInteger(equipmentId) ||
        equipmentId <= 0
    ) {

        return jsonResponse(
            {
                success: false,
                error:
                    "Valid equipment ID is required."
            },
            400,
            cors
        );

    }


    const equipment =
        await env.DB
            .prepare(`
                SELECT *
                FROM equipment
                WHERE id = ?1
                LIMIT 1
            `)
            .bind(equipmentId)
            .first();


    if (!equipment) {

        return jsonResponse(
            {
                success: false,
                error:
                    "Equipment not found."
            },
            404,
            cors
        );

    }


    const section =
        cleanString(
            body.section ??
            body.requestSection
        );


    let allowedFields =
        ALLOWED_EQUIPMENT_FIELDS;


    if (section) {

        allowedFields =
            SECTION_FIELDS[section];


        if (!allowedFields) {

            return jsonResponse(
                {
                    success: false,
                    error:
                        "Invalid request section."
                },
                400,
                cors
            );

        }

    }


    const changes =
        extractChanges(
            body,
            equipment,
            allowedFields
        );


    if (changes.length === 0) {

        return jsonResponse(
            {
                success: false,
                error:
                    "No changes were submitted."
            },
            400,
            cors
        );

    }


    const requestCode =
        await generateRequestCode(
            env.DB
        );


    const requestResult =
        await env.DB
            .prepare(`
                INSERT INTO requests (
                    request_code,
                    request_type,
                    equipment_id,
                    status,
                    reason
                )
                VALUES (
                    ?1,
                    'EDIT_EQUIPMENT',
                    ?2,
                    'PENDING',
                    ?3
                )
            `)
            .bind(
                requestCode,
                equipmentId,
                cleanString(body.reason)
            )
            .run();


    const requestId =
        requestResult.meta.last_row_id;


    const statements =
        changes.map(
            change =>
                env.DB
                    .prepare(`
                        INSERT INTO request_changes (
                            request_id,
                            field_name,
                            old_value,
                            new_value
                        )
                        VALUES (
                            ?1,
                            ?2,
                            ?3,
                            ?4
                        )
                    `)
                    .bind(
                        requestId,
                        change.field_name,
                        change.old_value,
                        change.new_value
                    )
        );


    await env.DB.batch(
        statements
    );


    return jsonResponse(
        {
            success: true,
            message:
                "Change request submitted successfully.",
            request_code:
                requestCode,
            request: {
                id: requestId,
                request_code:
                    requestCode,
                status:
                    "PENDING"
            }
        },
        201,
        cors
    );

}


/* ========================================
   ADMIN EQUIPMENT LIST
======================================== */
async function adminGetEquipment(
    request,
    env,
    cors
) {

    const admin =
        await requireAdmin(
            request,
            env
        );


    if (!admin) {

        return unauthorized(
            cors
        );

    }


    const url =
        new URL(request.url);

    const query =
        cleanString(
            url.searchParams.get("q")
        );


    let result;


    if (query) {

        const search =
            `%${query}%`;


        result =
            await env.DB
                .prepare(`
                    SELECT *
                    FROM equipment
                    WHERE
                        tag_number LIKE ?1
                        OR equipment_name LIKE ?1
                        OR equipment_type LIKE ?1
                        OR feeder LIKE ?1
                        OR mcc LIKE ?1
                        OR area LIKE ?1
                        OR building LIKE ?1
                    ORDER BY equipment_name ASC
                    LIMIT 100
                `)
                .bind(search)
                .all();

    } else {

        result =
            await env.DB
                .prepare(`
                    SELECT *
                    FROM equipment
                    ORDER BY id DESC
                    LIMIT 100
                `)
                .all();

    }


    return jsonResponse(
        {
            success: true,
            count:
                result.results.length,
            results:
                result.results
        },
        200,
        cors
    );

}


/* ========================================
   ADMIN ADD EQUIPMENT
======================================== */

async function adminAddEquipment(
    request,
    env,
    cors
) {

    const admin =
        await requireAdmin(
            request,
            env
        );


    if (!admin) {

        return unauthorized(
            cors
        );

    }


    const body =
        await readJson(request);


    const data =
        normalizeEquipmentData(
            body
        );


    if (!data.tag_number) {

        return jsonResponse(
            {
                success: false,
                error:
                    "Tag number is required."
            },
            400,
            cors
        );

    }


    if (!data.equipment_name) {

        return jsonResponse(
            {
                success: false,
                error:
                    "Equipment name is required."
            },
            400,
            cors
        );

    }


    const existing =
        await env.DB
            .prepare(`
                SELECT id
                FROM equipment
                WHERE LOWER(tag_number) =
                    LOWER(?1)
                LIMIT 1
            `)
            .bind(data.tag_number)
            .first();


    if (existing) {

        return jsonResponse(
            {
                success: false,
                error:
                    "Equipment with this tag number already exists."
            },
            409,
            cors
        );

    }


    const columns =
        ALLOWED_EQUIPMENT_FIELDS
            .filter(
                field =>
                    hasValue(data[field]) ||
                    field === "status"
            );


    const values =
        columns.map(
            field =>
                field === "status"
                    ? (
                        hasValue(data[field])
                            ? data[field]
                            : "ACTIVE"
                    )
                    : data[field]
        );


    const placeholders =
        columns.map(
            (_, index) =>
                `?${index + 1}`
        );


    const createdByIndex =
        columns.length + 1;


    const sql = `
        INSERT INTO equipment (
            ${columns.join(", ")},
            created_by,
            updated_by
        )
        VALUES (
            ${placeholders.join(", ")},
            ?${createdByIndex},
            ?${createdByIndex}
        )
    `;


    const result =
        await env.DB
            .prepare(sql)
            .bind(
                ...values,
                admin.id
            )
            .run();


    return jsonResponse(
        {
            success: true,
            message:
                "Equipment added successfully.",
            equipment_id:
                result.meta.last_row_id
        },
        201,
        cors
    );

}


/* ========================================
   ADMIN UPDATE EQUIPMENT
======================================== */

async function adminUpdateEquipment(
    request,
    env,
    id,
    cors
) {

    const admin =
        await requireAdmin(
            request,
            env
        );


    if (!admin) {

        return unauthorized(
            cors
        );

    }


    const equipmentId =
        Number(id);


    const existing =
        await env.DB
            .prepare(`
                SELECT *
                FROM equipment
                WHERE id = ?1
                LIMIT 1
            `)
            .bind(equipmentId)
            .first();


    if (!existing) {

        return jsonResponse(
            {
                success: false,
                error:
                    "Equipment not found."
            },
            404,
            cors
        );

    }


    const body =
        await readJson(request);


    const data =
        normalizeEquipmentData(
            body
        );


    const fields =
        ALLOWED_EQUIPMENT_FIELDS
            .filter(
                field =>
                    Object.prototype.hasOwnProperty.call(
                        body,
                        field
                    )
            );


    if (fields.length === 0) {

        return jsonResponse(
            {
                success: false,
                error:
                    "No equipment fields were provided."
            },
            400,
            cors
        );

    }


    if (
        Object.prototype.hasOwnProperty.call(
            body,
            "tag_number"
        ) &&
        data.tag_number
    ) {

        const duplicate =
            await env.DB
                .prepare(`
                    SELECT id
                    FROM equipment
                    WHERE
                        LOWER(tag_number) =
                            LOWER(?1)
                        AND id != ?2
                    LIMIT 1
                `)
                .bind(
                    data.tag_number,
                    equipmentId
                )
                .first();


        if (duplicate) {

            return jsonResponse(
                {
                    success: false,
                    error:
                        "Another equipment already uses this tag number."
                },
                409,
                cors
            );

        }

    }


    const assignments =
        fields.map(
            (field, index) =>
                `${field} = ?${index + 1}`
        );


    const values =
        fields.map(
            field =>
                data[field]
        );


    const updatedByIndex =
        fields.length + 1;

    const idIndex =
        fields.length + 2;


    const sql = `
        UPDATE equipment
        SET
            ${assignments.join(", ")},
            updated_at = CURRENT_TIMESTAMP,
            updated_by = ?${updatedByIndex}
        WHERE id = ?${idIndex}
    `;


    await env.DB
        .prepare(sql)
        .bind(
            ...values,
            admin.id,
            equipmentId
        )
        .run();


    return jsonResponse(
        {
            success: true,
            message:
                "Equipment updated successfully."
        },
        200,
        cors
    );

}


/* ========================================
   ADMIN DELETE EQUIPMENT
======================================== */

async function adminDeleteEquipment(
    request,
    env,
    id,
    cors
) {

    const admin =
        await requireAdmin(
            request,
            env
        );


    if (!admin) {

        return unauthorized(
            cors
        );

    }


    const equipmentId =
        Number(id);


    const existing =
        await env.DB
            .prepare(`
                SELECT id
                FROM equipment
                WHERE id = ?1
                LIMIT 1
            `)
            .bind(equipmentId)
            .first();


    if (!existing) {

        return jsonResponse(
            {
                success: false,
                error:
                    "Equipment not found."
            },
            404,
            cors
        );

    }


    const pendingRequests =
        await env.DB
            .prepare(`
                SELECT id
                FROM requests
                WHERE
                    equipment_id = ?1
                    AND status = 'PENDING'
                    AND request_type = 'EDIT_EQUIPMENT'
            `)
            .bind(equipmentId)
            .all();


    if (
        pendingRequests.results &&
        pendingRequests.results.length > 0
    ) {

        return jsonResponse(
            {
                success: false,
                error:
                    "Cannot delete equipment while pending edit requests exist."
            },
            409,
            cors
        );

    }


    await env.DB
        .prepare(`
            DELETE FROM equipment
            WHERE id = ?1
        `)
        .bind(equipmentId)
        .run();


    return jsonResponse(
        {
            success: true,
            message:
                "Equipment deleted successfully.",
            deleted_by:
                admin.username
        },
        200,
        cors
    );

}


/* ========================================
   ADMIN REQUEST LIST
======================================== */
