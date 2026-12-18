const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });
const { GoogleGenAI } = require("@google/genai");

const apiKey = process.env.GEMINI_API_KEY;
const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;
let geminiCooldownUntil = 0;

/**
 * Deterministic engineering recommendation generator based on YOLOv8 detections.
 */
function buildDeterministicRecommendation(inspectionData = {}) {
  const classes = (inspectionData.detectedClasses || []).map((c) =>
    String(c || "").toLowerCase()
  );
  const score = Number(inspectionData.healthScore ?? 90);
  const status = String(inspectionData.healthStatus || "").toLowerCase();

  const hasDefectiveJoint = classes.some(
    (c) => c.includes("defective joint") || c.includes("crack") || c.includes("broken")
  );
  const hasMissingFastener = classes.some(
    (c) => c.includes("missing fastener") || c.includes("missing bolt")
  );
  const hasMissingDogscrew = classes.some((c) => c.includes("missing dogscrew"));
  const hasAnyDefect = hasDefectiveJoint || hasMissingFastener || hasMissingDogscrew;

  if (hasDefectiveJoint || status === "critical" || score < 50) {
    const details = [];
    if (hasDefectiveJoint) details.push("defective fishplate/rail joint");
    if (hasMissingFastener) details.push("missing rail fastener/clip");
    if (hasMissingDogscrew) details.push("missing dogscrew spike");
    const defectText = details.length > 0 ? details.join(" and ") : "critical structural defect";

    return {
      recommendation: `Immediate track engineering dispatch required: inspect ${defectText}, verify rail joint alignment/fishplate bolts, and restore full fastening assembly before normal line speed.`,
      priority: "Critical",
      alert_type: hasDefectiveJoint ? "Critical Joint Defect" : "Critical Track Defect",
      alert_message: `Critical ${defectText} detected (Health: ${score}%). Urgent engineering attention required.`,
    };
  }

  if (hasMissingFastener || hasMissingDogscrew || status === "warning" || score < 80) {
    const target = hasMissingDogscrew
      ? "displaced/missing dogscrew spike"
      : "missing rail fastener clip";
    return {
      recommendation: `Schedule track maintenance within 24–48 hours to replace ${target}, check sleeper pad seating, and verify clip toe-load/torque.`,
      priority: hasMissingFastener ? "High" : "Medium",
      alert_type: hasMissingDogscrew ? "Missing Dogscrew Warning" : "Missing Fastener Warning",
      alert_message: `AI detector flagged ${target} (Health: ${score}%). Prompt fastener replacement advised.`,
    };
  }

  return {
    recommendation:
      "Track fitting and joint components verified in compliant operational condition. Continue routine scheduled monitoring.",
    priority: "Low",
    alert_type: "Routine Inspection",
    alert_message: `Fitting verified healthy (Health: ${score}%). No immediate maintenance required.`,
  };
}

async function callGeminiWithModel(modelName, prompt) {
  const response = await ai.models.generateContent({
    model: modelName,
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: "OBJECT",
        properties: {
          recommendation: { type: "STRING" },
          priority: {
            type: "STRING",
            enum: ["Low", "Medium", "High", "Critical"],
          },
          alert_type: { type: "STRING" },
          alert_message: { type: "STRING" },
        },
        required: ["recommendation", "priority", "alert_type", "alert_message"],
      },
    },
  });

  const parsed = JSON.parse(response.text);
  if (
    parsed &&
    parsed.recommendation &&
    parsed.alert_message &&
    ["Low", "Medium", "High", "Critical"].includes(parsed.priority)
  ) {
    return parsed;
  }
  throw new Error("Incomplete Gemini JSON schema response");
}

async function generateMaintenanceRecommendation(inspectionData) {
  if (!ai || Date.now() < geminiCooldownUntil) {
    return buildDeterministicRecommendation(inspectionData);
  }

  const prompt = `
You are an assistant for a railway track fitting inspection prototype.

Analyze this inspection data:
${JSON.stringify(inspectionData)}

Generate a practical maintenance recommendation based only on the provided inspection data.

Priority rules:
- Critical: Defective Joint or severe defect (healthScore < 50)
- High: Missing Fastener or significant defect
- Medium: Missing Dogscrew or moderate maintenance needed (healthScore < 80)
- Low: Healthy fitting / routine monitoring

Return JSON with:
- recommendation: specific maintenance action
- priority: Low, Medium, High, or Critical
- alert_type: short alert category
- alert_message: concise alert message
`;

  const candidateModels = [
    process.env.GEMINI_MODEL || "gemini-2.5-flash",
    "gemini-2.5-flash",
  ].filter((v, idx, arr) => v && arr.indexOf(v) === idx);

  for (const modelName of candidateModels) {
    try {
      return await callGeminiWithModel(modelName, prompt);
    } catch (err) {
      const msg = String(err?.message || err);
      const isTransientOrQuota =
        msg.includes("503") ||
        msg.includes("429") ||
        msg.includes("UNAVAILABLE") ||
        msg.includes("RESOURCE_EXHAUSTED") ||
        msg.includes("404");

      if (!isTransientOrQuota) {
        console.warn(`[MaintenanceAI] ${modelName} error:`, msg.slice(0, 160));
      }
    }
  }

  geminiCooldownUntil = Date.now() + 5 * 60 * 1000;
  console.info("[MaintenanceAI] Gemini API busy/quota reached; using deterministic maintenance rules.");
  return buildDeterministicRecommendation(inspectionData);
}

module.exports = { generateMaintenanceRecommendation, buildDeterministicRecommendation };
