"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { newProject } from "@/lib/defaults";
import { demoProject } from "@/lib/demo";
import { AppError } from "@/lib/server/errors";
import { rateLimit } from "@/lib/server/ratelimit";
import { repo } from "@/lib/server/repo";
import { requirePageSession } from "@/lib/server/session";
import { idSchema } from "@/lib/types";

export type FormState = { error?: string; values?: Record<string, string> } | undefined;

const fail = (e: unknown, form: FormData): FormState => {
  if (!(e instanceof AppError)) console.error(e);
  const values = Object.fromEntries(["title"].map((k) => [k, String(form.get(k) ?? "")]));
  return { error: e instanceof AppError ? e.message : "Ocurrió un error inesperado.", values };
};
export async function createProjectAction(_: FormState, form: FormData): Promise<FormState> {
  const session = await requirePageSession();
  let id: string;
  try {
    rateLimit(`create:${session.userId}`, 20, 60 * 60_000);
    const demo = form.get("demo") === "1";
    const title = String(form.get("title") ?? "").trim().slice(0, 300);
    if (!demo && title.length < 3) throw new AppError("Escribe un título de al menos 3 caracteres.");
    const project = demo ? demoProject() : newProject(title);
    await repo.projects.create(session.userId, project);
    id = project.id;
  } catch (e) {
    return fail(e, form);
  }
  revalidatePath("/panel");
  redirect(`/proyectos/${id}/configuracion`);
}

export async function deleteProjectAction(id: string): Promise<{ error?: string }> {
  const session = await requirePageSession();
  try {
    await repo.projects.remove(session.userId, idSchema.parse(id));
  } catch (e) {
    console.error(e);
    return { error: e instanceof AppError ? e.message : "No se pudo eliminar el proyecto." };
  }
  revalidatePath("/panel");
  return {};
}
