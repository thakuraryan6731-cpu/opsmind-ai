
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";

const BACKEND_API_URL = process.env.BACKEND_API_URL;

type RouteContext = {
  params: Promise<{
    path: string[];
  }>;
};

async function proxyRequest(
  request: NextRequest,
  context: RouteContext,
) {
  try {
    const session = (await cookies()).get("opsmind_session")?.value;

    if (!session) {
      return NextResponse.json(
        { message: "Authentication required." },
        { status: 401 },
      );
    }

    if (!BACKEND_API_URL) {
      return NextResponse.json(
        { message: "Backend API URL is not configured." },
        { status: 500 },
      );
    }

    const { path } = await context.params;

    if (!path?.length) {
      return NextResponse.json(
        { message: "API endpoint is required." },
        { status: 400 },
      );
    }

    const endpoint = path.map(encodeURIComponent).join("/");
    const baseUrl = BACKEND_API_URL.replace(/\/+$/, "");
    const targetUrl = `${baseUrl}/${endpoint}${request.nextUrl.search}`;

    const headers = new Headers({
      Accept: request.headers.get("accept") ?? "application/json",
      Authorization: `Bearer ${session}`,
    });

    const contentType = request.headers.get("content-type");

    if (contentType) {
      headers.set("Content-Type", contentType);
    }

    const hasBody = !["GET", "HEAD"].includes(request.method);

    const body = hasBody
      ? await request.arrayBuffer()
      : undefined;

    const backendResponse = await fetch(targetUrl, {
      method: request.method,
      headers,
      body,
      cache: "no-store",
      redirect: "manual",
    });

    const responseHeaders = new Headers({
      "Cache-Control": "no-store",
    });

    const responseContentType =
      backendResponse.headers.get("content-type");

    if (responseContentType) {
      responseHeaders.set("Content-Type", responseContentType);
    }

    const responseBody = [204, 205, 304].includes(
      backendResponse.status,
    )
      ? null
      : await backendResponse.arrayBuffer();

    return new Response(responseBody, {
      status: backendResponse.status,
      headers: responseHeaders,
    });
  } catch {
    return NextResponse.json(
      { message: "Unable to communicate with the backend." },
      { status: 502 },
    );
  }
}

export const GET = proxyRequest;
export const POST = proxyRequest;
export const PATCH = proxyRequest;
export const PUT = proxyRequest;
export const DELETE = proxyRequest;
