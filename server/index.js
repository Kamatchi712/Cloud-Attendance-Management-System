/**
 * CloudAttendance — Backend API Server (server/index.js)
 *
 * Node.js / Express REST API for AWS EC2 deployment.
 *
 * ⚠️  This server runs on EC2 with an attached IAM role.
 *      No AWS access keys or secret keys are hard-coded here.
 *      DynamoDB access is provided by the EC2 instance's IAM role.
 *
 * Setup:
 *   npm install
 *   npm start
 *
 * When deployed to EC2, update js/config.js:
 *   USE_AWS_BACKEND: true
 *   API_BASE_URL: "http://YOUR_EC2_IP:5000/api"
 */

"use strict";

const express    = require("express");
const cors       = require("cors");
const helmet     = require("helmet");
const morgan     = require("morgan");
const { body, validationResult } = require("express-validator");

// AWS SDK v3 — uses EC2 instance IAM role automatically, no hardcoded keys
const { DynamoDBClient }       = require("@aws-sdk/client-dynamodb");
const { DynamoDBDocumentClient, GetCommand, PutCommand,
        UpdateCommand, DeleteCommand, QueryCommand, ScanCommand } = require("@aws-sdk/lib-dynamodb");

// ============================================================
//  CONFIG
// ============================================================
const PORT        = process.env.PORT || 5000;
const AWS_REGION  = process.env.AWS_REGION || "us-east-1";
const CORS_ORIGIN = process.env.CORS_ORIGIN || "*"; // In production: set to your CloudFront domain

const TABLES = {
  STUDENTS:   "College_Students_Directory",
  ATTENDANCE: "College_Attendance_Records",
  SUBJECTS:   "College_Subjects",
  FACULTY:    "College_Faculty_Profiles"
};

// ============================================================
//  AWS DYNAMODB CLIENT
//  Uses IAM instance role — no credentials in code
// ============================================================
const ddbClient = new DynamoDBClient({ region: AWS_REGION });
const ddb       = DynamoDBDocumentClient.from(ddbClient);

// ============================================================
//  EXPRESS APP
// ============================================================
const app = express();

app.use(helmet());
app.use(cors({ origin: CORS_ORIGIN, methods: ["GET","POST","PUT","DELETE","OPTIONS"] }));
app.use(express.json());
app.use(morgan("combined"));

// Health check — CloudWatch/Load Balancer ping
app.get("/health", (req, res) => {
  res.json({ status: "ok", service: "Apex CloudAttendance API", timestamp: new Date().toISOString() });
});

// ============================================================
//  AUTH MIDDLEWARE
//  In production: replace with AWS Cognito JWT verification
// ============================================================
function requireAuth(req, res, next) {
  // In demo backend mode, check a simple session token header.
  // Replace this with proper JWT validation (e.g., AWS Cognito User Pools).
  const token = req.headers["x-auth-token"];
  if (!token) {
    return res.status(401).json({ error: "Unauthorized — no token provided" });
  }
  // TODO: validate JWT and populate req.user
  // For now: accept any non-empty token (replace before production)
  req.user = { id: "demo", role: "faculty" };
  next();
}

function requireFaculty(req, res, next) {
  if (!req.user || req.user.role !== "faculty") {
    return res.status(403).json({ error: "Forbidden — faculty access required" });
  }
  next();
}

// ============================================================
//  VALIDATION HELPER
// ============================================================
function validateRequest(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400).json({ error: "Validation failed", details: errors.array() });
    return false;
  }
  return true;
}

// ============================================================
//  STUDENTS ENDPOINTS
// ============================================================

/**
 * GET /api/students
 * Returns all students from DynamoDB.
 * Requires authentication.
 */
app.get("/api/students", requireAuth, async (req, res) => {
  try {
    const result = await ddb.send(new ScanCommand({ TableName: TABLES.STUDENTS }));
    res.json({ students: result.Items || [] });
  } catch (err) {
    console.error("GET /api/students error:", err);
    res.status(500).json({ error: "Failed to fetch students" });
  }
});

