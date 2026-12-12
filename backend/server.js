const express = require('express');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const session = require('express-session');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = 3000;

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors({ origin: true, credentials: true }));
app.use(session({
    secret: 'ccams_secret_key_2025',
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false, maxAge: 24 * 60 * 60 * 1000 }
}));

// Serve frontend static files
app.use(express.static(path.join(__dirname, '../frontend')));

// ─── Database Connection ──────────────────────────────────────────────────────
const dbConfig = {
    host: 'localhost',
    user: 'root',          // Change to your MySQL username
    password: 'Naik@123',          // Change to your MySQL password
    database: 'ccams',
    waitForConnections: true,
    connectionLimit: 10
};

let pool;
async function initDB() {
    pool = mysql.createPool(dbConfig);
    try {
        const conn = await pool.getConnection();
        console.log('✅ MySQL connected successfully');
        conn.release();
    } catch (err) {
        console.error('❌ MySQL connection failed:', err.message);
        console.log('⚠️  Run: mysql -u root -p < backend/schema.sql');
    }
}

// ─── Auth Middleware ──────────────────────────────────────────────────────────
function requireStudent(req, res, next) {
    if (req.session.user && req.session.user.type === 'student') return next();
    res.status(401).json({ error: 'Unauthorized' });
}
function requireAdmin(req, res, next) {
    if (req.session.user && req.session.user.type === 'admin') return next();
    res.status(401).json({ error: 'Unauthorized' });
}
function requireSystemAdmin(req, res, next) {
    if (req.session.user && req.session.user.type === 'admin' && req.session.user.role === 'system_admin') return next();
    res.status(403).json({ error: 'System admin access required' });
}

// ─── AUTH ROUTES ──────────────────────────────────────────────────────────────

