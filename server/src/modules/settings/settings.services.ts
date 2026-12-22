import { randomUUID } from "crypto";
import prisma from "../../config/prisma.ts";
import { deleteFromStorage, downloadFromStorage, getAvatarUrl, uploadFileToS3 } from "../../config/storage.ts";
import { AppError } from "../../errors/appError.ts";
import { User } from "../employees/employee.service.ts";
import { UpdateMyProfileInput } from "./settings.types.ts";
import { UpdateOrganizationInput } from "./settings.validator.ts";

export const UpdateMyProfile = async (
    user: User,
    data: UpdateMyProfileInput
) => {

    const employee = await prisma.employee.findUnique({
        where: {
            id: user.id,
        },
        select: {
            id: true,
            email: true,
        },
    });

    if (!employee) {
        throw new AppError(
            "Employee profile not found",
            404,
            "EMPLOYEE_PROFILE_NOT_FOUND"
        );
    }

    // The sign-in email and job title are HR records: only admin/HR may change their own.
    const isHrStaff = user.role === "admin" || user.role === "hr";
    if (!isHrStaff && data.email !== undefined && data.email !== employee.email) {
        throw new AppError(
            "Your sign-in email is managed by HR. Ask HR to change it.",
            403,
            "EMAIL_CHANGE_NOT_ALLOWED"
        );
    }
    if (!isHrStaff && data.job_title !== undefined) {
        throw new AppError(
            "Your job title is managed by HR.",
            403,
            "JOB_TITLE_CHANGE_NOT_ALLOWED"
        );
    }

    // Check if email is being changed
    if (data.email && data.email !== employee.email) {
        const existingEmployee = await prisma.employee.findFirst({
            where: {
                email: data.email,
                id: {
                    not: user.id,
                },
            },
            select: {
                id: true,
            },
        });

        if (existingEmployee) {
            throw new AppError(
                "Email address is already in use",
                409,
                "EMAIL_ALREADY_EXISTS"
            );
        }
    }

    const updatedEmployee = await prisma.employee.update({
        where: {
            id: user.id,
        },
        data: {
            ...(data.first_name !== undefined && {
                first_name: data.first_name,
            }),

            ...(data.middle_name !== undefined && {
                middle_name: data.middle_name || null,
            }),

            ...(data.last_name !== undefined && {
                last_name: data.last_name,
            }),

            ...(data.email !== undefined && {
                email: data.email,
            }),

            ...(data.phone !== undefined && {
                phone: data.phone || null,
            }),

            ...(data.job_title !== undefined && {
                job_title: data.job_title,
            }),
        },
        select: {
            id: true,
            employee_code: true,
            first_name: true,
            last_name: true,
            middle_name: true,
            email: true,
            phone: true,
            job_title: true,
            avatar_url: true,
        },
    });
    return {
        id: updatedEmployee.id,
        employee_code: updatedEmployee.employee_code,
        full_name: `${updatedEmployee.first_name} ${updatedEmployee.last_name}`,
        avatar_url: await getAvatarUrl(updatedEmployee.avatar_url),
        personal: {
            first_name: updatedEmployee.first_name,
            last_name: updatedEmployee.last_name,
            middle_name: updatedEmployee.middle_name,
            email: updatedEmployee.email,
            phone: updatedEmployee.phone,
        },

        employment: {
            job_title: updatedEmployee.job_title,
        },
    };

}

export const getOrganization = async () => {
    const organization = await prisma.organization.findFirst();

    if (!organization) {
        throw new AppError(
            "Organization not found",
            404,
            "ORGANIZATION_NOT_FOUND"
        );
    }

    return withSignedLogo(organization);
};


