import { Router } from "express";

import { authenticate } from "../../middlewares/auth.ts";
import { requireRoles } from "../../middlewares/role.ts";
import upload from "../../middlewares/upload.ts";
import {
  acknowledgeController,
  createOnboardingMaterialController,
  deleteOnboardingMaterialController,
  getAssignmentController,
  getOnboardingConfigController,
  getMyOnboardingController,
  getOnboardingMaterialsController,
  listAssignmentsController,
  listCandidatesController,
  markCompleteController,
  markOpenedController,
  removeAssignmentController,
  reorderOnboardingMaterialsController,
  startOnboardingController,
  undoCompleteController,
  updateAssignmentController,
  updateOnboardingMaterialController,
} from "./onboarding.controller.ts";

const onboardingRouter = Router();
const staff = requireRoles("admin", "hr");

onboardingRouter.use(authenticate);

// Library: everyone reads it; admin/HR manage it.
onboardingRouter.get("/config", staff, getOnboardingConfigController);
onboardingRouter.get("/materials", getOnboardingMaterialsController);
onboardingRouter.post("/materials", staff, upload.single("document"), createOnboardingMaterialController);
onboardingRouter.patch("/materials/reorder", staff, reorderOnboardingMaterialsController);
onboardingRouter.patch("/materials/:id", staff, upload.single("document"), updateOnboardingMaterialController);
onboardingRouter.delete("/materials/:id", staff, deleteOnboardingMaterialController);

// The signed-in employee's own checklist.
onboardingRouter.get("/me", getMyOnboardingController);
onboardingRouter.post("/me/materials/:materialId/open", markOpenedController);
onboardingRouter.post("/me/materials/:materialId/complete", markCompleteController);
onboardingRouter.delete("/me/materials/:materialId/complete", undoCompleteController);
onboardingRouter.post("/me/materials/:materialId/acknowledge", acknowledgeController);

// Team progress: admin/HR see everyone, managers their direct reports.
onboardingRouter.get("/assignments", requireRoles("admin", "hr", "manager"), listAssignmentsController);
onboardingRouter.get("/assignments/:employeeId", requireRoles("admin", "hr", "manager"), getAssignmentController);
onboardingRouter.get("/candidates", staff, listCandidatesController);
onboardingRouter.post("/assignments", staff, startOnboardingController);
onboardingRouter.patch("/assignments/:employeeId", staff, updateAssignmentController);
onboardingRouter.delete("/assignments/:employeeId", staff, removeAssignmentController);

export default onboardingRouter;