// Login
app.post('/api/auth/login', async (req, res) => {
    const { email, password, role } = req.body;
    try {
        let user, type;
        if (role === 'student') {
            const [rows] = await pool.query('SELECT * FROM Student WHERE email = ?', [email]);
            user = rows[0]; type = 'student';
        } else {
            const [rows] = await pool.query('SELECT * FROM Admin WHERE email = ?', [email]);
            user = rows[0]; type = 'admin';
        }
        if (!user) return res.status(401).json({ error: 'Invalid email or password' });
        const match = await bcrypt.compare(password, user.password);
        if (!match) return res.status(401).json({ error: 'Invalid email or password' });

        req.session.user = {
            id: type === 'student' ? user.student_id : user.admin_id,
            name: user.name,
            email: user.email,
            type,
            role: user.role || null,
            club_id: user.club_id || null
        };
        res.json({ success: true, user: req.session.user });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Register Student
app.post('/api/auth/register', async (req, res) => {
    const { name, email, password, department, year } = req.body;
    try {
        const hashed = await bcrypt.hash(password, 10);
        const [result] = await pool.query(
            'INSERT INTO Student (name, email, password, department, year) VALUES (?,?,?,?,?)',
            [name, email, hashed, department, year]
        );
        res.json({ success: true, student_id: result.insertId });
    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') return res.status(400).json({ error: 'Email already registered' });
        res.status(500).json({ error: err.message });
    }
});

// Logout
app.post('/api/auth/logout', (req, res) => {
    req.session.destroy();
    res.json({ success: true });
});

// Session check
app.get('/api/auth/me', (req, res) => {
    if (req.session.user) res.json(req.session.user);
    else res.status(401).json({ error: 'Not logged in' });
});

// ─── STUDENT ROUTES ───────────────────────────────────────────────────────────

// Get student profile
app.get('/api/student/profile', requireStudent, async (req, res) => {
    const [rows] = await pool.query(
        'SELECT student_id, name, email, department, year FROM Student WHERE student_id = ?',
        [req.session.user.id]
    );
    res.json(rows[0]);
});

// Get all clubs (with membership status)
app.get('/api/student/clubs', requireStudent, async (req, res) => {
    const [rows] = await pool.query(`
        SELECT c.*, 
               IF(m.membership_id IS NOT NULL, 1, 0) as joined,
               m.membership_id
        FROM Club c
        LEFT JOIN Membership m ON m.club_id = c.club_id AND m.student_id = ?
        ORDER BY c.club_name
    `, [req.session.user.id]);
    res.json(rows);
});

// Join a club
app.post('/api/student/clubs/:club_id/join', requireStudent, async (req, res) => {
    try {
        await pool.query(
            'INSERT INTO Membership (student_id, club_id, join_date) VALUES (?, ?, CURDATE())',
            [req.session.user.id, req.params.club_id]
        );
        res.json({ success: true });
    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') return res.status(400).json({ error: 'Already a member' });
        res.status(500).json({ error: err.message });
    }
});

// Leave a club
app.delete('/api/student/clubs/:club_id/leave', requireStudent, async (req, res) => {
    await pool.query(
        'DELETE FROM Membership WHERE student_id = ? AND club_id = ?',
        [req.session.user.id, req.params.club_id]
    );
    res.json({ success: true });
});

// Get all events (with registration status)
app.get('/api/student/events', requireStudent, async (req, res) => {
    const [rows] = await pool.query(`
        SELECT e.*, c.club_name,
               IF(r.registration_id IS NOT NULL, 1, 0) as registered,
               r.status as reg_status
        FROM Event e
        JOIN Club c ON c.club_id = e.club_id
        LEFT JOIN Registration r ON r.event_id = e.event_id AND r.student_id = ?
        ORDER BY e.event_date
    `, [req.session.user.id]);
    res.json(rows);
});

// Register for event
app.post('/api/student/events/:event_id/register', requireStudent, async (req, res) => {
    try {
        await pool.query(
            'INSERT INTO Registration (student_id, event_id, registration_date) VALUES (?, ?, CURDATE())',
            [req.session.user.id, req.params.event_id]
        );
        res.json({ success: true });
    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') return res.status(400).json({ error: 'Already registered' });
        res.status(500).json({ error: err.message });
    }
});

// Unregister from event
app.delete('/api/student/events/:event_id/unregister', requireStudent, async (req, res) => {
    await pool.query(
        'DELETE FROM Registration WHERE student_id = ? AND event_id = ?',
        [req.session.user.id, req.params.event_id]
    );
    res.json({ success: true });
});

// Student stats
app.get('/api/student/stats', requireStudent, async (req, res) => {
    const id = req.session.user.id;
    const [[{ clubs }]] = await pool.query('SELECT COUNT(*) as clubs FROM Membership WHERE student_id = ?', [id]);
    const [[{ events }]] = await pool.query('SELECT COUNT(*) as events FROM Registration WHERE student_id = ?', [id]);
    const [[{ attended }]] = await pool.query("SELECT COUNT(*) as attended FROM Registration WHERE student_id = ? AND status = 'attended'", [id]);
    res.json({ clubs, events, attended });
});

// ─── ADMIN ROUTES ─────────────────────────────────────────────────────────────

// Admin dashboard stats
app.get('/api/admin/stats', requireAdmin, async (req, res) => {
    const user = req.session.user;
    let clubFilter = user.role === 'club_admin' ? `WHERE c.club_id = ${user.club_id}` : '';
    let eventFilter = user.role === 'club_admin' ? `WHERE e.club_id = ${user.club_id}` : '';

    const [[{ total_clubs }]] = await pool.query(`SELECT COUNT(*) as total_clubs FROM Club c ${clubFilter}`);
    const [[{ total_events }]] = await pool.query(`SELECT COUNT(*) as total_events FROM Event e ${eventFilter}`);
    const [[{ total_students }]] = await pool.query('SELECT COUNT(*) as total_students FROM Student');
    const [[{ total_memberships }]] = await pool.query('SELECT COUNT(*) as total_memberships FROM Membership');
    res.json({ total_clubs, total_events, total_students, total_memberships });
});

// Get all clubs (admin)
app.get('/api/admin/clubs', requireAdmin, async (req, res) => {
    const user = req.session.user;
    let q = `SELECT c.*, COUNT(DISTINCT m.membership_id) as member_count, COUNT(DISTINCT e.event_id) as event_count
             FROM Club c
             LEFT JOIN Membership m ON m.club_id = c.club_id
             LEFT JOIN Event e ON e.club_id = c.club_id`;
    const params = [];
    if (user.role === 'club_admin') { q += ' WHERE c.club_id = ?'; params.push(user.club_id); }
    q += ' GROUP BY c.club_id ORDER BY c.club_name';
    const [rows] = await pool.query(q, params);
    res.json(rows);
});

// Create club (system admin only)
app.post('/api/admin/clubs', requireSystemAdmin, async (req, res) => {
    const { club_name, description } = req.body;
    const [result] = await pool.query(
        'INSERT INTO Club (club_name, description, created_date) VALUES (?, ?, CURDATE())',
        [club_name, description]
    );
    res.json({ success: true, club_id: result.insertId });
});

// Delete club (system admin only)
app.delete('/api/admin/clubs/:id', requireSystemAdmin, async (req, res) => {
    await pool.query('DELETE FROM Club WHERE club_id = ?', [req.params.id]);
    res.json({ success: true });
});

// Get all events (admin)
app.get('/api/admin/events', requireAdmin, async (req, res) => {
    const user = req.session.user;
    let q = `SELECT e.*, c.club_name, COUNT(r.registration_id) as registrations
             FROM Event e JOIN Club c ON c.club_id = e.club_id
             LEFT JOIN Registration r ON r.event_id = e.event_id`;
    const params = [];
    if (user.role === 'club_admin') { q += ' WHERE e.club_id = ?'; params.push(user.club_id); }
    q += ' GROUP BY e.event_id ORDER BY e.event_date DESC';
    const [rows] = await pool.query(q, params);
    res.json(rows);
});

// Create event
app.post('/api/admin/events', requireAdmin, async (req, res) => {
    const user = req.session.user;
    let { event_name, event_date, location, club_id } = req.body;
    const formattedDate = new Date(event_date).toISOString().split('T')[0];
    if (user.role === 'club_admin') club_id = user.club_id;
    const [result] = await pool.query(
        'INSERT INTO Event (event_name, event_date, location, club_id) VALUES (?,?,?,?)',
        [event_name, formattedDate, location, club_id]
    );
    res.json({ success: true, event_id: result.insertId });
});

// Delete event
app.delete('/api/admin/events/:id', requireAdmin, async (req, res) => {
    const user = req.session.user;
    let q = 'DELETE FROM Event WHERE event_id = ?';
    const params = [req.params.id];
    if (user.role === 'club_admin') { q += ' AND club_id = ?'; params.push(user.club_id); }
    await pool.query(q, params);
    res.json({ success: true });
});

// Get all students (admin)
app.get('/api/admin/students', requireAdmin, async (req, res) => {
    const [rows] = await pool.query(`
        SELECT s.student_id, s.name, s.email, s.department, s.year,
               COUNT(DISTINCT m.club_id) as clubs_joined,
               COUNT(DISTINCT r.event_id) as events_registered
        FROM Student s
        LEFT JOIN Membership m ON m.student_id = s.student_id
        LEFT JOIN Registration r ON r.student_id = s.student_id
        GROUP BY s.student_id
        ORDER BY s.name
    `);
    res.json(rows);
});

// Get event registrations
app.get('/api/admin/events/:id/registrations', requireAdmin, async (req, res) => {
    const [rows] = await pool.query(`
        SELECT r.*, s.name, s.email, s.department
        FROM Registration r JOIN Student s ON s.student_id = r.student_id
        WHERE r.event_id = ?
    `, [req.params.id]);
    res.json(rows);
});

// Update registration status
app.patch('/api/admin/registrations/:id', requireAdmin, async (req, res) => {
    const { status } = req.body;
    await pool.query('UPDATE Registration SET status = ? WHERE registration_id = ?', [status, req.params.id]);
    res.json({ success: true });
});

// Get club members
app.get('/api/admin/clubs/:id/members', requireAdmin, async (req, res) => {
    const [rows] = await pool.query(`
        SELECT m.membership_id, m.join_date, s.name, s.email, s.department, s.year
        FROM Membership m JOIN Student s ON s.student_id = m.student_id
        WHERE m.club_id = ?
        ORDER BY m.join_date DESC
    `, [req.params.id]);
    res.json(rows);
});

// ─── Start Server ─────────────────────────────────────────────────────────────
initDB().then(() => {
    app.listen(PORT, () => {
        console.log(`🚀 CCAMS running at http://localhost:${PORT}`);
        console.log(`📄 Open http://localhost:${PORT} in your browser`);
    });
});
