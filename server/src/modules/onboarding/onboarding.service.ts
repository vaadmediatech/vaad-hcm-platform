import crypto from "crypto";
import { OnboardingMaterial } from "@prisma/client";

import prisma from "../../config/prisma.ts";
import { deleteFromStorage, getAvatarUrl, uploadFileToS3 } from "../../config/storage.ts";
import { AppError } from "../../errors/appError.ts";
import { CreateOnboardingMaterialInput, UpdateOnboardingMaterialInput } from "./onboarding.validation.ts";

/*
 * The onboarding library: the materials every new hire works through.
 * A material is one of three kinds of content:
 *   - an uploaded file (documentKey)
 *   - a link to something hosted elsewhere, e.g. a Google Doc or a video (url)
 *   - a short page written in the app (body, type PAGE)
 */

export type MaterialSource = "FILE" | "LINK" | "PAGE";

export const materialSource = (material: Pick<OnboardingMaterial, "documentKey" | "url" | "type">): MaterialSource =>
  material.type === "PAGE" ? "PAGE" : material.documentKey ? "FILE" : "LINK";

/** Adds what the client needs to open a material. Signing failures give a null URL, never an error. */
export const presentMaterial = async (material: OnboardingMaterial) => {
  const source = materialSource(material);
  return {
    ...material,
    source,
    documentUrl: source === "FILE" ? await getAvatarUrl(material.documentKey) : source === "LINK" ? material.url : null,
  };
};

const fileKeyFor = (file: Express.Multer.File) => {
  const extension = file.originalname.includes(".") ? file.originalname.split(".").pop()!.toLowerCase() : "bin";
  return `onboarding/${crypto.randomUUID()}.${extension.replace(/[^a-z0-9]/g, "") || "bin"}`;
};

/** Every material needs exactly the content its kind calls for. */
const assertHasContent = (state: { type: string; documentKey: string | null; url: string | null; body: string | null }) => {
  if (state.type === "PAGE") {
    if (!state.body?.trim()) throw new AppError("Write the page content", 400, "PAGE_BODY_REQUIRED");
    return;
  }
  if (!state.documentKey && !state.url) {
    throw new AppError("Upload a file or paste a link", 400, "MATERIAL_CONTENT_REQUIRED");
  }
};

const nextSortOrder = async (section: string) => {
  const last = await prisma.onboardingMaterial.findFirst({
    where: { section: section as OnboardingMaterial["section"] },
    orderBy: { sortOrder: "desc" },
    select: { sortOrder: true },
  });
  return (last?.sortOrder ?? -1) + 1;
};

export const createOnboardingMaterial = async (data: CreateOnboardingMaterialInput, file?: Express.Multer.File) => {
  const isPage = data.type === "PAGE";
  const useFile = !isPage && !!file;

  assertHasContent({
    type: data.type,
    documentKey: useFile ? "pending" : null,
    url: !isPage && !useFile ? data.url ?? null : null,
    body: isPage ? data.body ?? null : null,
  });

  const documentKey = useFile ? await uploadFileToS3(fileKeyFor(file!), file!.buffer, file!.mimetype) : null;

  try {
    const material = await prisma.onboardingMaterial.create({
      data: {
        title: data.title,
        description: data.description ?? null,
        type: data.type,
        section: data.section,
        documentKey,
        url: !isPage && !useFile ? data.url ?? null : null,
        body: isPage ? data.body ?? null : null,
        isRequired: data.isRequired,
        requiresAcknowledgement: data.requiresAcknowledgement,
        estimatedMinutes: data.estimatedMinutes ?? null,
        sortOrder: data.sortOrder ?? (await nextSortOrder(data.section)),
        isActive: data.isActive ?? true,
      },
    });
    return presentMaterial(material);
  } catch (error) {
    if (documentKey) await deleteFromStorage(documentKey).catch(() => undefined);
    throw error;
  }
};

