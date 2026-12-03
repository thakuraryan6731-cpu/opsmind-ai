
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

const BACKEND_API_URL = process.env.BACKEND_API_URL;

export async function GET() {
  const cookieStore = await cookies();
  const token = cookieStore.get("opsmind_session")?.value;

  if (!token) {
    return NextResponse.json(
      { authenticated: false, user: null },
      { status: 401 },
    );
  }

  if (!BACKEND_API_URL) {
    return NextResponse.json(
      { message: "Backend API URL is not configured." },
      { status: 500 },
    );
  }

  try {
    // Read the subject only to identify the user endpoint.
    // The NestJS backend remains responsible for JWT verification.
    const parts = token.split(".");

    if (parts.length !== 3) {
      throw new Error("Invalid session token.");
    }

    const payload = JSON.parse(
      Buffer.from(parts[1], "base64url").toString("utf8"),
    );

    if (typeof payload.sub !== "string" || !payload.sub) {
      throw new Error("Invalid session subject.");
    }

    const baseUrl = BACKEND_API_URL.replace(/\/+$/, "");

    const backendResponse = await fetch(
      `${baseUrl}/users/${encodeURIComponent(payload.sub)}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
        cache: "no-store",
      },
    );

    if (!backendResponse.ok) {
      if ([401, 404].includes(backendResponse.status)) {
        cookieStore.delete("opsmind_session");

        return NextResponse.json(
          { authenticated: false, user: null },
          { status: 401 },
        );
      }

      return NextResponse.json(
        { message: "Unable to verify the current session." },
        { status: backendResponse.status },
      );
    }

    const user = await backendResponse.json();

    if (
      typeof user.id !== "string" ||
      typeof user.email !== "string" ||
      typeof user.organizationId !== "string" ||
      typeof user.role !== "string"
    ) {
      return NextResponse.json(
        { message: "Invalid user response from backend." },
        { status: 502 },
      );
    }

    return NextResponse.json(
      {
        authenticated: true,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          organizationId: user.organizationId,
        },
      },
      {
        headers: { "Cache-Control": "no-store" },
      },
    );
  } catch {
    return NextResponse.json(
      { message: "Unable to verify the current session." },
      { status: 502 },
    );
  }
}
