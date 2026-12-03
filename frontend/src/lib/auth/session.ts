
import "server-only";

import { cookies } from "next/headers";

const BACKEND_API_URL = process.env.BACKEND_API_URL;

export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  role: string;
  organizationId: string;
};

function getTokenSubject(token: string): string | null {
  try {
    const parts = token.split(".");

    if (parts.length !== 3) {
      return null;
    }

    const payload = JSON.parse(
      Buffer.from(parts[1], "base64url").toString("utf8"),
    );

    return typeof payload.sub === "string" && payload.sub.length > 0
      ? payload.sub
      : null;
  } catch {
    return null;
  }
}

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const token = (await cookies()).get("opsmind_session")?.value;

  if (!token) {
    return null;
  }

  const userId = getTokenSubject(token);

  if (!userId) {
    return null;
  }

  if (!BACKEND_API_URL) {
    throw new Error("BACKEND_API_URL is not configured.");
  }

  const backendUrl = BACKEND_API_URL.replace(/\/+$/, "");

  const response = await fetch(
    `${backendUrl}/users/${encodeURIComponent(userId)}`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
      cache: "no-store",
    },
  );

  if (response.status === 401 || response.status === 404) {
    return null;
  }

  if (!response.ok) {
    throw new Error("Unable to verify the authenticated user.");
  }

  const user: unknown = await response.json();

  if (!user || typeof user !== "object") {
    throw new Error("Invalid user response from backend.");
  }

  const data = user as Record<string, unknown>;

  if (
    typeof data.id !== "string" ||
    typeof data.name !== "string" ||
    typeof data.email !== "string" ||
    typeof data.organizationId !== "string" ||
    typeof data.role !== "string"
  ) {
    throw new Error("Backend returned an invalid user profile.");
  }

  return {
    id: data.id,
    name: data.name,
    email: data.email,
    organizationId: data.organizationId,
    role: data.role,
  };
}
