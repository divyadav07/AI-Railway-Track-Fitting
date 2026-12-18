const jwt = require("jsonwebtoken");
const fs = require("fs");
const path = require("path");
const http = require("http");
const app = require("../server");

const JWT_SECRET = process.env.JWT_SECRET || "my-ultra-secure-secret";

// Generate tokens for 3 different users
const divyaToken = jwt.sign({ ID: 5, Email: "divya@gmail.com", Role: "inspector" }, JWT_SECRET, { expiresIn: "1h" });
const shivamToken = jwt.sign({ ID: 6, Email: "shivam@gmail.com", Role: "inspector" }, JWT_SECRET, { expiresIn: "1h" });
const adminToken = jwt.sign({ ID: 7, Email: "admin@railway.org", Role: "admin" }, JWT_SECRET, { expiresIn: "1h" });

let server;

async function uploadAnalyze(filePath, token, assetId) {
    const fileBuffer = fs.readFileSync(filePath);
    const blob = new Blob([fileBuffer], { type: "image/jpeg" });
    const formData = new FormData();
    formData.append("image", blob, path.basename(filePath));
    if (assetId) formData.append("asset_id", String(assetId));

    const headers = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;

    const res = await fetch("http://127.0.0.1:3001/api/analyze-image", {
        method: "POST",
        headers,
        body: formData
    });

    const data = await res.json();
    return { status: res.status, data };
}

async function getAlerts(token) {
    const res = await fetch("http://127.0.0.1:3001/api/alerts", {
        method: "GET",
        headers: { "Authorization": `Bearer ${token}` }
    });
    const data = await res.json();
    return { status: res.status, data };
}

async function updateAlertStatus(alertId, status, token) {
    const res = await fetch(`http://127.0.0.1:3001/api/alerts/${alertId}`, {
        method: "PATCH",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ status })
    });
    const data = await res.json();
    return { status: res.status, data };
}

