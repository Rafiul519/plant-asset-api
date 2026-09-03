const PBKDF2_ITERATIONS = 210000;
const TOKEN_TTL_SECONDS = 60 * 60 * 12; // 12 hours

function json(data, status = 200) {
  return Response.json(data, { status });
}

function base64urlEncode(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);

  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function base64urlDecode(value) {
  const base64 = value
    .replace(/-/g, "+")
    .replace(/_/g, "/")
    .padEnd(Math.ceil(value.length / 4) * 4, "=");

  const binary = atob(base64);
  return Uint8Array.from(binary, c => c.charCodeAt(0));
}

function textToBytes(text) {
  return new TextEncoder().encode(text);
}

function bytesToHex(bytes) {
  return Array.from(bytes)
    .map(b => b.toString(16).padStart(2, "0"))
    .join("");
}

function hexToBytes(hex) {
  const bytes = new Uint8Array(hex.length / 2);

  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.substr(i * 2, 2), 16);
  }

  return bytes;
}

async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));

  const key = await crypto.subtle.importKey(
    "raw",
    textToBytes(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );

  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt,
      iterations: PBKDF2_ITERATIONS,
      hash: "SHA-256"
    },
    key,
    256
  );

  return `pbkdf2$${PBKDF2_ITERATIONS}$${bytesToHex(salt)}$${bytesToHex(
    new Uint8Array(bits)
  )}`;
}

async function verifyPassword(password, storedHash) {
  const parts = storedHash.split("$");

  if (parts.length !== 4 || parts[0] !== "pbkdf2") {
    return false;
  }

  const iterations = Number(parts[1]);
  const salt = hexToBytes(parts[2]);
  const expectedHash = hexToBytes(parts[3]);

  const key = await crypto.subtle.importKey(
    "raw",
    textToBytes(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );

  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt,
      iterations,
      hash: "SHA-256"
    },
    key,
    256
  );

  const actualHash = new Uint8Array(bits);

  if (actualHash.length !== expectedHash.length) {
    return false;
  }

  let difference = 0;

  for (let i = 0; i < actualHash.length; i++) {
    difference |= actualHash[i] ^ expectedHash[i];
  }

  return difference === 0;
}

async function signToken(payload, secret) {
  const header = {
    alg: "HS256",
    typ: "JWT"
  };

  const encodedHeader = base64urlEncode(
    textToBytes(JSON.stringify(header))
  );

  const encodedPayload = base64urlEncode(
    textToBytes(JSON.stringify(payload))
  );

  const data = `${encodedHeader}.${encodedPayload}`;

  const key = await crypto.subtle.importKey(
    "raw",
    textToBytes(secret),
    {
      name: "HMAC",
      hash: "SHA-256"
    },
    false,
    ["sign"]
  );

  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    textToBytes(data)
  );

  return `${data}.${base64urlEncode(new Uint8Array(signature))}`;
}

async function verifyToken(token, secret) {
  try {
    const parts = token.split(".");

    if (parts.length !== 3) return null;

    const [header, payload, signature] = parts;

    const data = `${header}.${payload}`;

    const key = await crypto.subtle.importKey(
      "raw",
      textToBytes(secret),
      {
        name: "HMAC",
        hash: "SHA-256"
      },
      false,
      ["verify"]
    );

    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      base64urlDecode(signature),
      textToBytes(data)
    );

    if (!valid) return null;

    const decodedPayload = JSON.parse(
      new TextDecoder().decode(base64urlDecode(payload))
    );

    if (!decodedPayload.exp || decodedPayload.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }

    return decodedPayload;
  } catch {
    return null;
  }
}

function getBearerToken(request) {
  const auth = request.headers.get("Authorization");

  if (!auth || !auth.startsWith("Bearer ")) {
    return null;
  }

  return auth.slice(7).trim();
}

