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


            if (
                path === "/api/admin/equipment/export" &&
                method === "GET"
            ) {

                return await adminExportEquipment(
                    request,
                    env,
                    cors
                );

            }


            if (
                path === "/api/admin/equipment/import" &&
                method === "POST"
            ) {

                return await adminImportEquipment(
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
    method === "GET"
) {
    return await getAdminList(
        request,
        env,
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
                "connected",
            secret_configured:
                Boolean(
                    env.ADMIN_SESSION_SECRET
                )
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

    console.log("SESSION TOKEN CREATED:", token);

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
        token: token,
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
    const cookieHeader =
    request.headers.get("Cookie") || "";

console.log(
    "COOKIE HEADER:",
    cookieHeader ? "PRESENT" : "EMPTY"
);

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

    const rawQuery =
        cleanString(
            url.searchParams.get("q")
        );

    if (!rawQuery) {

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

    const query =
        rawQuery
            .toLowerCase()
            .replace(/\s+/g, "");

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
                    REPLACE(
                        LOWER(COALESCE(tag_number, '')),
                        ' ',
                        ''
                    ) LIKE ?1

                    OR REPLACE(
                        LOWER(COALESCE(equipment_name, '')),
                        ' ',
                        ''
                    ) LIKE ?1

                    OR REPLACE(
                        LOWER(COALESCE(equipment_type, '')),
                        ' ',
                        ''
                    ) LIKE ?1

                    OR REPLACE(
                        LOWER(COALESCE(feeder, '')),
                        ' ',
                        ''
                    ) LIKE ?1

                    OR REPLACE(
                        LOWER(COALESCE(mcc, '')),
                        ' ',
                        ''
                    ) LIKE ?1

                    OR REPLACE(
                        LOWER(COALESCE(load_center, '')),
                        ' ',
                        ''
                    ) LIKE ?1

                    OR REPLACE(
                        LOWER(COALESCE(section, '')),
                        ' ',
                        ''
                    ) LIKE ?1

                    OR REPLACE(
                        LOWER(COALESCE(area, '')),
                        ' ',
                        ''
                    ) LIKE ?1

                    OR REPLACE(
                        LOWER(COALESCE(building, '')),
                        ' ',
                        ''
                    ) LIKE ?1

                    OR REPLACE(
                        LOWER(COALESCE(exact_location, '')),
                        ' ',
                        ''
                    ) LIKE ?1

                ORDER BY
                    CASE
                        WHEN REPLACE(
                            LOWER(COALESCE(tag_number, '')),
                            ' ',
                            ''
                        ) = ?2
                        THEN 1

                        WHEN REPLACE(
                            LOWER(COALESCE(tag_number, '')),
                            ' ',
                            ''
                        ) LIKE ?2 || '%'
                        THEN 2

                        WHEN REPLACE(
                            LOWER(COALESCE(equipment_name, '')),
                            ' ',
                            ''
                        ) LIKE ?2 || '%'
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


    // Optional pagination: only used when ?page= is sent.
    // Without it, the original behaviour below is unchanged.
    const pageParam =
        url.searchParams.get("page");


    if (pageParam !== null) {

        let pageSize =
            parseInt(
                url.searchParams.get("page_size"),
                10
            );

        if (
            !Number.isInteger(pageSize) ||
            pageSize < 1
        ) {
            pageSize = 10;
        }

        if (pageSize > 100) {
            pageSize = 100;
        }


        let page =
            parseInt(pageParam, 10);

        if (
            !Number.isInteger(page) ||
            page < 1
        ) {
            page = 1;
        }


        const where =
            query
                ? `WHERE
                        tag_number LIKE ?1
                        OR equipment_name LIKE ?1
                        OR equipment_type LIKE ?1
                        OR feeder LIKE ?1
                        OR mcc LIKE ?1
                        OR area LIKE ?1
                        OR building LIKE ?1`
                : "";

        const order =
            query
                ? "ORDER BY equipment_name ASC, id ASC"
                : "ORDER BY id DESC";


        const countStatement =
            env.DB.prepare(`
                SELECT COUNT(*) AS total
                FROM equipment
                ${where}
            `);

        const countRow =
            query
                ? await countStatement
                    .bind(`%${query}%`)
                    .first()
                : await countStatement.first();


        const total =
            countRow
                ? Number(countRow.total)
                : 0;

        const totalPages =
            Math.max(
                1,
                Math.ceil(total / pageSize)
            );

        if (page > totalPages) {
            page = totalPages;
        }


        // pageSize and offset are validated integers
        const offset =
            (page - 1) * pageSize;

        const listStatement =
            env.DB.prepare(`
                SELECT *
                FROM equipment
                ${where}
                ${order}
                LIMIT ${pageSize}
                OFFSET ${offset}
            `);

        const pageResult =
            query
                ? await listStatement
                    .bind(`%${query}%`)
                    .all()
                : await listStatement.all();


        return jsonResponse(
            {
                success: true,
                count:
                    pageResult.results.length,
                total,
                page,
                page_size: pageSize,
                total_pages: totalPages,
                results:
                    pageResult.results
            },
            200,
            cors
        );

    }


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
async function adminGetRequests(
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


    const status =
        cleanString(
            url.searchParams.get("status")
        ) ||
        "ALL";


    let query = `
        SELECT
            r.id,
            r.request_code,
            r.request_type,
            r.equipment_id,
            r.status,
            r.reason,
            r.submitted_at,
            r.reviewed_at,
            r.reviewed_by,
            r.rejection_reason,

            e.tag_number,
            e.equipment_name,
            e.equipment_type

        FROM requests r

        LEFT JOIN equipment e
            ON e.id = r.equipment_id
    `;


    const bindings = [];


    if (
        status !== "ALL"
    ) {

        query += `
            WHERE r.status = ?1
        `;

        bindings.push(status);

    }


    query += `
        ORDER BY
            CASE
                WHEN r.status = 'PENDING'
                THEN 1
                ELSE 2
            END,
            r.submitted_at DESC
        LIMIT 200
    `;


    const result =
        await env.DB
            .prepare(query)
            .bind(...bindings)
            .all();


    const requests =
        [];


    for (
        const item
        of result.results
    ) {

        const changes =
            await env.DB
                .prepare(`
                    SELECT
                        id,
                        request_id,
                        field_name,
                        old_value,
                        new_value
                    FROM request_changes
                    WHERE request_id = ?1
                    ORDER BY id ASC
                `)
                .bind(item.id)
                .all();


        requests.push({
            ...item,
            changes:
                changes.results
        });

    }


    return jsonResponse(
        {
            success: true,
            count:
                requests.length,
            requests
        },
        200,
        cors
    );

}


/* ========================================
   ADMIN APPROVE REQUEST
======================================== */

async function adminApproveRequest(
    request,
    env,
    requestId,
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


    const id =
        Number(requestId);


    const requestRow =
        await env.DB
            .prepare(`
                SELECT *
                FROM requests
                WHERE id = ?1
                LIMIT 1
            `)
            .bind(id)
            .first();


    if (!requestRow) {

        return jsonResponse(
            {
                success: false,
                error:
                    "Request not found."
            },
            404,
            cors
        );

    }


    if (
        requestRow.status !==
        "PENDING"
    ) {

        return jsonResponse(
            {
                success: false,
                error:
                    "This request has already been reviewed."
            },
            409,
            cors
        );

    }


    const changes =
        await env.DB
            .prepare(`
                SELECT
                    field_name,
                    old_value,
                    new_value
                FROM request_changes
                WHERE request_id = ?1
                ORDER BY id ASC
            `)
            .bind(id)
            .all();


    if (
        requestRow.request_type ===
        "EDIT_EQUIPMENT"
    ) {

        if (!requestRow.equipment_id) {

            return jsonResponse(
                {
                    success: false,
                    error:
                        "Equipment ID is missing from this request."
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
                .bind(
                    requestRow.equipment_id
                )
                .first();


        if (!equipment) {

            return jsonResponse(
                {
                    success: false,
                    error:
                        "Equipment no longer exists."
                },
                404,
                cors
            );

        }


        const validChanges =
            changes.results.filter(
                change =>
                    ALLOWED_EQUIPMENT_FIELDS.includes(
                        change.field_name
                    )
            );


        if (
            validChanges.length === 0
        ) {

            return jsonResponse(
                {
                    success: false,
                    error:
                        "No valid changes found."
                },
                400,
                cors
            );

        }


        const assignments =
            validChanges.map(
                (change, index) =>
                    `${change.field_name} = ?${index + 1}`
            );


        const values =
            validChanges.map(
                change =>
                    change.new_value
            );


        const updatedByIndex =
            values.length + 1;

        const equipmentIdIndex =
            values.length + 2;


        const updateSql = `
            UPDATE equipment
            SET
                ${assignments.join(", ")},
                updated_at = CURRENT_TIMESTAMP,
                updated_by = ?${updatedByIndex}
            WHERE id = ?${equipmentIdIndex}
        `;


        const statements = [
            env.DB
                .prepare(updateSql)
                .bind(
                    ...values,
                    admin.id,
                    requestRow.equipment_id
                ),

            env.DB
                .prepare(`
                    UPDATE requests
                    SET
                        status = 'APPROVED',
                        reviewed_at =
                            CURRENT_TIMESTAMP,
                        reviewed_by = ?1
                    WHERE id = ?2
                `)
                .bind(
                    admin.id,
                    id
                )
        ];


        await env.DB.batch(
            statements
        );


        return jsonResponse(
            {
                success: true,
                message:
                    "Change request approved successfully."
            },
            200,
            cors
        );

    }


    if (
        requestRow.request_type ===
        "ADD_EQUIPMENT"
    ) {

        const data = {};


        for (
            const change
            of changes.results
        ) {

            if (
                ALLOWED_EQUIPMENT_FIELDS.includes(
                    change.field_name
                )
            ) {

                data[change.field_name] =
                    change.new_value;

            }

        }


        data.status =
            data.status ||
            "ACTIVE";


        if (
            !data.tag_number ||
            !data.equipment_name
        ) {

            return jsonResponse(
                {
                    success: false,
                    error:
                        "Required equipment information is missing."
                },
                400,
                cors
            );

        }


        const duplicate =
            await env.DB
                .prepare(`
                    SELECT id
                    FROM equipment
                    WHERE LOWER(tag_number) =
                        LOWER(?1)
                    LIMIT 1
                `)
                .bind(
                    data.tag_number
                )
                .first();


        if (duplicate) {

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


        const requestIdIndex =
            columns.length + 2;


        const insertSql = `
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


        const insertStatement =
            env.DB
                .prepare(insertSql)
                .bind(
                    ...values,
                    admin.id
                );


        const updateRequestStatement =
            env.DB
                .prepare(`
                    UPDATE requests
                    SET
                        status = 'APPROVED',
                        reviewed_at =
                            CURRENT_TIMESTAMP,
                        reviewed_by = ?1
                    WHERE id = ?2
                `)
                .bind(
                    admin.id,
                    id
                );


        await env.DB.batch([
            insertStatement,
            updateRequestStatement
        ]);


        return jsonResponse(
            {
                success: true,
                message:
                    "Equipment request approved successfully."
            },
            200,
            cors
        );

    }


    return jsonResponse(
        {
            success: false,
            error:
                "Unknown request type."
        },
        400,
        cors
    );

}


/* ========================================
   ADMIN REJECT REQUEST
======================================== */
async function adminRejectRequest(
    request,
    env,
    requestId,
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


    const id =
        Number(requestId);


    const requestRow =
        await env.DB
            .prepare(`
                SELECT
                    id,
                    status
                FROM requests
                WHERE id = ?1
                LIMIT 1
            `)
            .bind(id)
            .first();


    if (!requestRow) {

        return jsonResponse(
            {
                success: false,
                error:
                    "Request not found."
            },
            404,
            cors
        );

    }


    if (
        requestRow.status !==
        "PENDING"
    ) {

        return jsonResponse(
            {
                success: false,
                error:
                    "This request has already been reviewed."
            },
            409,
            cors
        );

    }


    let rejectionReason = null;


    try {

        const body =
            await readJson(request);

        rejectionReason =
            cleanString(
                body.reason ??
                body.rejection_reason
            );

    } catch {

        rejectionReason = null;

    }


    await env.DB
        .prepare(`
            UPDATE requests
            SET
                status = 'REJECTED',
                reviewed_at =
                    CURRENT_TIMESTAMP,
                reviewed_by = ?1,
                rejection_reason = ?2
            WHERE id = ?3
        `)
        .bind(
            admin.id,
            rejectionReason,
            id
        )
        .run();


    return jsonResponse(
        {
            success: true,
            message:
                "Request rejected successfully."
        },
        200,
        cors
    );

}
/* ========================================
   ADMIN LIST
======================================== */

async function getAdminList(
    request,
    env,
    cors
) {
    const currentAdmin =
        await requireAdmin(
            request,
            env
        );

    if (!currentAdmin) {
        return unauthorized(
            cors
        );
    }

    const result =
        await env.DB
            .prepare(`
                SELECT
                    id,
                    username,
                    created_at,
                    updated_at,
                    last_login_at
                FROM admins
                ORDER BY
                    created_at ASC
            `)
            .all();

    return jsonResponse(
        {
            success: true,
            count:
                result.results.length,
            admins:
                result.results
        },
        200,
        cors
    );
        }

/* ========================================
   CREATE NEW ADMIN
======================================== */

async function createNewAdmin(
    request,
    env,
    cors
) {

    const currentAdmin =
        await requireAdmin(
            request,
            env
        );


    if (!currentAdmin) {

        return unauthorized(
            cors
        );

    }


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


    if (!username) {

        return jsonResponse(
            {
                success: false,
                error:
                    "Username is required."
            },
            400,
            cors
        );

    }


    if (
        password.length < 8
    ) {

        return jsonResponse(
            {
                success: false,
                error:
                    "Password must be at least 8 characters."
            },
            400,
            cors
        );

    }


    const existing =
        await env.DB
            .prepare(`
                SELECT id
                FROM admins
                WHERE LOWER(username) =
                    LOWER(?1)
                LIMIT 1
            `)
            .bind(username)
            .first();


    if (existing) {

        return jsonResponse(
            {
                success: false,
                error:
                    "Username already exists."
            },
            409,
            cors
        );

    }


    const passwordHash =
        await hashPassword(
            password
        );


    const result =
        await env.DB
            .prepare(`
                INSERT INTO admins (
                    username,
                    password_hash
                )
                VALUES (
                    ?1,
                    ?2
                )
            `)
            .bind(
                username,
                passwordHash
            )
            .run();


    return jsonResponse(
        {
            success: true,
            message:
                "New administrator created successfully.",
            admin_id:
                result.meta.last_row_id
        },
        201,
        cors
    );

}


/* ========================================
   CHANGE PASSWORD
======================================== */

/* ========================================
   CHANGE PASSWORD
======================================== */

async function changeAdminPassword(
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


    const currentPassword =
        typeof body.current_password === "string"
            ? body.current_password
            : "";

    const newPassword =
        typeof body.new_password === "string"
            ? body.new_password
            : "";


    if (
        !currentPassword ||
        !newPassword
    ) {

        return jsonResponse(
            {
                success: false,
                error:
                    "Current and new passwords are required."
            },
            400,
            cors
        );

    }


    if (
        newPassword.length < 8
    ) {

        return jsonResponse(
            {
                success: false,
                error:
                    "New password must be at least 8 characters."
            },
            400,
            cors
        );

    }


    const adminRow =
        await env.DB
            .prepare(`
                SELECT
                    id,
                    password_hash
                FROM admins
                WHERE id = ?1
                LIMIT 1
            `)
            .bind(admin.id)
            .first();


    if (!adminRow) {

        return unauthorized(
            cors
        );

    }


    const valid =
        await verifyPassword(
            currentPassword,
            adminRow.password_hash
        );


    if (!valid) {

        return jsonResponse(
            {
                success: false,
                error:
                    "Current password is incorrect."
            },
            401,
            cors
        );

    }


    const newHash =
        await hashPassword(
            newPassword
        );


    await env.DB
        .prepare(`
            UPDATE admins
            SET
                password_hash = ?1,
                updated_at =
                    CURRENT_TIMESTAMP
            WHERE id = ?2
        `)
        .bind(
            newHash,
            admin.id
        )
        .run();


    return jsonResponse(
        {
            success: true,
            message:
                "Password changed successfully."
        },
        200,
        cors
    );

}


/* ========================================
   REQUIRE ADMIN
======================================== */

async function requireAdmin(
    request,
    env
) {

    const session =
        await verifySession(
            request,
            env
        );


    if (!session) {
        return null;
    }


    return session;

}


/* ========================================
   UNAUTHORIZED
======================================== */

function unauthorized(cors) {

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


/* ========================================
   NORMALIZE EQUIPMENT DATA
======================================== */

function normalizeEquipmentData(
    body
) {

    const data = {};


    for (
        const field
        of ALLOWED_EQUIPMENT_FIELDS
    ) {

        if (
            Object.prototype.hasOwnProperty.call(
                body,
                field
            )
        ) {

            if (
                body[field] === null ||
                body[field] === undefined
            ) {

                data[field] = null;

            } else {

                data[field] =
                    String(
                        body[field]
                    ).trim() || null;

            }

        } else {

            data[field] = null;

        }

    }


    if (!data.status) {

        data.status =
            "ACTIVE";

    }


    return data;

}


/* ========================================
   EXTRACT CHANGES
======================================== */

function extractChanges(
    body,
    equipment,
    allowedFields
) {

    const changes = [];


    if (
        Array.isArray(
            body.changes
        )
    ) {

        for (
            const item
            of body.changes
        ) {

            const field =
                cleanString(
                    item.field_name ??
                    item.fieldName
                );


            if (
                !allowedFields.includes(
                    field
                )
            ) {
                continue;
            }


            const oldValue =
                normalizeValue(
                    equipment[field]
                );

            const newValue =
                normalizeValue(
                    item.new_value ??
                    item.newValue
                );


            if (
                oldValue !==
                newValue
            ) {

                changes.push({
                    field_name: field,
                    old_value: oldValue,
                    new_value: newValue
                });

            }

        }


        return removeDuplicateChanges(
            changes
        );

    }


    for (
        const field
        of allowedFields
    ) {

        if (
            !Object.prototype.hasOwnProperty.call(
                body,
                field
            )
        ) {
            continue;
        }


        const oldValue =
            normalizeValue(
                equipment[field]
            );

        const newValue =
            normalizeValue(
                body[field]
            );


        if (
            oldValue !==
            newValue
        ) {

            changes.push({
                field_name: field,
                old_value: oldValue,
                new_value: newValue
            });

        }

    }


    return changes;

}


/* ========================================
   REMOVE DUPLICATE CHANGES
======================================== */

function removeDuplicateChanges(
    changes
) {

    const map =
        new Map();


    for (
        const change
        of changes
    ) {

        map.set(
            change.field_name,
            change
        );

    }


    return Array.from(
        map.values()
    );

}


/* ========================================
   GENERATE REQUEST CODE
======================================== */

async function generateRequestCode(
    db
) {

    for (
        let attempt = 0;
        attempt < 10;
        attempt++
    ) {

        const random =
            crypto.randomUUID()
                .replace(/-/g, "")
                .slice(0, 7)
                .toUpperCase();


        const code =
            `REQ-${random}`;


        const existing =
            await db
                .prepare(`
                    SELECT id
                    FROM requests
                    WHERE request_code = ?1
                    LIMIT 1
                `)
                .bind(code)
                .first();


        if (!existing) {

            return code;

        }

    }


    throw new Error(
        "Unable to generate request code."
    );

}


/* ========================================
   HELPERS
======================================== */

function cleanString(value) {

    if (
        value === null ||
        value === undefined
    ) {

        return "";

    }


    return String(value).trim();

}


function normalizeValue(value) {

    if (
        value === null ||
        value === undefined
    ) {

        return null;

    }


    const cleaned =
        String(value).trim();


    return cleaned || null;

}


function hasValue(value) {

    return (
        value !== null &&
        value !== undefined &&
        String(value).trim() !== ""
    );

}


/* ========================================
   ADMIN EXPORT EQUIPMENT (CSV)
======================================== */

function csvCell(value) {

    if (
        value === null ||
        value === undefined
    ) {
        return "";
    }

    const text = String(value);

    if (/[",\r\n]/.test(text)) {
        return `"${text.replace(/"/g, '""')}"`;
    }

    return text;

}


async function adminExportEquipment(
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


    const result =
        await env.DB
            .prepare(`
                SELECT ${ALLOWED_EQUIPMENT_FIELDS.join(", ")}
                FROM equipment
                ORDER BY id ASC
            `)
            .all();


    const lines = [
        ALLOWED_EQUIPMENT_FIELDS.join(",")
    ];


    for (const row of result.results) {

        lines.push(
            ALLOWED_EQUIPMENT_FIELDS
                .map(field => csvCell(row[field]))
                .join(",")
        );

    }


    // UTF-8 BOM so Excel opens the file with the right encoding.
    const csv =
        "﻿" + lines.join("\r\n") + "\r\n";


    return new Response(
        csv,
        {
            status: 200,
            headers: {
                ...cors,
                "Content-Type":
                    "text/csv; charset=utf-8",
                "Cache-Control":
                    "no-store"
            }
        }
    );

}


/* ========================================
   ADMIN IMPORT EQUIPMENT
======================================== */

const IMPORT_MAX_ROWS = 500;
const IMPORT_BATCH_SIZE = 100;
const IMPORT_MAX_ERRORS = 100;


async function adminImportEquipment(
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


    const rows =
        body && body.rows;


    if (
        !Array.isArray(rows) ||
        rows.length === 0
    ) {

        return jsonResponse(
            {
                success: false,
                error:
                    "No rows were provided."
            },
            400,
            cors
        );

    }


    if (rows.length > IMPORT_MAX_ROWS) {

        return jsonResponse(
            {
                success: false,
                error:
                    `Too many rows in one request. Maximum is ${IMPORT_MAX_ROWS}.`
            },
            400,
            cors
        );

    }


    const updateExisting =
        body.mode === "update";


    // Row number of the first row, as the person sees it in their file
    const startRow =
        Number.isInteger(body.start_row) &&
        body.start_row > 0
            ? body.start_row
            : 1;


    const existingResult =
        await env.DB
            .prepare(`
                SELECT id, tag_number
                FROM equipment
            `)
            .all();


    const existingByTag =
        new Map();

    for (const item of existingResult.results) {

        if (hasValue(item.tag_number)) {

            existingByTag.set(
                String(item.tag_number)
                    .trim()
                    .toLowerCase(),
                item.id
            );

        }

    }


    const seenInFile =
        new Map();

    const entries = [];
    const errors = [];

    let skipped = 0;


    rows.forEach((row, index) => {

        // The client may send the original file row number as "_row".
        const rowNumber =
            row &&
            Number.isInteger(row._row) &&
            row._row > 0
                ? row._row
                : startRow + index;


        if (
            !row ||
            typeof row !== "object" ||
            Array.isArray(row)
        ) {

            errors.push({
                row: rowNumber,
                error: "Invalid row."
            });

            return;

        }


        const data = {};

        for (const field of ALLOWED_EQUIPMENT_FIELDS) {

            data[field] =
                normalizeValue(row[field]);

        }


        if (!data.tag_number) {

            errors.push({
                row: rowNumber,
                error: "Tag number is required."
            });

            return;

        }


        const key =
            data.tag_number.toLowerCase();


        if (seenInFile.has(key)) {

            errors.push({
                row: rowNumber,
                tag_number: data.tag_number,
                error:
                    `Duplicate tag number in file (first used in row ${seenInFile.get(key)}).`
            });

            return;

        }

        seenInFile.set(key, rowNumber);


        const existingId =
            existingByTag.get(key);


        if (existingId) {

            if (!updateExisting) {

                skipped++;
                return;

            }


            // Blank cells never overwrite existing data.
            const fields =
                ALLOWED_EQUIPMENT_FIELDS.filter(
                    field =>
                        field !== "tag_number" &&
                        hasValue(data[field])
                );


            if (fields.length === 0) {

                skipped++;
                return;

            }


            const assignments =
                fields.map(
                    (field, i) =>
                        `${field} = ?${i + 1}`
                );


            const statement =
                env.DB
                    .prepare(`
                        UPDATE equipment
                        SET
                            ${assignments.join(", ")},
                            updated_at = CURRENT_TIMESTAMP,
                            updated_by = ?${fields.length + 1}
                        WHERE id = ?${fields.length + 2}
                    `)
                    .bind(
                        ...fields.map(field => data[field]),
                        admin.id,
                        existingId
                    );


            entries.push({
                type: "update",
                row: rowNumber,
                tag_number: data.tag_number,
                statement
            });

            return;

        }


        if (!data.equipment_name) {

            errors.push({
                row: rowNumber,
                tag_number: data.tag_number,
                error: "Equipment name is required."
            });

            return;

        }


        if (!data.status) {

            data.status = "ACTIVE";

        }


        const columns =
            ALLOWED_EQUIPMENT_FIELDS.filter(
                field =>
                    hasValue(data[field])
            );


        const placeholders =
            columns.map(
                (_, i) => `?${i + 1}`
            );


        const createdByIndex =
            columns.length + 1;


        const statement =
            env.DB
                .prepare(`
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
                `)
                .bind(
                    ...columns.map(field => data[field]),
                    admin.id
                );


        entries.push({
            type: "insert",
            row: rowNumber,
            tag_number: data.tag_number,
            statement
        });

    });


    let inserted = 0;
    let updated = 0;


    for (
        let i = 0;
        i < entries.length;
        i += IMPORT_BATCH_SIZE
    ) {

        const chunk =
            entries.slice(
                i,
                i + IMPORT_BATCH_SIZE
            );


        try {

            await env.DB.batch(
                chunk.map(entry => entry.statement)
            );

            for (const entry of chunk) {

                if (entry.type === "insert") {
                    inserted++;
                } else {
                    updated++;
                }

            }

        } catch (error) {

            console.error(error);

            // A failed batch is rolled back as a whole.
            for (const entry of chunk) {

                errors.push({
                    row: entry.row,
                    tag_number: entry.tag_number,
                    error: "Database error. Row was not saved."
                });

            }

        }

    }


    errors.sort((a, b) => a.row - b.row);


    return jsonResponse(
        {
            success: true,
            inserted,
            updated,
            skipped,
            failed: errors.length,
            errors:
                errors.slice(0, IMPORT_MAX_ERRORS)
        },
        200,
        cors
    );

}


/* ========================================
   END OF INDEX.JS
======================================== */
