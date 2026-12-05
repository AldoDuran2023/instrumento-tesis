import "server-only";
import { jwtVerify } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { env } from "./env";
import { AppError } from "./errors";

export const SESSION_COOKIE = "it_session";
export interface Session {
  userId: string;
  name: string;
  email: string;
}
const key = () => new TextEncoder().encode(env("AUTH_SECRET"));

export async function getSession(): Promise<Session | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"] });
    return { userId: String(payload.userId), name: String(payload.name), email: String(payload.email) };
  } catch {
    return null;
  }
}

export async function requirePageSession() {
  const s = await getSession();
  if (s) return s;
  env("AUTH_SECRET"); // sin secreto, muestra el error en vez de redirigir en bucle
  redirect("/");
}

export async function requireApiSession() {
  const s = await getSession();
  if (!s) throw new AppError("Tu sesión ha expirado. Recarga la página.", 401);
  return s;
}