export const updateOrganizationSettings = async (
    data: UpdateOrganizationInput
) => {
    const organization = await prisma.organization.findFirst();

    if (!organization) {
        throw new AppError(
            "Organization not found",
            404,
            "ORGANIZATION_NOT_FOUND"
        );
    }

    // An empty field clears the value.
    data = Object.fromEntries(
        Object.entries(data).map(([key, value]) => [key, value === "" ? null : value])
    ) as UpdateOrganizationInput;

    const updatedOrganization = await prisma.organization.update({
        where: {
            id: organization.id,
        },

        data: {
            ...(data.name !== undefined && {
                name: data.name,
            }),

            ...(data.industry !== undefined && {
                industry: data.industry,
            }),

            ...(data.email !== undefined && {
                email: data.email,
            }),

            ...(data.company_size !== undefined && {
                company_size: data.company_size,
            }),

            ...(data.phone !== undefined && {
                phone: data.phone,
            }),

            ...(data.website !== undefined && {
                website: data.website,
            }),

            ...(data.street_address !== undefined && {
                street_address: data.street_address,
            }),

            ...(data.city !== undefined && {
                city: data.city,
            }),

            ...(data.state !== undefined && {
                state: data.state,
            }),

            ...(data.country !== undefined && {
                country: data.country,
            }),
        },
    });

    return withSignedLogo(updatedOrganization);
};


export const UpdateMyProfileAvatar = async (
    user: User,
    file: Express.Multer.File
) => {

    if (!file) {
        throw new AppError(
            "Profile image is required",
            400,
            "PROFILE_IMAGE_REQUIRED"
        );
    }

    const allowedMimeTypes = [
        "image/jpeg",
        "image/png",
        "image/webp",
    ];

    if (!allowedMimeTypes.includes(file.mimetype)) {
        throw new AppError(
            "Only JPG, PNG, and WEBP images are allowed",
            400,
            "INVALID_IMAGE_TYPE"
        );
    }

    const employee = await prisma.employee.findUnique({
        where: {
            id: user.id,
        },
        select: {
            id: true,
            avatar_url: true,
        },
    });

    if (!employee) {
        throw new AppError(
            "Employee profile not found",
            404,
            "EMPLOYEE_PROFILE_NOT_FOUND"
        );
    }

    const extensionMap: Record<string, string> = {
        "image/jpeg": "jpg",
        "image/png": "png",
        "image/webp": "webp",
    };

    const extension = extensionMap[file.mimetype];

    const key = `employees/profile-images/${employee.id}/${randomUUID()}.${extension}`;

    // Upload new image to S3
    await uploadFileToS3(
        key,
        file.buffer,
        file.mimetype
    );

    try {

        const updatedEmployee = await prisma.employee.update({
            where: {
                id: employee.id,
            },
            data: {
                avatar_url: key,
            },
            select: {
                id: true,
                employee_code: true,
                first_name: true,
                last_name: true,
                middle_name: true,
                email: true,
                phone: true,
                job_title: true,
                avatar_url: true,
            },
        });

        // Delete previous image from S3
        if (employee.avatar_url) {
            try {
                await deleteFromStorage(employee.avatar_url);
            } catch (error) {
                console.error(
                    "Failed to delete previous profile image:",
                    error
                );
            }
        }

        const avatarUrl = await getAvatarUrl(updatedEmployee.avatar_url);

        return {
            id: updatedEmployee.id,
            employee_code: updatedEmployee.employee_code,
            full_name: `${updatedEmployee.first_name} ${updatedEmployee.last_name}`,
            avatar_url: avatarUrl,
            personal: {
                first_name: updatedEmployee.first_name,
                last_name: updatedEmployee.last_name,
                middle_name: updatedEmployee.middle_name,
                email: updatedEmployee.email,
                phone: updatedEmployee.phone,
            },
            employment: {
                job_title: updatedEmployee.job_title,
            },
        };

    } catch (error) {

        // If database update fails after S3 upload,
        // remove the newly uploaded image.
        try {
            await deleteFromStorage(key);
        } catch (cleanupError) {
            console.error(
                "Failed to cleanup uploaded profile image:",
                cleanupError
            );
        }

        throw error;
    }
};