async function getAuthenticatedAdmin(request, env) {
  const token = getBearerToken(request);

  if (!token) return null;

  try {
    const parts = token.split(".");

    if (parts.length !== 3) return null;

    const payload = JSON.parse(
      new TextDecoder().decode(
        base64urlDecode(parts[1])
      )
    );

    if (!payload.admin_id) return null;

    const admin = await env.DB
      .prepare(`
        SELECT
          id,
          username,
          role,
          status,
          password_hash
        FROM admins
        WHERE id = ?
        LIMIT 1
      `)
      .bind(payload.admin_id)
      .first();

    if (!admin) return null;

    if (admin.status !== "ACTIVE") return null;

    const verified = await verifyToken(
      token,
      admin.password_hash
    );

    if (!verified) return null;

    return {
      id: admin.id,
      username: admin.username,
      role: admin.role,
      status: admin.status,
      password_hash: admin.password_hash
    };
  } catch {
    return null;
  }
}

export async function requireAdmin(request, env) {
  const admin = await getAuthenticatedAdmin(request, env);

  if (!admin) {
    return {
      ok: false,
      response: json(
        {
          success: false,
          message: "Authentication required"
        },
        401
      )
    };
  }

  if (
    admin.role !== "ADMIN" &&
    admin.role !== "SUPER_ADMIN"
  ) {
    return {
      ok: false,
      response: json(
        {
          success: false,
          message: "Admin access required"
        },
        403
      )
    };
  }

  return {
    ok: true,
    admin
  };
}

async function requireSuperAdmin(request, env) {
  const auth = await getAuthenticatedAdmin(request, env);

  if (!auth) {
    return {
      ok: false,
      response: json(
        {
          success: false,
          message: "Authentication required"
        },
        401
      )
    };
  }

  if (auth.role !== "SUPER_ADMIN") {
    return {
      ok: false,
      response: json(
        {
          success: false,
          message: "Super Admin access required"
        },
        403
      )
    };
  }

  return {
    ok: true,
    admin: auth
  };
}

