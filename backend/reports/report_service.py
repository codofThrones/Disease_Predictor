"""
Diagnosis AI — PDF Report Generation Service
Generates professional medical diagnostic reports using reportlab.
"""

import logging
from datetime import datetime, timezone
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch, mm
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle,
    HRFlowable, KeepTogether
)
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT

from app.config import settings

logger = logging.getLogger("diagnosis_ai.reports")

# ── Colors ──
DARK_NAVY = colors.HexColor("#0a0e27")
ACCENT_TEAL = colors.HexColor("#00d4ff")
MEDIUM_GRAY = colors.HexColor("#666666")
LIGHT_BG = colors.HexColor("#f8f9fa")
WHITE = colors.white
TABLE_HEADER_BG = colors.HexColor("#1a1f3a")
TABLE_ALT_ROW = colors.HexColor("#f0f4ff")


def _create_styles():
    """Create custom paragraph styles for the report."""
    styles = getSampleStyleSheet()

    styles.add(ParagraphStyle(
        name="ReportTitle",
        parent=styles["Title"],
        fontSize=24,
        textColor=DARK_NAVY,
        spaceAfter=6,
        alignment=TA_CENTER,
    ))
    styles.add(ParagraphStyle(
        name="ReportSubtitle",
        parent=styles["Normal"],
        fontSize=11,
        textColor=MEDIUM_GRAY,
        alignment=TA_CENTER,
        spaceAfter=20,
    ))
    styles.add(ParagraphStyle(
        name="SectionHeader",
        parent=styles["Heading2"],
        fontSize=14,
        textColor=DARK_NAVY,
        spaceBefore=16,
        spaceAfter=8,
        borderWidth=0,
    ))
    styles.add(ParagraphStyle(
        name="BodyText2",
        parent=styles["Normal"],
        fontSize=10,
        textColor=colors.HexColor("#333333"),
        spaceAfter=4,
        leading=14,
    ))
    styles.add(ParagraphStyle(
        name="Disclaimer",
        parent=styles["Normal"],
        fontSize=8,
        textColor=MEDIUM_GRAY,
        alignment=TA_CENTER,
        spaceBefore=20,
        italic=True,
    ))

    return styles


