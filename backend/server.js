require("dotenv").config();
const cors = require("cors");
const express = require("express");
const { Pool } = require("pg");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");
const authMiddleware = require("./middleware");
const app = express();

const {
    signupSchema,
    signinSchema,
    validate
} = require("./validation");

// Middleware
app.use(cors());
app.use(express.json());



// PostgreSQL connection
const pool = new Pool({
    connectionString: process.env.DATABASE_URL
});


// SIGNUP ENDPOINT
app.post("/signup",validate(signupSchema), async (req, res) => {
    try {
        const username = req.body.username;
        const emailid = req.body.emailid;
        const password = req.body.password;

        // Validate input
        if (!username || !emailid || !password) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Insert user into database
        const response = await pool.query(
            `INSERT INTO users (username, emailid, password)
             VALUES ($1, $2, $3)
             RETURNING id, username, emailid`,
            [username, emailid, hashedPassword]
        );

        const user = response.rows[0];

        // Generate JWT token
        const token = jwt.sign(
            { userId: user.id },
            process.env.JWT_SECRET,
            { expiresIn: "1h" }
        );

        res.status(201).json({
            message: "Signup successful",
            token: token,
            user: user
        });

    } catch (error) {
        console.log(error);

        if (error.code === "23505") {
            return res.status(409).json({
                message: "Email already registered"
            });
        }

        res.status(500).json({
            message: "Internal server error"
        });
    }
});

app.post("/signin",validate(signinSchema), async (req, res) => {
    try {
        const emailid = req.body.emailid;
        const password = req.body.password;

        // Validate input
        if (!emailid || !password) {
            return res.status(400).json({
                message: "Email and password are required"
            });
        }

        // Find user in database
        const response = await pool.query(
            "SELECT * FROM users WHERE emailid = $1",
            [emailid]
        );

        const user = response.rows[0];

        // Check if user exists
        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        // Compare password
        const isValid = await bcrypt.compare(
            password,
            user.password
        );

        if (!isValid) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        // Generate JWT token
        const token = jwt.sign(
            { userId: user.id },
            process.env.JWT_SECRET,
            { expiresIn: "1h" }
        );

        res.status(200).json({
            message: "Signin successful",
            token: token,
            user: {
                id: user.id,
                username: user.username,
                emailid: user.emailid
            }
        });

    } catch (error) {
        console.log(error);

        res.status(500).json({
            message: "Internal server error"
        });
    }
});

app.get("/me", authMiddleware, async (req, res) => {
    try {
        const response = await pool.query(
            "SELECT id, username, emailid FROM users WHERE id = $1",
            [req.user.userId]
        );

        res.json(response.rows[0]);

    } catch (error) {
        res.status(500).json({
            message: "Internal server error"
        });
    }
});

app.post("/organizations", authMiddleware, async (req, res) => {

    const { name, description } = req.body;

    const userId = req.user.userId;

    if (!name) {
        return res.status(400).json({
            message: "Organization name is required"
        });
    }

    const client = await pool.connect();

    try {
        // Start transaction
        await client.query("BEGIN");

        // 1. Create organization
        const response = await client.query(
            `INSERT INTO organizations (name, description, created_by)
             VALUES ($1, $2, $3)
             RETURNING *`,
            [name, description || null, userId]
        );

        const organization = response.rows[0];

        // 2. Add creator as ADMIN
        await client.query(
            `INSERT INTO organization_members
             (user_id, organization_id, role)
             VALUES ($1, $2, $3)`,
            [userId, organization.id, "ADMIN"]
        );

        // Both queries succeeded
        await client.query("COMMIT");

        res.status(201).json({
            message: "Organization created successfully",
            organization: organization
        });

    } catch (error) {

        // If anything fails, undo the transaction
        await client.query("ROLLBACK");

        console.log(error);

        res.status(500).json({
            message: "Failed to create organization"
        });

    } finally {

        // Return connection to pool
        client.release();

    }
});

app.get("/organizations", authMiddleware, async (req, res) => {

    const userId = req.user.userId;

    try {

        const response = await pool.query(
            `SELECT organizations.*
             FROM organizations
             JOIN organization_members
             ON organizations.id = organization_members.organization_id
             WHERE organization_members.user_id = $1`,
            [userId]
        );

        res.status(200).json({
            organizations: response.rows
        });

    } catch (error) {

        console.log(error);

        res.status(500).json({
            message: "Failed to fetch organizations"
        });

    }
});

app.post("/organizations/:orgId/boards", authMiddleware, async (req, res) => {

    const { name, description } = req.body;
    const orgId = req.params.orgId;
    const userId = req.user.userId;

    if (!name) {
        return res.status(400).json({
            message: "Board name is required"
        });
    }

    try {

        const response = await pool.query(
            `INSERT INTO boards (name, description, organization_id, created_by)
             VALUES ($1, $2, $3, $4)
             RETURNING *`,
            [name, description || null, orgId, userId]
        );

        res.status(201).json({
            message: "Board created successfully",
            board: response.rows[0]
        });

    } catch (error) {

        console.log(error);

        res.status(500).json({
            message: "Failed to create board"
        });

    }
});

app.get("/organizations/:orgId/boards", authMiddleware, async (req, res) => {

    const orgId = req.params.orgId;
    const userId = req.user.userId;

    try {

        const response = await pool.query(
            `SELECT boards.*
             FROM boards
             JOIN organization_members
             ON boards.organization_id = organization_members.organization_id
             WHERE organization_members.user_id = $1
             AND boards.organization_id = $2`,
            [userId, orgId]
        );

        res.status(200).json({
            boards: response.rows
        });

    } catch (error) {

        console.log(error);

        res.status(500).json({
            message: "Failed to fetch boards"
        });

    }
});

