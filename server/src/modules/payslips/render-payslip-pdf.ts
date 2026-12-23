import PDFDocument from "pdfkit";
import { join } from "node:path";
import { PayslipPdfInput } from "./payslips.types.ts";


const money = new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    currencyDisplay: "code",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
});

const periodFormat = new Intl.DateTimeFormat("en-NG", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
});

export async function renderPayslipPdf(
    input: PayslipPdfInput,
    assetsDir = join(process.cwd(), "assets")
): Promise<Buffer> {
    const period = periodFormat.format(
        new Date(Date.UTC(input.year, input.month - 1, 1))
    );

    const pdf = new PDFDocument({
        size: "A4",
        margin: 48,
        info: {
            Title: `VAAD Payslip - ${period}`,
            Author: "VAAD HR",
        },
    });

    const regular = "Poppins";
    const semibold = "Poppins-SemiBold";
    const ink = "#172033";
    const muted = "#526073";
    const divider = "#E5E7EB";
    const accent = "#214E45";

    const left = pdf.page.margins.left;
    const right = pdf.page.width - pdf.page.margins.right;
    const width = right - left;
    const amountWidth = 160;
    const labelWidth = width - amountWidth - 16;

    pdf.registerFont(regular, join(assetsDir, "fonts", "Poppins-Regular.ttf"));
    pdf.registerFont(semibold, join(assetsDir, "fonts", "Poppins-SemiBold.ttf"));

    let y = 48;

    function drawDivider(at: number) {
        pdf.save()
            .moveTo(left, at)
            .lineTo(right, at)
            .lineWidth(0.5)
            .stroke(divider)
            .restore();
    }

    function ensureSpace(height: number) {
        const bottom = pdf.page.height - pdf.page.margins.bottom;

        if (y + height > bottom) {
            pdf.addPage();
            y = pdf.page.margins.top;
        }
    }

    function drawHeading(label: string) {
        ensureSpace(44);
        pdf.font(semibold)
            .fontSize(8)
            .fillColor(muted)
            .text(label, left, y, { characterSpacing: 1 });

        y += 20;
    }

    function drawRow(label: string, amount: string, subtotal = false) {
        const formattedAmount = money.format(Number(amount));

        pdf.font(subtotal ? semibold : regular).fontSize(9.5);
        const height = Math.max(
            pdf.heightOfString(label, { width: labelWidth }),
            pdf.heightOfString(formattedAmount, { width: amountWidth })
        );

        ensureSpace(height + 14);

        if (subtotal) {
            drawDivider(y);
            y += 6;
        }

        pdf.fillColor(ink)
            .text(label, left, y, { width: labelWidth })
            .text(formattedAmount, right - amountWidth, y, {
                width: amountWidth,
                align: "right",
            });

        y += height + 7;
    }

    // Header: the company logo from settings on a white tile, or the built-in logo.
    pdf.roundedRect(left, y, width, 76, 8).fill(ink);

    // openImage exists at runtime but is missing from @types/pdfkit. It parses the image up
    // front, so a broken file falls back to the default before anything is drawn.
    const openImage = (pdf as unknown as { openImage: (src: Buffer) => unknown }).openImage.bind(pdf);
    let companyLogo: unknown = null;
    if (input.companyLogo) {
        try {
            companyLogo = openImage(input.companyLogo);
        } catch (error) {
            console.warn("Company logo could not be embedded; using the default:", error);
        }
    }

    // Both logos sit on a white tile: the built-in one is dark and vanishes on the navy band.
    pdf.roundedRect(left + 12, y + 12, 158, 52, 6).fill("#FFFFFF");
    pdf.image((companyLogo as Buffer | null) ?? join(assetsDir, "vaad_logo.png"), left + 20, y + 16, {
        fit: [142, 44],
        align: "center",
        valign: "center",
    });

    pdf.font(semibold)
        .fontSize(20)
        .fillColor("#FFFFFF")
        .text("Payslip", right - 196, y + 13, {
            width: 180,
            align: "right",
        });

    pdf.font(regular)
        .fontSize(9)
        .fillColor("#CBD5E1")
        .text(period, right - 196, y + 45, {
            width: 180,
            align: "right",
        });

    // Employee details
    y += 96;
    pdf.font(semibold)
        .fontSize(13)
        .fillColor(ink)
        .text(input.employeeName, left, y, { width });

    y = pdf.y + 2;

    if (input.jobTitle) {
        pdf.font(regular).fontSize(9.5).fillColor(muted).text(input.jobTitle, left, y, { width });
        y = pdf.y;
    }
    y += 12;

    // Two columns of facts: who, and how they were paid.
    const dateFormat = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Lagos" });
    const lastDay = new Date(Date.UTC(input.year, input.month, 0)).getUTCDate();
    const shortMonth = new Intl.DateTimeFormat("en-NG", { month: "short", timeZone: "UTC" }).format(new Date(Date.UTC(input.year, input.month - 1, 1)));
    const leftFacts: [string, string | null | undefined][] = [
        ["Employee ID", input.employeeNumber],
        ["Department", input.departmentNames.join(", ") || null],
        ["PAYE ID", input.payeId],
    ];
    const rightFacts: [string, string | null | undefined][] = [
        ["Pay period", `1 – ${lastDay} ${shortMonth} ${input.year}`],
        ["Paid on", input.paidOn ? dateFormat.format(input.paidOn) : null],
        ["Paid to", [input.bankName, input.accountNumber].filter(Boolean).join("  ") || null],
    ];

    const columnWidth = (width - 24) / 2;
    const factsTop = y;
    const drawFacts = (facts: [string, string | null | undefined][], x: number) => {
        let rowY = factsTop;
        for (const [label, value] of facts) {
            if (!value) continue;
            pdf.font(regular).fontSize(8).fillColor(muted).text(label.toUpperCase(), x, rowY, { width: columnWidth, characterSpacing: 0.6 });
            pdf.font(semibold).fontSize(9.5).fillColor(ink).text(value, x, pdf.y + 1, { width: columnWidth });
            rowY = pdf.y + 8;
        }
        return rowY;
    };
    y = Math.max(drawFacts(leftFacts, left), drawFacts(rightFacts, left + columnWidth + 24));

    drawDivider(y);
    y += 14;

    drawHeading("SALARY BREAKDOWN");
    for (const component of input.components) {
        drawRow(component.label, component.amount);
    }
    drawRow("Monthly Gross Salary", input.monthlyGross, true);

    if (input.earnings.length > 0) {
        y += 12;
        drawHeading("ADDITIONAL EARNINGS");

        for (const earning of input.earnings) {
            drawRow(earning.label, earning.amount);
        }
    }

    drawRow("Gross Pay", input.grossPay, true);

    y += 12;
    drawHeading("DEDUCTIONS");
    drawRow("PAYE", input.paye);
    drawRow("Other Deductions", input.otherDeductions);

    y += 12;
    ensureSpace(56);
    pdf.roundedRect(left, y, width, 56, 8)
        .fillAndStroke("#F2F7F5", "#DFE9E4");

    pdf.font(semibold)
        .fontSize(10)
        .fillColor(accent)
        .text("Net Pay", left + 16, y + 20);

    pdf.fontSize(18)
        .text(money.format(Number(input.netPay)), right - 236, y + 13, {
            width: 220,
            align: "right",
        });

    // Footer
    y += 76;
    ensureSpace(30);
    pdf.font(regular)
        .fontSize(7.5)
        .fillColor(muted)
        .text(
            `This payslip is confidential and was generated by VAAD HR on ${new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Lagos" }).format(new Date())}. Contact HR about any discrepancy.`,
            left,
            y,
            { width, align: "center" }
        );

    pdf.end();

    const chunks: Buffer[] = [];
    for await (const chunk of pdf) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }

    return Buffer.concat(chunks);
}