/**
 * POST /api/students
 * Adds a new student. Faculty only.
 */
app.post("/api/students",
  requireAuth,
  requireFaculty,
  [
    body("name").trim().notEmpty().withMessage("Name is required"),
    body("regNo").trim().notEmpty().withMessage("Register number is required"),
    body("email").isEmail().withMessage("Valid email is required"),
    body("department").notEmpty().withMessage("Department is required")
  ],
  async (req, res) => {
    if (!validateRequest(req, res)) return;

    const { name, regNo, email, department, semester, year, section, gender, phone } = req.body;

    const studentId = `STU-${Date.now()}`;
    const item = {
      studentId,
      regNo: regNo.trim().toUpperCase(),
      name:  name.trim(),
      email: email.trim().toLowerCase(),
      department, semester: parseInt(semester) || 5,
      year: year || "3rd Year",
      section: section || "A",
      gender: gender || "Other",
      phone: phone || "+91 00000 00000",
      createdAt: new Date().toISOString()
    };

    try {
      await ddb.send(new PutCommand({
        TableName:           TABLES.STUDENTS,
        Item:                item,
        ConditionExpression: "attribute_not_exists(studentId)" // prevent overwrite
      }));
      res.status(201).json({ message: "Student created", student: item });
    } catch (err) {
      console.error("POST /api/students error:", err);
      if (err.name === "ConditionalCheckFailedException") {
        return res.status(409).json({ error: "Student ID already exists" });
      }
      res.status(500).json({ error: "Failed to create student" });
    }
  }
);

/**
 * PUT /api/students/:regNo
 * Updates a student. Faculty only.
 */
app.put("/api/students/:regNo", requireAuth, requireFaculty, async (req, res) => {
  const { regNo } = req.params;
  const { name, email, department, semester, year, section, phone } = req.body;

  try {
    const result = await ddb.send(new UpdateCommand({
      TableName:        TABLES.STUDENTS,
      Key:              { studentId: regNo },
      UpdateExpression: "SET #n = :name, email = :email, department = :dept, semester = :sem, #y = :year, section = :sec, phone = :phone, updatedAt = :ts",
      ExpressionAttributeNames:  { "#n": "name", "#y": "year" },
      ExpressionAttributeValues: {
        ":name": name, ":email": email, ":dept": department,
        ":sem": parseInt(semester), ":year": year, ":sec": section,
        ":phone": phone, ":ts": new Date().toISOString()
      },
      ReturnValues: "ALL_NEW"
    }));
    res.json({ message: "Student updated", student: result.Attributes });
  } catch (err) {
    console.error("PUT /api/students error:", err);
    res.status(500).json({ error: "Failed to update student" });
  }
});

/**
 * DELETE /api/students/:regNo
 * Deletes a student. Faculty only.
 */
app.delete("/api/students/:regNo", requireAuth, requireFaculty, async (req, res) => {
  try {
    await ddb.send(new DeleteCommand({
      TableName: TABLES.STUDENTS,
      Key: { studentId: req.params.regNo }
    }));
    res.json({ message: "Student deleted" });
  } catch (err) {
    console.error("DELETE /api/students error:", err);
    res.status(500).json({ error: "Failed to delete student" });
  }
});

// ============================================================
//  ATTENDANCE ENDPOINTS
// ============================================================

/**
 * GET /api/attendance
 * Returns attendance records. Filterable by subjectCode and date.
 */