app.get("/boards/:boardId", authMiddleware, async (req, res) => {

    const boardId = req.params.boardId;
    const userId = req.user.userId;

    try {

        const response = await pool.query(
            `SELECT boards.*
             FROM boards
             JOIN organization_members
             ON boards.organization_id = organization_members.organization_id
             WHERE boards.id = $1
             AND organization_members.user_id = $2`,
            [boardId, userId]
        );

        if (response.rows.length === 0) {
            return res.status(404).json({
                message: "Board not found"
            });
        }

        res.status(200).json({
            board: response.rows[0]
        });

    } catch (error) {

        console.log(error);

        res.status(500).json({
            message: "Failed to fetch board"
        });

    }
});

app.post("/boards/:boardId/issues", authMiddleware, async (req, res) => {

    const { title, description, priority } = req.body;

    const boardId = req.params.boardId;
    const userId = req.user.userId;

    if (!title) {
        return res.status(400).json({
            message: "Task title is required"
        });
    }

    try {

        const response = await pool.query(
            `INSERT INTO issues
             (title, description, priority, board_id, created_by)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING *`,
            [title, description || null, priority || "MEDIUM", boardId, userId]
        );

        res.status(201).json({
            message: "Task created successfully",
            issue: response.rows[0]
        });

    } catch (error) {

        console.log(error);

        res.status(500).json({
            message: "Failed to create task"
        });

    }
});

app.get("/boards/:boardId/issues", authMiddleware, async (req, res) => {

    const boardId = req.params.boardId;
    const userId = req.user.userId;

    try {

        const response = await pool.query(
            `SELECT issues.*
             FROM issues
             JOIN boards
             ON issues.board_id = boards.id
             JOIN organization_members
             ON boards.organization_id = organization_members.organization_id
             WHERE issues.board_id = $1
             AND organization_members.user_id = $2`,
            [boardId, userId]
        );

        res.status(200).json({
            issues: response.rows
        });

    } catch (error) {

        console.log(error);

        res.status(500).json({
            message: "Failed to fetch tasks"
        });

    }
});

app.get("/issues/:issueId", authMiddleware, async (req, res) => {

    const issueId = req.params.issueId;
    const userId = req.user.userId;

    try {
        const response = await pool.query(
            `SELECT issues.*
             FROM issues
             JOIN boards
             ON issues.board_id = boards.id
             JOIN organization_members
             ON boards.organization_id = organization_members.organization_id
             WHERE issues.id = $1
             AND organization_members.user_id = $2`,
            [issueId, userId]
        );

        if (response.rows.length === 0) {
            return res.status(404).json({
                message: "Task not found"
            });
        }

        res.status(200).json({
            issue: response.rows[0]
        });

    } catch (error) {
        console.log(error);

        res.status(500).json({
            message: "Failed to fetch task"
        });
    }
});

app.put("/issues/:issueId", authMiddleware, async (req, res) => {

    const issueId = req.params.issueId;
    const userId = req.user.userId;

    const { title, description, priority } = req.body;

    try {
        const response = await pool.query(
            `UPDATE issues
             SET title = $1,
                 description = $2,
                 priority = $3,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $4
             AND board_id IN (
                 SELECT boards.id
                 FROM boards
                 JOIN organization_members
                 ON boards.organization_id = organization_members.organization_id
                 WHERE organization_members.user_id = $5
             )
             RETURNING *`,
            [title, description, priority, issueId, userId]
        );

        if (!response.rows[0]) {
            return res.status(404).json({
                message: "Task not found"
            });
        }

        res.status(200).json({
            message: "Task updated successfully",
            issue: response.rows[0]
        });

    } catch (error) {
        console.log(error);

        res.status(500).json({
            message: "Failed to update task"
        });
    }
});

app.patch("/issues/:issueId/status", authMiddleware, async (req, res) => {

    const issueId = req.params.issueId;
    const userId = req.user.userId;
    const { status } = req.body;

    const allowedStatuses = [
        "BACKLOG",
        "TODO",
        "IN_PROGRESS",
        "IN_REVIEW",
        "DONE"
    ];

    if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
            message: "Invalid status"
        });
    }

    try {
        const response = await pool.query(
            `UPDATE issues
             SET status = $1,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $2
             AND board_id IN (
                 SELECT boards.id
                 FROM boards
                 JOIN organization_members
                 ON boards.organization_id = organization_members.organization_id
                 WHERE organization_members.user_id = $3
             )
             RETURNING *`,
            [status, issueId, userId]
        );

        if (!response.rows[0]) {
            return res.status(404).json({
                message: "Task not found"
            });
        }

        res.status(200).json({
            message: "Task status updated successfully",
            issue: response.rows[0]
        });

    } catch (error) {
        console.log(error);

        res.status(500).json({
            message: "Failed to update task status"
        });
    }
});

app.delete("/issues/:issueId", authMiddleware, async (req, res) => {

    const issueId = req.params.issueId;
    const userId = req.user.userId;

    try {
        const response = await pool.query(
            `DELETE FROM issues
             WHERE id = $1
             AND board_id IN (
                 SELECT boards.id
                 FROM boards
                 JOIN organization_members
                 ON boards.organization_id = organization_members.organization_id
                 WHERE organization_members.user_id = $2
             )
             RETURNING *`,
            [issueId, userId]
        );

        if (!response.rows[0]) {
            return res.status(404).json({
                message: "Task not found"
            });
        }

        res.status(200).json({
            message: "Task deleted successfully",
            issue: response.rows[0]
        });

    } catch (error) {
        console.log(error);

        res.status(500).json({
            message: "Failed to delete task"
        });
    }
});
app.listen(3000,()=>{
    console.log("server fast running")
})