def generate_report(
    prediction_data: dict,
    output_filename: str,
) -> str:
    """
    Generate a PDF medical report.
    
    Args:
        prediction_data: Dict containing all prediction info
        output_filename: Name for the output PDF file
    
    Returns:
        Full path to the generated PDF file.
    """
    output_dir = settings.reports_path
    output_path = output_dir / output_filename

    doc = SimpleDocTemplate(
        str(output_path),
        pagesize=A4,
        leftMargin=20 * mm,
        rightMargin=20 * mm,
        topMargin=20 * mm,
        bottomMargin=20 * mm,
    )

    styles = _create_styles()
    elements = []

    # ── Header ──
    elements.append(Paragraph("Diagnosis AI", styles["ReportTitle"]))
    elements.append(Paragraph(
        "AI-Powered Diagnostic Support Report",
        styles["ReportSubtitle"]
    ))
    elements.append(HRFlowable(
        width="100%", thickness=2, color=ACCENT_TEAL,
        spaceBefore=0, spaceAfter=16
    ))

    # Report metadata
    report_time = datetime.now(timezone.utc).strftime("%B %d, %Y at %H:%M UTC")
    elements.append(Paragraph(
        f"<b>Report Generated:</b> {report_time}",
        styles["BodyText2"]
    ))
    elements.append(Paragraph(
        f"<b>Model Used:</b> {prediction_data.get('model_used', 'N/A').replace('_', ' ').title()}",
        styles["BodyText2"]
    ))
    elements.append(Spacer(1, 10))

    # ── Patient Demographics ──
    elements.append(Paragraph("Patient Information", styles["SectionHeader"]))
    elements.append(HRFlowable(width="100%", thickness=0.5, color=MEDIUM_GRAY, spaceAfter=8))

    input_data = prediction_data.get("input_json", {})
    age = input_data.get("age", "N/A")
    gender = "Male" if input_data.get("gender", 0) == 1 else "Female"

    demo_data = [
        ["Age", str(age)],
        ["Gender", gender],
    ]
    demo_table = Table(demo_data, colWidths=[120, 350])
    demo_table.setStyle(TableStyle([
        ("TEXTCOLOR", (0, 0), (0, -1), DARK_NAVY),
        ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, -1), 10),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
        ("TOPPADDING", (0, 0), (-1, -1), 4),
    ]))
    elements.append(demo_table)
    elements.append(Spacer(1, 10))

    # ── Symptoms Summary ──
    elements.append(Paragraph("Reported Symptoms", styles["SectionHeader"]))
    elements.append(HRFlowable(width="100%", thickness=0.5, color=MEDIUM_GRAY, spaceAfter=8))

    symptoms = input_data.get("symptoms", {})
    active_symptoms = [
        name.replace("_", " ") for name, data in symptoms.items()
        if data.get("present", 0) == 1
    ]

    if active_symptoms:
        symptom_rows = [["Symptom", "Severity"]]
        for name in active_symptoms:
            raw_name = name.replace(" ", "_")
            sev = symptoms.get(raw_name, symptoms.get(name.replace(" ", "_"), {})).get("severity", 0)
            severity_label = ["None", "Mild", "Moderate", "Severe"][min(sev, 3)]
            symptom_rows.append([name, severity_label])

        sym_table = Table(symptom_rows, colWidths=[300, 170])
        sym_table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), TABLE_HEADER_BG),
            ("TEXTCOLOR", (0, 0), (-1, 0), WHITE),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 9),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
            ("TOPPADDING", (0, 0), (-1, -1), 4),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [WHITE, TABLE_ALT_ROW]),
            ("GRID", (0, 0), (-1, -1), 0.5, MEDIUM_GRAY),
        ]))
        elements.append(sym_table)
    else:
        elements.append(Paragraph("No active symptoms reported.", styles["BodyText2"]))

    elements.append(Spacer(1, 12))

    # ── Primary Prediction ──
    elements.append(Paragraph("AI Diagnostic Assessment", styles["SectionHeader"]))
    elements.append(HRFlowable(width="100%", thickness=0.5, color=MEDIUM_GRAY, spaceAfter=8))

    predicted_disease = prediction_data.get("predicted_disease", "N/A")
    confidence = prediction_data.get("confidence", 0)
    confidence_pct = f"{confidence * 100:.1f}%"

    elements.append(Paragraph(
        f"<b>Predicted Condition:</b> {predicted_disease}",
        styles["BodyText2"]
    ))
    elements.append(Paragraph(
        f"<b>Confidence Score:</b> {confidence_pct}",
        styles["BodyText2"]
    ))
    elements.append(Spacer(1, 8))

    # ── Top Alternative Diagnoses ──
    top_preds = prediction_data.get("top_predictions", [])
    if len(top_preds) > 1:
        elements.append(Paragraph("Alternative Diagnoses", styles["SectionHeader"]))
        elements.append(HRFlowable(width="100%", thickness=0.5, color=MEDIUM_GRAY, spaceAfter=8))

        alt_rows = [["Rank", "Condition", "Probability"]]
        for i, tp in enumerate(top_preds[:5], 1):
            prob_pct = f"{tp.get('probability', 0) * 100:.1f}%"
            alt_rows.append([str(i), tp.get("disease", "N/A"), prob_pct])

        alt_table = Table(alt_rows, colWidths=[50, 320, 100])
        alt_table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), TABLE_HEADER_BG),
            ("TEXTCOLOR", (0, 0), (-1, 0), WHITE),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 9),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
            ("TOPPADDING", (0, 0), (-1, -1), 4),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [WHITE, TABLE_ALT_ROW]),
            ("GRID", (0, 0), (-1, -1), 0.5, MEDIUM_GRAY),
            ("ALIGN", (0, 0), (0, -1), "CENTER"),
            ("ALIGN", (2, 0), (2, -1), "CENTER"),
        ]))
        elements.append(alt_table)

    elements.append(Spacer(1, 12))

    # ── Recommendation ──
    elements.append(Paragraph("Recommendation", styles["SectionHeader"]))
    elements.append(HRFlowable(width="100%", thickness=0.5, color=MEDIUM_GRAY, spaceAfter=8))

    recommendation = prediction_data.get("recommendation", "Consult a physician.")
    elements.append(Paragraph(recommendation, styles["BodyText2"]))

    # Specialist info
    metadata = prediction_data.get("metadata", {})
    specialist = metadata.get("specialist", "General Medicine")
    elements.append(Paragraph(
        f"<b>Recommended Specialist:</b> {specialist}",
        styles["BodyText2"]
    ))

    elements.append(Spacer(1, 20))

    # ── Disclaimer ──
    elements.append(HRFlowable(
        width="100%", thickness=1, color=MEDIUM_GRAY,
        spaceBefore=10, spaceAfter=10
    ))
    elements.append(Paragraph(
        "DISCLAIMER: This report is generated by an AI-powered diagnostic support tool. "
        "It is NOT a medical diagnosis or prescription. The predictions are based on "
        "statistical models and should be used for informational purposes only. "
        "Always consult a qualified healthcare professional for medical advice, "
        "diagnosis, and treatment.",
        styles["Disclaimer"]
    ))
    elements.append(Paragraph(
        f"© {datetime.now().year} Diagnosis AI — Diagnostic Support System",
        styles["Disclaimer"]
    ))

    # Build PDF
    doc.build(elements)
    logger.info(f"Report generated: {output_path}")

    return str(output_path)
