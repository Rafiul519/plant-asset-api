const SESSION_COOKIE = "plant_asset_session";
const SESSION_MAX_AGE = 60 * 60 * 8; // 8 hours

export async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));

  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );

  const hash = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt,
      iterations: 100000,
      hash: "SHA-256"
    },
    key,
    256
  );

  return `pbkdf2$100000$${toBase64(salt)}$${toBase64(
    new Uint8Array(hash)
  )}`;
}

export async function verifyPassword(password, storedHash) {
  try {
    const parts = storedHash.split("$");

    if (parts.length !== 4) {
      return false;
    }

    const algorithm = parts[0];
    const iterations = Number(parts[1]);
    const salt = fromBase64(parts[2]);
    const expectedHash = fromBase64(parts[3]);

    if (algorithm !== "pbkdf2" || !iterations) {
      return false;
    }

    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(password),
      "PBKDF2",
      false,
      ["deriveBits"]
    );

    const hash = await crypto.subtle.deriveBits(
      {
        name: "PBKDF2",
        salt,
        iterations,
        hash: "SHA-256"
      },
      key,
      256
    );

    return timingSafeEqual(
      new Uint8Array(hash),
      expectedHash
    );
  } catch {
    return false;
  }
}

export async function createSession(admin, env) {
  const payload = {
    id: admin.id,
    username: admin.username,
    exp: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE
  };

  const encodedPayload = base64UrlEncode(
    JSON.stringify(payload)
  );

  const signature = await sign(
    encodedPayload,
    env.ADMIN_SESSION_SECRET
  );

  return `${encodedPayload}.${signature}`;
}

export async function verifySession(request, env) {

    const authHeader =
        request.headers.get("Authorization") || "";

    let token = null;

    if (
        authHeader.startsWith("Bearer ")
    ) {
        token =
            authHeader.slice(7).trim();
    }

    if (!token) {

        const cookieHeader =
            request.headers.get("Cookie") || "";

        token =
            getCookie(
                cookieHeader,
                SESSION_COOKIE
            );
    }

    if (!token) {
        return null;
    }

    const parts =
        token.split(".");

    if (parts.length !== 2) {
        return null;
    }

    const [payload, signature] =
        parts;

    const expectedSignature =
        await sign(
            payload,
            env.ADMIN_SESSION_SECRET
        );

    if (
        !timingSafeStringEqual(
            signature,
            expectedSignature
        )
    ) {
        return null;
    }

    try {

        const data =
            JSON.parse(
                base64UrlDecode(payload)
            );

        if (
            !data.id ||
            !data.exp
        ) {
            return null;
        }

        if (
            Math.floor(Date.now() / 1000)
            > data.exp
        ) {
            return null;
        }

        return data;

    } catch {

        return null;
    }
}
export function sessionCookie(token) {
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=None; Max-Age=${SESSION_MAX_AGE}`;
}

export function clearSessionCookie() {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=None; Max-Age=0`;
}

async function sign(data, secret) {

    if (
        secret === null ||
        secret === undefined ||
        String(secret).trim() === ""
    ) {
        throw new Error(
            "ADMIN_SESSION_SECRET is empty"
        );
    }


    const secretText =
        String(secret).trim();


    const secretBytes =
        new TextEncoder().encode(
            secretText
        );


    const dataBytes =
        new TextEncoder().encode(
            String(data)
        );


    const key =
        await crypto.subtle.importKey(
            "raw",
            secretBytes,
            {
                name: "HMAC",
                hash: {
                    name: "SHA-256"
                }
            },
            false,
            ["sign"]
        );


    const signature =
        await crypto.subtle.sign(
            {
                name: "HMAC"
            },
            key,
            dataBytes
        );


    return base64UrlEncode(
        new Uint8Array(signature)
    );
}

function timingSafeEqual(a, b) {
  if (a.length !== b.length) {
    return false;
  }

  let result = 0;

  for (let i = 0; i < a.length; i++) {
    result |= a[i] ^ b[i];
  }

  return result === 0;
}

function timingSafeStringEqual(a, b) {
  if (a.length !== b.length) {
    return false;
  }

  let result = 0;

  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }

  return result === 0;
}

function toBase64(bytes) {
  let binary = "";

  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }

  return btoa(binary);
}

function fromBase64(value) {
  const binary = atob(value);

  return Uint8Array.from(
    binary,
    char => char.charCodeAt(0)
  );
}

function base64UrlEncode(value) {
  const bytes =
    typeof value === "string"
      ? new TextEncoder().encode(value)
      : value;

  let binary = "";

  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }

  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function base64UrlDecode(value) {
  value = value
    .replace(/-/g, "+")
    .replace(/_/g, "/");

  while (value.length % 4) {
    value += "=";
  }

  return atob(value);
}

function getCookie(cookieHeader, name) {
  const cookies = cookieHeader.split(";");

  for (const cookie of cookies) {
    const [key, ...value] = cookie.trim().split("=");

    if (key === name) {
      return value.join("=");
    }
  }

  return null;
    }