// ---------------------------------------------------------------------------
// Company logo
// ---------------------------------------------------------------------------

type OrganizationRecord = NonNullable<Awaited<ReturnType<typeof prisma.organization.findFirst>>>;

/** Swap the stored logo key for a short-lived signed URL (null if storage is unavailable). */
const withSignedLogo = async (organization: OrganizationRecord) => ({
    ...organization,
    logo_url: await getAvatarUrl(organization.logo_url),
});

const LOGO_TYPES: Record<string, { ext: string; matches: (b: Buffer) => boolean }> = {
    "image/png": {
        ext: "png",
        matches: (b) => b.length > 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
    },
    "image/jpeg": {
        ext: "jpg",
        matches: (b) => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
    },
    "image/webp": {
        ext: "webp",
        matches: (b) => b.length > 12 && b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP",
    },
};

/**
 * Replace the company logo. Only PNG, JPG and WEBP are accepted, checked against the
 * file's actual bytes (not just the type the browser claims). SVG is refused because
 * it can carry scripts. The previous logo is deleted after the new one is saved.
 */
export const uploadOrganizationLogo = async (file: Express.Multer.File | undefined) => {
    if (!file) {
        throw new AppError("Choose an image to upload", 400, "LOGO_REQUIRED");
    }

    const type = LOGO_TYPES[file.mimetype];
    if (!type || !type.matches(file.buffer)) {
        throw new AppError("The logo must be a PNG, JPG or WEBP image", 400, "INVALID_LOGO_TYPE");
    }

    const organization = await prisma.organization.findFirst();
    if (!organization) {
        throw new AppError("Organization not found", 404, "ORGANIZATION_NOT_FOUND");
    }

    const key = `organization/logo/${randomUUID()}.${type.ext}`;
    await uploadFileToS3(key, file.buffer, file.mimetype);

    let updated: OrganizationRecord;
    try {
        updated = await prisma.organization.update({
            where: { id: organization.id },
            data: { logo_url: key },
        });
    } catch (error) {
        await deleteFromStorage(key).catch(() => undefined);
        throw error;
    }

    if (organization.logo_url) {
        await deleteFromStorage(organization.logo_url).catch((error) =>
            console.warn("Could not delete the previous logo:", error)
        );
    }

    return withSignedLogo(updated);
};

/** Remove the company logo; the app falls back to the built-in mark. */
export const removeOrganizationLogo = async () => {
    const organization = await prisma.organization.findFirst();
    if (!organization) {
        throw new AppError("Organization not found", 404, "ORGANIZATION_NOT_FOUND");
    }

    const updated = await prisma.organization.update({
        where: { id: organization.id },
        data: { logo_url: null },
    });

    if (organization.logo_url) {
        await deleteFromStorage(organization.logo_url).catch((error) =>
            console.warn("Could not delete the logo file:", error)
        );
    }

    return withSignedLogo(updated);
};

/**
 * Public branding for the login page and app shell: the company name and logo only.
 * Never fails the page: with no organization row it returns nulls.
 */
export const getBranding = async () => {
    const organization = await prisma.organization.findFirst({
        select: { name: true, logo_url: true },
    });

    return {
        name: organization?.name ?? null,
        logo_url: await getAvatarUrl(organization?.logo_url),
    };
};

/** Logo bytes for PDFs, or null if there is none or it can't be read. */
export const getOrganizationLogoForPdf = async (): Promise<Buffer | null> => {
    const organization = await prisma.organization.findFirst({ select: { logo_url: true } });
    const key = organization?.logo_url;
    // PDFKit only embeds PNG and JPEG.
    if (!key || !/\.(png|jpe?g)$/i.test(key)) return null;

    try {
        return await downloadFromStorage(key);
    } catch (error) {
        console.warn("Could not load the company logo for a PDF:", error);
        return null;
    }
};
