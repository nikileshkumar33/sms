
import express from "express";
import mysql from "mysql2/promise";
import cors from "cors";
import dotenv from "dotenv";
import { fileURLToPath } from "node:url";

dotenv.config({
  path: fileURLToPath(new URL("./.env", import.meta.url))
});

const app = express();
const PORT = process.env.PORT || 5002;

app.use(cors());
app.use(express.json());

const departments = {
  "Computer Science": "CSE",
  "Information Technology": "IT",
  "Electronics": "ECE",
  "Mechanical": "MECH",
  "Civil": "CIVIL",
  "Commerce": "COM"
};

// MySQL connection pool
const db = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Home route
app.get("/", (req, res) => {
  res.send("Student Management API is running!");
});

// Health check
app.get("/health", async (req, res) => {
  try {
    await db.query("SELECT 1");

    res.json({
      server: "Running",
      database: "Connected"
    });
  } catch (error) {
    res.status(500).json({
      server: "Running",
      database: "Disconnected",
      error: error.message
    });
  }
});

// Register student
app.post("/students", async (req, res) => {
    console.log("BACKEND RECEIVED:", req.body);
  console.log("Received registration data:", req.body);

  const { name, email, department } = req.body || {};

  // Validate input
  if (
    typeof name !== "string" ||
    typeof email !== "string" ||
    typeof department !== "string" ||
    !name.trim() ||
    !email.trim() ||
    !department.trim()
  ) {
    return res.status(400).json({
      message: "All fields are required"
    });
  }

  const cleanName = name.trim();
  const cleanEmail = email.trim();
  const cleanDepartment = department.trim();

  const prefix = departments[cleanDepartment];

  if (!prefix) {
    return res.status(400).json({
      message: "Please select a valid department"
    });
  }

  let connection;
  let transactionStarted = false;

  try {
    connection = await db.getConnection();

    await connection.beginTransaction();
    transactionStarted = true;

    // Create sequence row if it does not exist
    await connection.query(
      `INSERT IGNORE INTO department_sequences
       (department, last_number)
       VALUES (?, 0)`,
      [cleanDepartment]
    );

    // Lock this department's sequence row
    const [sequenceRows] = await connection.query(
      `SELECT last_number
       FROM department_sequences
       WHERE department = ?
       FOR UPDATE`,
      [cleanDepartment]
    );

    // Find the highest existing roll number for this department.
    // This also protects existing student records from duplicate numbers.
    const [maxRows] = await connection.query(
      `SELECT MAX(
         CAST(SUBSTRING(roll_number, ?) AS UNSIGNED)
       ) AS max_number
       FROM students
       WHERE department = ?
       AND roll_number LIKE ?`,
      [prefix.length + 1, cleanDepartment, `${prefix}%`]
    );

    const lastNumber = Number(sequenceRows[0].last_number || 0);
    const existingMax = Number(maxRows[0].max_number || 0);

    const nextNumber = Math.max(lastNumber, existingMax) + 1;

    const rollNumber =
      prefix + String(nextNumber).padStart(3, "0");

    // Update department sequence
    await connection.query(
      `UPDATE department_sequences
       SET last_number = ?
       WHERE department = ?`,
      [nextNumber, cleanDepartment]
    );

    // Insert student
    const [result] = await connection.query(
      `INSERT INTO students
       (name, roll_number, email, department)
       VALUES (?, ?, ?, ?)`,
      [cleanName, rollNumber, cleanEmail, cleanDepartment]
    );

    await connection.commit();
    transactionStarted = false;

    return res.status(201).json({
      message: "Student registered successfully",
      id: result.insertId,
      roll_number: rollNumber,
      name: cleanName,
      email: cleanEmail,
      department: cleanDepartment
    });

  } catch (error) {
    if (connection && transactionStarted) {
      await connection.rollback();
    }

    console.error("Registration error:", error);

    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        message: "Duplicate student or roll number"
      });
    }

    return res.status(500).json({
      message: "Student registration failed",
      error: error.message
    });

  } finally {
    if (connection) {
      connection.release();
    }
  }
});

// Get all students or filter by department
app.get("/students", async (req, res) => {
  try {
    const { department } = req.query;

    let sql = `
      SELECT id, name, roll_number, email, department
      FROM students
    `;

    let params = [];

    if (department && department !== "All Departments") {
      sql += " WHERE department = ?";
      params.push(department);
    }

    sql += " ORDER BY department ASC, id ASC";

    const [rows] = await db.query(sql, params);

    res.json(rows);

  } catch (error) {
    console.error("Get students error:", error);

    res.status(500).json({
      message: "Unable to fetch students",
      error: error.message
    });
  }
});

// Get one student
app.get("/students/:id", async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT id, name, roll_number, email, department
       FROM students
       WHERE id = ?`,
      [req.params.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        message: "Student not found"
      });
    }

    res.json(rows[0]);

  } catch (error) {
    res.status(500).json({
      message: "Unable to fetch student",
      error: error.message
    });
  }
});

// Delete student
app.delete("/students/:id", async (req, res) => {
  try {
    const [result] = await db.query(
      "DELETE FROM students WHERE id = ?",
      [req.params.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "Student not found"
      });
    }

    res.json({
      message: "Student deleted successfully"
    });

  } catch (error) {
    console.error("Delete student error:", error);

    res.status(500).json({
      message: "Unable to delete student",
      error: error.message
    });
  }
});

// Start server after checking database
async function startServer() {
  try {
    await db.query("SELECT 1");

    console.log("MySQL Connected Successfully!");

    app.listen(PORT, () => {
      console.log(`Server running at http://localhost:${PORT}`);
    });

  } catch (error) {
    console.error("Database connection error:", error.message);
    process.exit(1);
  }
}

startServer();