export const getOnboardingMaterials = async ({ includeArchived = false } = {}) => {
  const materials = await prisma.onboardingMaterial.findMany({
    where: includeArchived ? {} : { isActive: true },
    orderBy: [{ section: "asc" }, { sortOrder: "asc" }, { createdAt: "asc" }],
  });
  return Promise.all(materials.map(presentMaterial));
};

export const updateOnboardingMaterial = async (
  id: string,
  data: UpdateOnboardingMaterialInput,
  file?: Express.Multer.File
) => {
  const existing = await prisma.onboardingMaterial.findUnique({ where: { id } });
  if (!existing) throw new AppError("Onboarding material not found", 404, "MATERIAL_NOT_FOUND");

  const type = data.type ?? existing.type;
  const isPage = type === "PAGE";

  // Work out the content after this change.
  let documentKey = existing.documentKey;
  let url = data.url !== undefined ? data.url : existing.url;
  let body = data.body !== undefined ? data.body : existing.body;
  const dropFile = isPage || data.removeFile || (data.url && !file);

  if (dropFile) documentKey = null;
  if (isPage) url = null;
  else body = null;

  const newKey = !isPage && file ? fileKeyFor(file) : null;
  if (newKey) {
    documentKey = newKey;
    url = null;
  }

  assertHasContent({ type, documentKey, url, body });

  if (newKey) await uploadFileToS3(newKey, file!.buffer, file!.mimetype);

  let material: OnboardingMaterial;
  try {
    material = await prisma.onboardingMaterial.update({
      where: { id },
      data: {
        ...(data.title !== undefined && { title: data.title }),
        ...(data.description !== undefined && { description: data.description }),
        ...(data.section !== undefined && { section: data.section }),
        ...(data.isRequired !== undefined && { isRequired: data.isRequired }),
        ...(data.requiresAcknowledgement !== undefined && { requiresAcknowledgement: data.requiresAcknowledgement }),
        ...(data.estimatedMinutes !== undefined && { estimatedMinutes: data.estimatedMinutes }),
        ...(data.sortOrder !== undefined && { sortOrder: data.sortOrder }),
        ...(data.isActive !== undefined && { isActive: data.isActive }),
        type,
        documentKey,
        url,
        body,
      },
    });
  } catch (error) {
    if (newKey) await deleteFromStorage(newKey).catch(() => undefined);
    throw error;
  }

  // The old file is no longer used.
  if (existing.documentKey && existing.documentKey !== documentKey) {
    await deleteFromStorage(existing.documentKey).catch((error) =>
      console.warn("Could not delete the old onboarding file:", error)
    );
  }

  return presentMaterial(material);
};

/** Sets the order of materials to the order of `ids`. */
export const reorderOnboardingMaterials = async (ids: string[]) => {
  await prisma.$transaction(
    ids.map((id, index) => prisma.onboardingMaterial.update({ where: { id }, data: { sortOrder: index } }))
  );
};

/**
 * Deletes a material nobody has worked on yet. Once anyone has completed or signed it,
 * it is archived instead, so their records (and sign-offs) are kept.
 */
export const deleteOnboardingMaterial = async (id: string) => {
  const material = await prisma.onboardingMaterial.findUnique({ where: { id } });
  if (!material) throw new AppError("Onboarding material not found", 404, "MATERIAL_NOT_FOUND");

  const used = await prisma.onboardingProgress.count({
    where: { materialId: id, OR: [{ completedAt: { not: null } }, { acknowledgedAt: { not: null } }] },
  });

  if (used > 0) {
    await prisma.onboardingMaterial.update({ where: { id }, data: { isActive: false } });
    return { archived: true, usedBy: used };
  }

  await prisma.onboardingMaterial.delete({ where: { id } });
  if (material.documentKey) {
    await deleteFromStorage(material.documentKey).catch((error) =>
      console.warn("Could not delete the onboarding file:", error)
    );
  }
  return { archived: false, usedBy: 0 };
};