async function parseBody(request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

function validUsername(username) {
  return (
    typeof username === "string" &&
    /^[a-zA-Z0-9._-]{3,50}$/.test(username)
  );
}

function validPassword(password) {
  return (
    typeof password === "string" &&
    password.length >= 8 &&
    password.length <= 128
  );
}

async function handleBootstrap(request, env) {
  if (request.method !== "POST") {
    return json(
      {
        success: false,
        message: "Method not allowed"
      },
      405
    );
  }

  const setupKey = request.headers.get("X-Admin-Setup-Key");

  if (
    !env.ADMIN_SETUP_KEY ||
    !setupKey ||
    setupKey !== env.ADMIN_SETUP_KEY
  ) {
    return json(
      {
        success: false,
        message: "Invalid setup key"
      },
      403
    );
  }

  const existing = await env.DB
    .prepare("SELECT COUNT(*) AS count FROM admins")
    .first();

  if (Number(existing?.count || 0) > 0) {
    return json(
      {
        success: false,
        message: "Admin system is already initialized"
      },
      409
    );
  }

  const body = await parseBody(request);

  if (!body || !validUsername(body.username) || !validPassword(body.password)) {
    return json(
      {
        success: false,
        message: "Valid username and password are required"
      },
      400
    );
  }

  const passwordHash = await hashPassword(body.password);

  const result = await env.DB
    .prepare(`
      INSERT INTO admins (
        username,
        password_hash,
        role,
        status
      )
      VALUES (?, ?, 'SUPER_ADMIN', 'ACTIVE')
    `)
    .bind(
      body.username.trim(),
      passwordHash
    )
    .run();

  return json(
    {
      success: true,
      message: "Super Admin created successfully",
      admin_id: result.meta.last_row_id
    },
    201
  );
}

async function handleLogin(request, env) {
  if (request.method !== "POST") {
    return json(
      {
        success: false,
        message: "Method not allowed"
      },
      405
    );
  }

  const body = await parseBody(request);

  if (!body || !body.username || !body.password) {
    return json(
      {
        success: false,
        message: "Username and password are required"
      },
      400
    );
  }

  const admin = await env.DB
    .prepare(`
      SELECT
        id,
        username,
        password_hash,
        role,
        status
      FROM admins
      WHERE username = ?
      LIMIT 1
    `)
    .bind(body.username.trim())
    .first();

  if (!admin) {
    return json(
      {
        success: false,
        message: "Invalid username or password"
      },
      401
    );
  }

  if (admin.status !== "ACTIVE") {
    return json(
      {
        success: false,
        message:
          admin.status === "PENDING"
            ? "Account is waiting for Super Admin approval"
            : "Account is not active"
      },
      403
    );
  }

  const valid = await verifyPassword(
    body.password,
    admin.password_hash
  );

  if (!valid) {
    return json(
      {
        success: false,
        message: "Invalid username or password"
      },
      401
    );
  }

  await env.DB
    .prepare(`
      UPDATE admins
      SET last_login_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `)
    .bind(admin.id)
    .run();

  const now = Math.floor(Date.now() / 1000);

  const token = await signToken(
    {
      admin_id: admin.id,
      iat: now,
      exp: now + TOKEN_TTL_SECONDS
    },
    admin.password_hash
  );

  return json({
    success: true,
    message: "Login successful",
    token,
    expires_in: TOKEN_TTL_SECONDS,
    user: {
      id: admin.id,
      username: admin.username,
      role: admin.role,
      status: admin.status
    }
  });
}

async function handleMe(request, env) {
  if (request.method !== "GET") {
    return json(
      {
        success: false,
        message: "Method not allowed"
      },
      405
    );
  }

  const auth = await getAuthenticatedAdmin(request, env);

  if (!auth) {
    return json(
      {
        success: false,
        message: "Authentication required"
      },
      401
    );
  }

  return json({
    success: true,
    user: {
      id: auth.id,
      username: auth.username,
      role: auth.role,
      status: auth.status
    }
  });
}

async function handleRegisterUser(request, env) {
  if (request.method !== "POST") {
    return json(
      {
        success: false,
        message: "Method not allowed"
      },
      405
    );
  }

  const body = await parseBody(request);

  if (
    !body ||
    !validUsername(body.username) ||
    !validPassword(body.password)
  ) {
    return json(
      {
        success: false,
        message:
          "Username must be 3-50 characters and password must be at least 8 characters"
      },
      400
    );
  }

  const username = body.username.trim();

  const existing = await env.DB
    .prepare(`
      SELECT id, status
      FROM admins
      WHERE username = ?
      LIMIT 1
    `)
    .bind(username)
    .first();

  if (existing) {
    return json(
      {
        success: false,
        message:
          existing.status === "PENDING"
            ? "Account request already pending"
            : "Username already exists"
      },
      409
    );
  }

  const passwordHash = await hashPassword(body.password);

  const result = await env.DB
    .prepare(`
      INSERT INTO admins (
        username,
        password_hash,
        role,
        status
      )
      VALUES (?, ?, 'USER', 'PENDING')
    `)
    .bind(username, passwordHash)
    .run();

  return json(
    {
      success: true,
      message: "Account request submitted. Wait for Super Admin approval.",
      request_id: result.meta.last_row_id
    },
    201
  );
}

async function handlePendingUsers(request, env) {
  const auth = await requireSuperAdmin(request, env);

  if (!auth.ok) return auth.response;

  if (request.method !== "GET") {
    return json(
      {
        success: false,
        message: "Method not allowed"
      },
      405
    );
  }

  const result = await env.DB
    .prepare(`
      SELECT
        id,
        username,
        role,
        status,
        created_at
      FROM admins
      WHERE role = 'USER'
        AND status = 'PENDING'
      ORDER BY created_at DESC
    `)
    .all();

  return json({
    success: true,
    users: result.results || []
  });
}

async function handleApproveUser(request, env, userId) {
  const auth = await requireSuperAdmin(request, env);

  if (!auth.ok) return auth.response;

  if (request.method !== "POST") {
    return json(
      {
        success: false,
        message: "Method not allowed"
      },
      405
    );
  }

  const user = await env.DB
    .prepare(`
      SELECT id, username, role, status
      FROM admins
      WHERE id = ?
      LIMIT 1
    `)
    .bind(userId)
    .first();

  if (!user || user.role !== "USER") {
    return json(
      {
        success: false,
        message: "User request not found"
      },
      404
    );
  }

  if (user.status !== "PENDING") {
    return json(
      {
        success: false,
        message: "User request is not pending"
      },
      409
    );
  }

  await env.DB
    .prepare(`
      UPDATE admins
      SET status = 'ACTIVE'
      WHERE id = ?
    `)
    .bind(userId)
    .run();

  return json({
    success: true,
    message: "User approved successfully"
  });
}

async function handleRejectUser(request, env, userId) {
  const auth = await requireSuperAdmin(request, env);

  if (!auth.ok) return auth.response;

  if (request.method !== "POST") {
    return json(
      {
        success: false,
        message: "Method not allowed"
      },
      405
    );
  }

  const user = await env.DB
    .prepare(`
      SELECT id, username, role, status
      FROM admins
      WHERE id = ?
      LIMIT 1
    `)
    .bind(userId)
    .first();

  if (!user || user.role !== "USER") {
    return json(
      {
        success: false,
        message: "User request not found"
      },
      404
    );
  }

  if (user.status !== "PENDING") {
    return json(
      {
        success: false,
        message: "User request is not pending"
      },
      409
    );
  }

  await env.DB
    .prepare("DELETE FROM admins WHERE id = ?")
    .bind(userId)
    .run();

  return json({
    success: true,
    message: "User request rejected"
  });
}

async function handleAdminList(request, env) {
  const auth = await requireSuperAdmin(request, env);

  if (!auth.ok) return auth.response;

  if (request.method !== "GET") {
    return json(
      {
        success: false,
        message: "Method not allowed"
      },
      405
    );
  }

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
      ORDER BY created_at DESC
    `)
    .all();

  return json({
    success: true,
    admins: result.results || []
  });
}

async function handleCreateAdmin(request, env) {
  const auth = await requireSuperAdmin(request, env);

  if (!auth.ok) return auth.response;

  if (request.method !== "POST") {
    return json(
      {
        success: false,
        message: "Method not allowed"
      },
      405
    );
  }

  const body = await parseBody(request);

  if (
    !body ||
    !validUsername(body.username) ||
    !validPassword(body.password)
  ) {
    return json(
      {
        success: false,
        message: "Valid username and password are required"
      },
      400
    );
  }

  const role =
    body.role === "ADMIN"
      ? "ADMIN"
      : "USER";

  const existing = await env.DB
    .prepare(`
      SELECT id
      FROM admins
      WHERE username = ?
      LIMIT 1
    `)
    .bind(body.username.trim())
    .first();

  if (existing) {
    return json(
      {
        success: false,
        message: "Username already exists"
      },
      409
    );
  }

  const passwordHash = await hashPassword(body.password);

  const result = await env.DB
    .prepare(`
      INSERT INTO admins (
        username,
        password_hash,
        role,
        status
      )
      VALUES (?, ?, ?, 'ACTIVE')
    `)
    .bind(
      body.username.trim(),
      passwordHash,
      role
    )
    .run();

  return json(
    {
      success: true,
      message: "Account created successfully",
      id: result.meta.last_row_id,
      role
    },
    201
  );
}

async function handleStatusChange(request, env, userId) {
  const auth = await requireSuperAdmin(request, env);

  if (!auth.ok) return auth.response;

  if (request.method !== "PATCH") {
    return json(
      {
        success: false,
        message: "Method not allowed"
      },
      405
    );
  }

  if (Number(userId) === Number(auth.admin.id)) {
    return json(
      {
        success: false,
        message: "You cannot change your own status"
      },
      400
    );
  }

  const body = await parseBody(request);

  if (!body || !["ACTIVE", "DISABLED"].includes(body.status)) {
    return json(
      {
        success: false,
        message: "Status must be ACTIVE or DISABLED"
      },
      400
    );
  }

  const result = await env.DB
    .prepare(`
      UPDATE admins
      SET status = ?
      WHERE id = ?
    `)
    .bind(body.status, userId)
    .run();

  if (!result.meta.changes) {
    return json(
      {
        success: false,
        message: "Account not found"
      },
      404
    );
  }

  return json({
    success: true,
    message: "Account status updated"
  });
}

async function handleChangePassword(request, env) {
  const auth = await getAuthenticatedAdmin(request, env);

  if (!auth) {
    return json(
      {
        success: false,
        message: "Authentication required"
      },
      401
    );
  }

  if (request.method !== "POST") {
    return json(
      {
        success: false,
        message: "Method not allowed"
      },
      405
    );
  }

  const body = await parseBody(request);

  if (
    !body ||
    !body.current_password ||
    !validPassword(body.new_password)
  ) {
    return json(
      {
        success: false,
        message: "Current password and valid new password are required"
      },
      400
    );
  }

  const valid = await verifyPassword(
    body.current_password,
    auth.password_hash
  );

  if (!valid) {
    return json(
      {
        success: false,
        message: "Current password is incorrect"
      },
      401
    );
  }

  const newHash = await hashPassword(body.new_password);

  await env.DB
    .prepare(`
      UPDATE admins
      SET password_hash = ?
      WHERE id = ?
    `)
    .bind(newHash, auth.id)
    .run();

  return json({
    success: true,
    message: "Password changed successfully. Please login again."
  });
}

export default async function adminRoutes(request, env) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "");

  try {
    // First Super Admin creation
    if (path === "/api/admin/bootstrap") {
      return await handleBootstrap(request, env);
    }

    // Login
    if (path === "/api/admin/login") {
      return await handleLogin(request, env);
    }

    // Current account
    if (path === "/api/admin/me") {
      return await handleMe(request, env);
    }

    // New user account request
    if (path === "/api/admin/register") {
      return await handleRegisterUser(request, env);
    }

    // Super Admin: pending user requests
    if (path === "/api/admin/users/pending") {
      return await handlePendingUsers(request, env);
    }

    // Super Admin: approve use
  // Super Admin: approve user
    const approveMatch = path.match(
      /^\/api\/admin\/users\/(\d+)\/approve$/
    );

    if (approveMatch) {
      return await handleApproveUser(
        request,
        env,
        approveMatch[1]
      );
    }

    // Super Admin: reject user
    const rejectMatch = path.match(
      /^\/api\/admin\/users\/(\d+)\/reject$/
    );

    if (rejectMatch) {
      return await handleRejectUser(
        request,
        env,
        rejectMatch[1]
      );
    }

    // Super Admin: list all accounts
    if (path === "/api/admin") {
      return await handleAdminList(request, env);
    }

    // Super Admin: directly create ADMIN/USER
    if (path === "/api/admin/create") {
      return await handleCreateAdmin(request, env);
    }

    // Super Admin: enable/disable account
    const statusMatch = path.match(
      /^\/api\/admin\/(\d+)\/status$/
    );

    if (statusMatch) {
      return await handleStatusChange(
        request,
        env,
        statusMatch[1]
      );
    }

    // Any logged-in account can change own password
    if (path === "/api/admin/change-password") {
      return await handleChangePassword(request, env);
    }

    return json(
      {
        success: false,
        message: "Admin endpoint not found"
      },
      404
    );
  } catch (error) {
    return json(
      {
        success: false,
        message: "Admin operation failed",
        error: error.message
      },
      500
    );
  }
}