app.get("/api/attendance", requireAuth, async (req, res) => {
  const { subjectCode, date } = req.query;

  try {
    let result;
    if (subjectCode && date) {
      // Use GSI for exact lookup — prevents duplicate marking check
      result = await ddb.send(new QueryCommand({
        TableName:              TABLES.ATTENDANCE,
        IndexName:              "SubjectDate-GSI",
        KeyConditionExpression: "subjectDate = :sk",
        ExpressionAttributeValues: { ":sk": `${subjectCode}#${date}` }
      }));
    } else {
      result = await ddb.send(new ScanCommand({ TableName: TABLES.ATTENDANCE }));
    }
    res.json({ records: result.Items || [] });
  } catch (err) {
    console.error("GET /api/attendance error:", err);
    res.status(500).json({ error: "Failed to fetch attendance records" });
  }
});

/**
 * POST /api/attendance
 * Saves or updates an attendance session. Faculty only.
 *
 * Duplicate prevention: Uses a conditional write on the subjectDate composite key.
 * If the record already exists and overwrite=true is passed, it updates instead.
 */
app.post("/api/attendance",
  requireAuth,
  requireFaculty,
  [
    body("subjectCode").notEmpty().withMessage("Subject code is required"),
    body("date").isDate().withMessage("Valid date (YYYY-MM-DD) is required"),
    body("attendance").isObject().withMessage("Attendance map is required")
  ],
  async (req, res) => {
    if (!validateRequest(req, res)) return;

    const { subjectCode, subjectName, date, timeSlot, attendance, overwrite } = req.body;

    const sessionId  = `REC-${Date.now()}`;
    const subjectDate = `${subjectCode}#${date}`;
    const presentCount = Object.values(attendance).filter(v => v === "Present").length;
    const absentCount  = Object.values(attendance).filter(v => v === "Absent").length;

    const item = {
      sessionId,
      subjectDate,
      subjectCode,
      subjectName: subjectName || subjectCode,
      date,
      timeSlot:    timeSlot || "09:30 AM - 10:30 AM",
      facultyId:   req.user.id,
      attendance,
      presentCount,
      absentCount,
      totalStudents: Object.keys(attendance).length,
      markedAt:    new Date().toISOString()
    };

    try {
      await ddb.send(new PutCommand({
        TableName: TABLES.ATTENDANCE,
        Item:      item,
        // If not overwriting, reject if a record for this subject+date already exists
        ...(!overwrite && {
          ConditionExpression: "attribute_not_exists(subjectDate)"
        })
      }));
      res.status(201).json({ message: "Attendance saved", record: item });
    } catch (err) {
      console.error("POST /api/attendance error:", err);
      if (err.name === "ConditionalCheckFailedException") {
        return res.status(409).json({
          error: "DUPLICATE",
          message: `Attendance for ${subjectCode} on ${date} already exists. Pass overwrite: true to update.`
        });
      }
      res.status(500).json({ error: "Failed to save attendance" });
    }
  }
);

// ============================================================
//  SUBJECTS ENDPOINT
// ============================================================

app.get("/api/subjects", requireAuth, async (req, res) => {
  try {
    const result = await ddb.send(new ScanCommand({ TableName: TABLES.SUBJECTS }));
    res.json({ subjects: result.Items || [] });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch subjects" });
  }
});

// ============================================================
//  404 HANDLER
// ============================================================
app.use((req, res) => {
  res.status(404).json({ error: "Route not found" });
});

// ============================================================
//  GLOBAL ERROR HANDLER
// ============================================================
app.use((err, req, res, next) => {
  console.error("Unhandled error:", err);
  res.status(500).json({ error: "Internal server error" });
});

// ============================================================
//  START SERVER
// ============================================================
app.listen(PORT, () => {
  console.log(`\n🎓 Apex CloudAttendance API Server`);
  console.log(`   Port:    ${PORT}`);
  console.log(`   Region:  ${AWS_REGION}`);
  console.log(`   Mode:    ${process.env.NODE_ENV || "development"}`);
  console.log(`   Tables:  ${Object.values(TABLES).join(", ")}`);
  console.log(`\n⚠️  NOTE: No AWS credentials in this file.`);
  console.log(`   DynamoDB access via EC2 IAM Instance Role.\n`);
});
