import { Router } from "express";
import { authenticate } from "../../middlewares/auth.ts";
import { asyncHandler } from "../../utils/asyncHandler.ts";
import {
    getBrandingController,
    getIntegrationStatusController,
    getMyNotificationPreferencesController,
    getMySecurityOverviewController,
    getOrganizationController,
    removeMyAvatarController,
    removeOrganizationLogoController,
    sendTestEmailController,
    UpdateMyProfileAvatarController,
    UpdateMyProfileController,
    updateMyNotificationPreferencesController,
    updateOrganizationController,
    uploadOrganizationLogoController,
} from "./settings.controller.ts";
import imageUpload from "../../middlewares/imageUpload.ts";
import { requireRoles } from "../../middlewares/role.ts";

const settingRouter = Router();

settingRouter.patch( "/profile", authenticate, asyncHandler(UpdateMyProfileController));
// Photos are resized in the browser before upload, so 2 MB is plenty.
settingRouter.patch( "/profile/avatar", authenticate, imageUpload.single("avatar"), asyncHandler(UpdateMyProfileAvatarController));
settingRouter.delete("/profile/avatar", authenticate, asyncHandler(removeMyAvatarController));

settingRouter.get("/notifications", authenticate, asyncHandler(getMyNotificationPreferencesController));
settingRouter.put("/notifications", authenticate, asyncHandler(updateMyNotificationPreferencesController));

settingRouter.get("/security", authenticate, asyncHandler(getMySecurityOverviewController));

settingRouter.get("/integrations", authenticate, requireRoles("admin", "hr"), asyncHandler(getIntegrationStatusController));
settingRouter.post("/integrations/email/test", authenticate, requireRoles("admin", "hr"), asyncHandler(sendTestEmailController));
settingRouter.get( "/organization", authenticate, asyncHandler(getOrganizationController));
settingRouter.patch( "/organization", authenticate, requireRoles("admin", "hr"), asyncHandler(updateOrganizationController));
settingRouter.patch("/organization/logo", authenticate, requireRoles("admin", "hr"), imageUpload.single("logo"), asyncHandler(uploadOrganizationLogoController));
settingRouter.delete("/organization/logo", authenticate, requireRoles("admin", "hr"), asyncHandler(removeOrganizationLogoController));
// Public: company name and logo for the login page. Nothing else is exposed.
settingRouter.get("/branding", asyncHandler(getBrandingController));

export default settingRouter;