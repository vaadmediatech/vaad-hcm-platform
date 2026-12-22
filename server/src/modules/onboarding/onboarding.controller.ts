import { Request, Response } from "express";
import { z } from "zod";

import { isStorageConfigured } from "../../config/storage.ts";
import { User } from "../employees/employee.service.ts";
import {
  acknowledgeMaterial,
  getEmployeeOnboarding,
  getMyOnboarding,
  listOnboardingAssignments,
  listOnboardingCandidates,
  markMaterialComplete,
  markMaterialOpened,
  removeOnboardingAssignment,
  startOnboarding,
  undoMaterialComplete,
  updateOnboardingAssignment,
} from "./onboarding.progress.service.ts";
import {
  createOnboardingMaterial,
  deleteOnboardingMaterial,
  getOnboardingMaterials,
  reorderOnboardingMaterials,
  updateOnboardingMaterial,
} from "./onboarding.service.ts";
import {
  acknowledgeSchema,
  createOnboardingMaterialSchema,
  listAssignmentsSchema,
  reorderMaterialsSchema,
  startOnboardingSchema,
  updateAssignmentSchema,
  updateOnboardingMaterialSchema,
} from "./onboarding.validation.ts";

const idParam = z.string().min(1, "Invalid ID");
const employeeIdParam = z.uuid("Invalid employee ID");
const currentUser = (req: Request) => req.user as User;
const isStaff = (req: Request) => ["admin", "hr"].includes(currentUser(req).role);

// ---- Library ---------------------------------------------------------------

export const createOnboardingMaterialController = async (req: Request, res: Response) => {
  const data = createOnboardingMaterialSchema.parse(req.body);
  const material = await createOnboardingMaterial(data, req.file);
  return res.status(201).json({ success: true, message: "Material added", data: material });
};

export const getOnboardingMaterialsController = async (req: Request, res: Response) => {
  // Archived materials are only listed for admin/HR, who manage the library.
  const includeArchived = isStaff(req) && req.query.includeArchived === "true";
  const materials = await getOnboardingMaterials({ includeArchived });
  return res.status(200).json({ success: true, message: "Onboarding materials retrieved", data: materials });
};

export const updateOnboardingMaterialController = async (req: Request, res: Response) => {
  const id = idParam.parse(req.params.id);
  const data = updateOnboardingMaterialSchema.parse(req.body);
  const material = await updateOnboardingMaterial(id, data, req.file);
  return res.status(200).json({ success: true, message: "Material updated", data: material });
};

export const reorderOnboardingMaterialsController = async (req: Request, res: Response) => {
  const { ids } = reorderMaterialsSchema.parse(req.body);
  await reorderOnboardingMaterials(ids);
  return res.status(200).json({ success: true, message: "Order saved" });
};

export const deleteOnboardingMaterialController = async (req: Request, res: Response) => {
  const id = idParam.parse(req.params.id);
  const result = await deleteOnboardingMaterial(id);
  return res.status(200).json({
    success: true,
    message: result.archived
      ? "Archived: people have already completed it, so their records are kept"
      : "Material deleted",
    data: result,
  });
};

/** What the library form can offer: uploads need cloud storage. */
export const getOnboardingConfigController = async (_req: Request, res: Response) =>
  res.status(200).json({ success: true, message: null, data: { fileUploads: isStorageConfigured() } });

// ---- My onboarding ---------------------------------------------------------

export const getMyOnboardingController = async (req: Request, res: Response) => {
  const data = await getMyOnboarding(currentUser(req));
  return res.status(200).json({ success: true, message: null, data });
};

export const markOpenedController = async (req: Request, res: Response) => {
  await markMaterialOpened(currentUser(req), idParam.parse(req.params.materialId));
  return res.status(200).json({ success: true, message: null });
};

export const markCompleteController = async (req: Request, res: Response) => {
  const data = await markMaterialComplete(currentUser(req), idParam.parse(req.params.materialId));
  return res.status(200).json({ success: true, message: "Marked as done", data });
};

export const undoCompleteController = async (req: Request, res: Response) => {
  const data = await undoMaterialComplete(currentUser(req), idParam.parse(req.params.materialId));
  return res.status(200).json({ success: true, message: "Marked as not done", data });
};

export const acknowledgeController = async (req: Request, res: Response) => {
  const { fullName } = acknowledgeSchema.parse(req.body);
  const data = await acknowledgeMaterial(currentUser(req), idParam.parse(req.params.materialId), fullName, req.ip);
  return res.status(200).json({ success: true, message: "Signed off", data });
};

// ---- Team progress ---------------------------------------------------------

export const listAssignmentsController = async (req: Request, res: Response) => {
  const filters = listAssignmentsSchema.parse(req.query);
  const data = await listOnboardingAssignments(currentUser(req), filters);
  return res.status(200).json({ success: true, message: null, data });
};

export const getAssignmentController = async (req: Request, res: Response) => {
  const data = await getEmployeeOnboarding(currentUser(req), employeeIdParam.parse(req.params.employeeId));
  return res.status(200).json({ success: true, message: null, data });
};

export const listCandidatesController = async (req: Request, res: Response) => {
  const search = z.string().trim().max(100).optional().parse(req.query.search);
  const data = await listOnboardingCandidates(search);
  return res.status(200).json({ success: true, message: null, data });
};

export const startOnboardingController = async (req: Request, res: Response) => {
  const input = startOnboardingSchema.parse(req.body);
  const data = await startOnboarding(currentUser(req), input);
  return res.status(201).json({
    success: true,
    message: data.started.length === 1 ? "Onboarding started" : `Onboarding started for ${data.started.length} people`,
    data,
  });
};

export const updateAssignmentController = async (req: Request, res: Response) => {
  const { dueDate } = updateAssignmentSchema.parse(req.body);
  const data = await updateOnboardingAssignment(employeeIdParam.parse(req.params.employeeId), dueDate);
  return res.status(200).json({ success: true, message: "Due date updated", data });
};

export const removeAssignmentController = async (req: Request, res: Response) => {
  await removeOnboardingAssignment(employeeIdParam.parse(req.params.employeeId));
  return res.status(200).json({ success: true, message: "Onboarding removed" });
};