async function runTests() {
    server = app.listen(3001);
    console.log("Test server running on port 3001");

    try {
        console.log("\n=======================================================");
        console.log("TEST 1: AI Prediction Consistency across Inspector & Admin Accounts");
        console.log("=======================================================");

        const testImage = path.resolve(__dirname, "../uploads/1792500037868-791737411.jpg");
        if (!fs.existsSync(testImage)) {
            console.error("Test image not found:", testImage);
            process.exit(1);
        }

        console.log("Testing with Missing Fastener image:", path.basename(testImage));

        console.log("1. Running scan as Inspector Divya (User 5)...");
        const resDivya = await uploadAnalyze(testImage, divyaToken, 1);
        console.log("Divya scan status:", resDivya.status);
        console.log("Divya healthScore:", resDivya.data?.data?.health_score, "healthStatus:", resDivya.data?.data?.health_status);
        console.log("Divya detected classes:", resDivya.data?.data?.detected_classes);

        console.log("\n2. Running scan as Inspector Shivam (User 6)...");
        const resShivam = await uploadAnalyze(testImage, shivamToken, 2);
        console.log("Shivam scan status:", resShivam.status);
        console.log("Shivam healthScore:", resShivam.data?.data?.health_score, "healthStatus:", resShivam.data?.data?.health_status);
        console.log("Shivam detected classes:", resShivam.data?.data?.detected_classes);

        console.log("\n3. Running scan as Admin (User 7)...");
        const resAdmin = await uploadAnalyze(testImage, adminToken, 3);
        console.log("Admin scan status:", resAdmin.status);
        console.log("Admin healthScore:", resAdmin.data?.data?.health_score, "healthStatus:", resAdmin.data?.data?.health_status);
        console.log("Admin detected classes:", resAdmin.data?.data?.detected_classes);

        // Verification of AI consistency
        const scoreMatch = (resDivya.data?.data?.health_score === resShivam.data?.data?.health_score) &&
                           (resShivam.data?.data?.health_score === resAdmin.data?.data?.health_score);
        const statusMatch = (resDivya.data?.data?.health_status === resShivam.data?.data?.health_status) &&
                            (resShivam.data?.data?.health_status === resAdmin.data?.data?.health_status);

        if (scoreMatch && statusMatch) {
            console.log("\n>>> SUCCESS: AI Predictions are 100% IDENTICAL and CONSISTENT across all accounts! <<<");
        } else {
            console.error("\n>>> FAILURE: AI Predictions differed across accounts! <<<");
            process.exit(1);
        }

        console.log("\n=======================================================");
        console.log("TEST 2: Independent Per-User Notifications & Alerts Read Status");
        console.log("=======================================================");

        // Fetch initial state for all 3 users
        const divyaInitial = await getAlerts(divyaToken);
        const shivamInitial = await getAlerts(shivamToken);
        const adminInitial = await getAlerts(adminToken);

        const targetAlertId = divyaInitial.data.data[0].alert_id;
        const secondAlertId = divyaInitial.data.data[1].alert_id;

        // Ensure target alerts start as Unread for all 3 users before testing isolation
        await Promise.all([
            updateAlertStatus(targetAlertId, "Unread", divyaToken),
            updateAlertStatus(targetAlertId, "Unread", shivamToken),
            updateAlertStatus(targetAlertId, "Unread", adminToken),
            updateAlertStatus(secondAlertId, "Unread", divyaToken),
            updateAlertStatus(secondAlertId, "Unread", shivamToken),
            updateAlertStatus(secondAlertId, "Unread", adminToken),
        ]);

        const divyaReset = await getAlerts(divyaToken);
        const shivamReset = await getAlerts(shivamToken);
        const adminReset = await getAlerts(adminToken);

        console.log(`Target testing alert: ID #${targetAlertId}`);
        console.log(`Initial status for Divya:  ${divyaReset.data.data.find(a => a.alert_id === targetAlertId).status} (Unread count: ${divyaReset.data.unreadCount})`);
        console.log(`Initial status for Shivam: ${shivamReset.data.data.find(a => a.alert_id === targetAlertId).status} (Unread count: ${shivamReset.data.unreadCount})`);
        console.log(`Initial status for Admin:  ${adminReset.data.data.find(a => a.alert_id === targetAlertId).status} (Unread count: ${adminReset.data.unreadCount})`);

        // Divya marks target alert as 'Read'
        console.log(`\nInspector Divya marks alert #${targetAlertId} as 'Read'...`);
        const updateRes = await updateAlertStatus(targetAlertId, "Read", divyaToken);
        console.log("Update response:", updateRes.data?.message);

        // Fetch new states
        const divyaAfter = await getAlerts(divyaToken);
        const shivamAfter = await getAlerts(shivamToken);
        const adminAfter = await getAlerts(adminToken);

        const divyaAlert = divyaAfter.data.data.find(a => a.alert_id === targetAlertId);
        const shivamAlert = shivamAfter.data.data.find(a => a.alert_id === targetAlertId);
        const adminAlert = adminAfter.data.data.find(a => a.alert_id === targetAlertId);

        console.log(`\nState after Divya marked alert #${targetAlertId} as Read:`);
        console.log(`Divya:  Status = ${divyaAlert.status} (Unread count: ${divyaAfter.data.unreadCount})`);
        console.log(`Shivam: Status = ${shivamAlert.status} (Unread count: ${shivamAfter.data.unreadCount})`);
        console.log(`Admin:  Status = ${adminAlert.status} (Unread count: ${adminAfter.data.unreadCount})`);

        if (divyaAlert.status === "Read" && shivamAlert.status === "Unread" && adminAlert.status === "Unread") {
            console.log("\n>>> SUCCESS: Alert is marked Read ONLY for Divya. Shivam & Admin remain Unread! <<<");
        } else {
            console.error("\n>>> FAILURE: Alert read status was not isolated per user! <<<");
            process.exit(1);
        }

        // Now Shivam marks another alert as Read
        console.log(`\nInspector Shivam marks alert #${secondAlertId} as 'Read'...`);
        await updateAlertStatus(secondAlertId, "Read", shivamToken);

        const divyaFinal = await getAlerts(divyaToken);
        const shivamFinal = await getAlerts(shivamToken);
        const adminFinal = await getAlerts(adminToken);

        const divyaSecond = divyaFinal.data.data.find(a => a.alert_id === secondAlertId);
        const shivamSecond = shivamFinal.data.data.find(a => a.alert_id === secondAlertId);
        const adminSecond = adminFinal.data.data.find(a => a.alert_id === secondAlertId);

        console.log(`\nState for alert #${secondAlertId}:`);
        console.log(`Divya:  Status = ${divyaSecond.status}`);
        console.log(`Shivam: Status = ${shivamSecond.status}`);
        console.log(`Admin:  Status = ${adminSecond.status}`);

        if (shivamSecond.status === "Read" && divyaSecond.status === "Unread" && adminSecond.status === "Unread") {
            console.log("\n>>> SUCCESS: Shivam's read status is completely independent from Divya and Admin! <<<");
        } else {
            console.error("\n>>> FAILURE: Alert read status isolation failed! <<<");
            process.exit(1);
        }

        console.log("\n=======================================================");
        console.log("ALL VERIFICATIONS PASSED WITH 100% SUCCESS!");
        console.log("=======================================================\n");

        server.close();
        process.exit(0);
    } catch (err) {
        console.error("Test error:", err);
        if (server) server.close();
        process.exit(1);
    }
}

runTests();
