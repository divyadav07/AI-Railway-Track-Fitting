
require("dotenv").config();

const {
  generateMaintenanceRecommendation,
} = require("./services/maintenanceAI.service");

async function test() {
  const result = await generateMaintenanceRecommendation({
    assetId: 101,
    inspectionId: 25,
    healthScore: 60,
    healthStatus: "Needs Attention",
    detections: [
      {
        class_name: "Missing Fastener",
        confidence: 0.89,
      },
    ],
  });

  console.log("AI recommendation generated successfully:");
  console.log(JSON.stringify(result, null, 2));
}

test().catch((error) => {
  console.error("AI test failed:", error.message);
  process.exitCode = 1;
});
