import { Request, Response } from "express";
import { updateMyProfileValidator, updateNotificationPreferencesValidator, updateOrganizationValidator } from "./settings.validator.ts";
import { getIntegrationStatus, getMySecurityOverview, removeMyAvatar, sendTestEmail } from "./settings.account.ts";
import { getMyNotificationPreferences, updateMyNotificationPreferences } from "../notifications/notification.preferences.ts";
import { AppError } from "../../errors/appError.ts";
import { User } from "../employees/employee.service.ts";
import { getBranding, getOrganization, removeOrganizationLogo, UpdateMyProfile, UpdateMyProfileAvatar, updateOrganizationSettings, uploadOrganizationLogo } from "./settings.services.ts";


export const UpdateMyProfileController = async (req: Request, res: Response) => {

    // A ZodError becomes a 400 with per-field messages (middlewares/errorHandler.ts).
    const data = updateMyProfileValidator.parse(req.body);

    const updatedProfile = await UpdateMyProfile(req.user as User, data);

    return res.status(200).json({
        success: true,
        message: "Profile updated successfully",
        data: updatedProfile,
    });

}

export const getOrganizationController = async (
    req: Request,
    res: Response,
) => {

    const organization = await getOrganization();

    return res.status(200).json({
        success: true,
        message: "Organization fetched successfully",
        data: organization,
    });

};


export const updateOrganizationController = async (
    req: Request,
    res: Response,
) => {
    const organization = await updateOrganizationSettings(updateOrganizationValidator.parse(req.body));

    return res.status(200).json({
        success: true,
        message: "Organization updated successfully",
        data: organization,
    });
};



export const UpdateMyProfileAvatarController = async (
    req: Request,
    res: Response
) => {

    const user = req.user as User;

    const updatedProfile = await UpdateMyProfileAvatar(
        user,
        req.file!
    );

    return res.status(200).json({
        success: true,
        message: "Profile image updated successfully",
        data: updatedProfile,
    });
};


export const getBrandingController = async (_req: Request, res: Response) => {
    const branding = await getBranding();
    // Signed logo URLs last 15 minutes; let browsers reuse the response briefly.
    res.set("Cache-Control", "public, max-age=300");
    return res.status(200).json({ success: true, data: branding });
};

export const uploadOrganizationLogoController = async (req: Request, res: Response) => {
    const organization = await uploadOrganizationLogo(req.file);
    return res.status(200).json({
        success: true,
        message: "Company logo updated",
        data: organization,
    });
};

export const removeOrganizationLogoController = async (_req: Request, res: Response) => {
    const organization = await removeOrganizationLogo();
    return res.status(200).json({
        success: true,
        message: "Company logo removed",
        data: organization,
    });
};


/* ---------- Account: photo, notifications, security; workspace: integrations ---------- */

export const removeMyAvatarController = async (req: Request, res: Response) => {
    await removeMyAvatar(req.user!.id);
    return res.status(200).json({ success: true, message: "Profile photo removed", data: { avatar_url: null } });
};

export const getMyNotificationPreferencesController = async (req: Request, res: Response) => {
    const data = await getMyNotificationPreferences(req.user!.id);
    return res.status(200).json({ success: true, data });
};

export const updateMyNotificationPreferencesController = async (req: Request, res: Response) => {
    const { preferences } = updateNotificationPreferencesValidator.parse(req.body);
    const data = await updateMyNotificationPreferences(req.user!.id, preferences);
    return res.status(200).json({ success: true, message: "Notification settings saved", data });
};

export const getMySecurityOverviewController = async (req: Request, res: Response) => {
    const data = await getMySecurityOverview(req.user!.id);
    return res.status(200).json({ success: true, data });
};

export const getIntegrationStatusController = async (_req: Request, res: Response) => {
    return res.status(200).json({ success: true, data: getIntegrationStatus() });
};

export const sendTestEmailController = async (req: Request, res: Response) => {
    const data = await sendTestEmail(req.user!.id);
    return res.status(200).json({ success: true, message: `Test email sent to ${data.sentTo}`, data });
};
