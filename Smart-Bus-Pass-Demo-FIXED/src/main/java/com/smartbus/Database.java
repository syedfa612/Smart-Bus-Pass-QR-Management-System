package com.smartbus;

import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.List;
import java.util.Locale;

/**
 * Production-grade Database layer for Smart Public Transport System.
 * Supports SHA-256 password hashing, account lockout, audit logging,
 * session management, conductor shifts, system alerts, and CSV export.
 */
public final class Database {
    private static final String DB_URL = "jdbc:sqlite:database/smartbus.db";
    private static final DateTimeFormatter CODE_DATE = DateTimeFormatter.ofPattern("yyyyMMdd");
    private static final int MAX_LOGIN_ATTEMPTS = 5;
    private static final int LOCKOUT_MINUTES = 15;

    // ── Records ──────────────────────────────────────────────────────────────

    public record User(int id, String name, String email, String role, boolean active) {}

    public record Route(int id, String name, double fare) {
        @Override public String toString() {
            return name + " - Rs. " + String.format(Locale.US, "%.0f", fare);
        }
    }

    public record Pass(int id, String code, int studentId, String studentName, String routeName,
                       String passType, LocalDate startDate, LocalDate validUntil, double amount,
                       String paymentMethod, String status, String qrPath) {
        public boolean currentlyValid() {
            return "ACTIVE".equals(status) && !validUntil.isBefore(LocalDate.now());
        }
        /** Days remaining until expiry; negative means expired */
        public long daysUntilExpiry() {
            return LocalDate.now().until(validUntil, java.time.temporal.ChronoUnit.DAYS);
        }
    }

    public record Verification(Pass pass, String result, String verifiedAt, String conductorName) {}

    public record RouteIssue(int id, int routeId, String routeName, int userId, String reporterName,
                             String reporterRole, String issueType, String severity, String stopLocation,
                             String description, String status, String adminNotes, String createdAt,
                             String resolvedAt) {}

    public record Feedback(int id, int routeId, String routeName, int userId, String userName,
                           String category, int rating, String comments, String createdAt) {}

    public record LostFoundItem(int id, int routeId, String routeName, int userId, String reporterName,
                               String itemName, String itemType, String description, String dateLost,
                               String status, String contactInfo, String createdAt) {}

    public record RouteHealth(int routeId, String routeName, double avgRating, int feedbackCount,
                             int openIssues, int totalIssues, int healthScore) {}

    public record DashboardStats(int users, int activePasses, int scans, double revenue,
                                int openIssues, double avgRating, int lostItems) {}

    public record AuditEntry(int id, String userName, String action, String details, String timestamp) {}

    public record SystemAlert(int id, String title, String message, String severity,
                             String createdBy, String createdAt, boolean active) {}

    public record ConductorShift(int id, int conductorId, String conductorName, int routeId,
                                String routeName, String startTime, String endTime,
                                int passengersBoarded, boolean active) {}

    /** Result of a login attempt */
    public record LoginResult(User user, String failReason, int remainingAttempts, long lockoutMinutesLeft) {
        public boolean success() { return user != null; }
    }

    // ── Initialization ────────────────────────────────────────────────────────

    public void initialize() throws Exception {
        Files.createDirectories(Path.of("database"));
        Class.forName("org.sqlite.JDBC");
        try (Connection conn = connection(); Statement stmt = conn.createStatement()) {
            // Performance & safety settings
            stmt.execute("PRAGMA journal_mode=WAL");
            stmt.execute("PRAGMA synchronous=NORMAL");
            stmt.execute("PRAGMA foreign_keys=ON");
            stmt.execute("PRAGMA cache_size=-8000");

            // Core tables
            stmt.executeUpdate("""
                    CREATE TABLE IF NOT EXISTS users (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        name TEXT NOT NULL,
                        email TEXT NOT NULL UNIQUE COLLATE NOCASE,
                        password TEXT NOT NULL,
                        role TEXT NOT NULL CHECK (role IN ('ADMIN', 'STUDENT', 'CONDUCTOR')),
                        active INTEGER NOT NULL DEFAULT 1,
                        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
                    )""");

            stmt.executeUpdate("""
                    CREATE TABLE IF NOT EXISTS routes (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        route_name TEXT NOT NULL UNIQUE,
                        fare REAL NOT NULL,
                        active INTEGER NOT NULL DEFAULT 1
                    )""");
            try { stmt.execute("ALTER TABLE routes ADD COLUMN active INTEGER NOT NULL DEFAULT 1"); } catch (SQLException ignored) {}

            stmt.executeUpdate("""
                    CREATE TABLE IF NOT EXISTS passes (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        pass_code TEXT NOT NULL UNIQUE,
                        student_id INTEGER NOT NULL REFERENCES users(id),
                        route_id INTEGER NOT NULL REFERENCES routes(id),
                        pass_type TEXT NOT NULL,
                        start_date TEXT NOT NULL,
                        valid_until TEXT NOT NULL,
                        amount REAL NOT NULL,
                        payment_method TEXT NOT NULL,
                        status TEXT NOT NULL DEFAULT 'ACTIVE',
                        qr_path TEXT,
                        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
                    )""");

            stmt.executeUpdate("""
                    CREATE TABLE IF NOT EXISTS verifications (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        pass_id INTEGER NOT NULL REFERENCES passes(id),
                        conductor_id INTEGER NOT NULL REFERENCES users(id),
                        verified_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                        result TEXT NOT NULL
                    )""");

            stmt.executeUpdate("""
                    CREATE TABLE IF NOT EXISTS route_issues (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        route_id INTEGER NOT NULL REFERENCES routes(id),
                        user_id INTEGER NOT NULL REFERENCES users(id),
                        issue_type TEXT NOT NULL,
                        severity TEXT NOT NULL DEFAULT 'MEDIUM',
                        stop_location TEXT,
                        description TEXT NOT NULL,
                        status TEXT NOT NULL DEFAULT 'REPORTED',
                        admin_notes TEXT,
                        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                        resolved_at TEXT
                    )""");

            stmt.executeUpdate("""
                    CREATE TABLE IF NOT EXISTS feedback (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        route_id INTEGER NOT NULL REFERENCES routes(id),
                        user_id INTEGER NOT NULL REFERENCES users(id),
                        category TEXT NOT NULL,
                        rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
                        comments TEXT,
                        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
                    )""");

            stmt.executeUpdate("""
                    CREATE TABLE IF NOT EXISTS lost_found (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        route_id INTEGER NOT NULL REFERENCES routes(id),
                        user_id INTEGER NOT NULL REFERENCES users(id),
                        item_name TEXT NOT NULL,
                        item_type TEXT NOT NULL,
                        description TEXT NOT NULL,
                        date_lost TEXT NOT NULL,
                        status TEXT NOT NULL DEFAULT 'LOST',
                        contact_info TEXT NOT NULL,
                        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
                    )""");

            // ── New Production Tables ─────────────────────────────────────

            stmt.executeUpdate("""
                    CREATE TABLE IF NOT EXISTS login_attempts (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        email TEXT NOT NULL COLLATE NOCASE,
                        attempt_time TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                        success INTEGER NOT NULL DEFAULT 0
                    )""");

            stmt.executeUpdate("""
                    CREATE TABLE IF NOT EXISTS audit_log (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        user_id INTEGER REFERENCES users(id),
                        action TEXT NOT NULL,
                        details TEXT,
                        ip_address TEXT DEFAULT 'desktop',
                        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
                    )""");

            stmt.executeUpdate("""
                    CREATE TABLE IF NOT EXISTS conductor_shifts (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        conductor_id INTEGER NOT NULL REFERENCES users(id),
                        route_id INTEGER NOT NULL REFERENCES routes(id),
                        start_time TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                        end_time TEXT,
                        passengers_boarded INTEGER NOT NULL DEFAULT 0,
                        active INTEGER NOT NULL DEFAULT 1
                    )""");

            stmt.executeUpdate("""
                    CREATE TABLE IF NOT EXISTS system_alerts (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        title TEXT NOT NULL,
                        message TEXT NOT NULL,
                        severity TEXT NOT NULL DEFAULT 'INFO',
                        created_by INTEGER REFERENCES users(id),
                        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                        active INTEGER NOT NULL DEFAULT 1
                    )""");

            // ── Performance Indexes ───────────────────────────────────────
            stmt.executeUpdate("CREATE INDEX IF NOT EXISTS idx_passes_student_status ON passes(student_id, status)");
            stmt.executeUpdate("CREATE INDEX IF NOT EXISTS idx_issues_status_route ON route_issues(status, route_id)");
            stmt.executeUpdate("CREATE INDEX IF NOT EXISTS idx_feedback_route ON feedback(route_id)");
            stmt.executeUpdate("CREATE INDEX IF NOT EXISTS idx_verifications_pass ON verifications(pass_id)");
            stmt.executeUpdate("CREATE INDEX IF NOT EXISTS idx_login_attempts_email ON login_attempts(email, attempt_time)");
            stmt.executeUpdate("CREATE INDEX IF NOT EXISTS idx_audit_user ON audit_log(user_id, created_at)");
            stmt.executeUpdate("CREATE INDEX IF NOT EXISTS idx_shifts_conductor ON conductor_shifts(conductor_id, active)");

            // ── Password migration: convert any plaintext to SHA-256 ──────
            migratePasswords(conn);
        }
        seedData();
    }

    /**
     * Migrate plaintext passwords to SHA-256 (for existing databases).
     * Detects unhashed passwords by their length (< 64 chars = not SHA-256).
     */
    private void migratePasswords(Connection conn) throws Exception {
        try (Statement s = conn.createStatement();
             ResultSet rs = s.executeQuery("SELECT id, password FROM users")) {
            while (rs.next()) {
                String pwd = rs.getString("password");
                if (pwd != null && pwd.length() < 60) { // plaintext detected
                    String hashed = hashPassword(pwd);
                    try (PreparedStatement upd = conn.prepareStatement(
                            "UPDATE users SET password = ? WHERE id = ?")) {
                        upd.setString(1, hashed);
                        upd.setInt(2, rs.getInt("id"));
                        upd.executeUpdate();
                    }
                }
            }
        }
    }

    // ── Password Hashing ─────────────────────────────────────────────────────

    public static String hashPassword(String plaintext) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] hash = md.digest(plaintext.getBytes(java.nio.charset.StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (Exception e) {
            throw new RuntimeException("SHA-256 not available", e);
        }
    }

    // ── Authentication & Session Management ──────────────────────────────────

    /**
     * Full production-grade login: checks lockout, verifies hashed password,
     * logs the attempt, and returns a detailed LoginResult.
     */
    public LoginResult login(String email, String plainPassword) throws SQLException {
        String rawInput = email.trim();
        String normalizedEmail = rawInput.toLowerCase(Locale.ROOT);
        // Map common short usernames to demo emails
        if ("admin".equals(normalizedEmail)) normalizedEmail = "admin@smartbus.com";
        else if ("conductor".equals(normalizedEmail)) normalizedEmail = "conductor@smartbus.com";
        else if ("student".equals(normalizedEmail) || "commuter".equals(normalizedEmail)) normalizedEmail = "student@smartbus.com";

        // Check lockout
        try (Connection conn = connection();
             PreparedStatement chk = conn.prepareStatement("""
                     SELECT COUNT(*) FROM login_attempts
                     WHERE email = ? AND success = 0
                     AND attempt_time > datetime('now', '-15 minutes')""")) {
            chk.setString(1, normalizedEmail);
            try (ResultSet rs = chk.executeQuery()) {
                int recentFails = rs.next() ? rs.getInt(1) : 0;
                if (recentFails >= MAX_LOGIN_ATTEMPTS) {
                    // Calculate lockout remaining
                    try (PreparedStatement lt = conn.prepareStatement("""
                            SELECT attempt_time FROM login_attempts
                            WHERE email = ? AND success = 0
                            ORDER BY attempt_time DESC LIMIT 1""")) {
                        lt.setString(1, normalizedEmail);
                        try (ResultSet lrs = lt.executeQuery()) {
                            long minsLeft = LOCKOUT_MINUTES;
                            if (lrs.next()) {
                                // approximation based on lockout period
                                minsLeft = LOCKOUT_MINUTES - recentFails + MAX_LOGIN_ATTEMPTS;
                                minsLeft = Math.max(1, Math.min(LOCKOUT_MINUTES, minsLeft));
                            }
                            return new LoginResult(null, "LOCKED", 0, minsLeft);
                        }
                    }
                }

                // Verify credentials: check email or username match, and verify password hash
                // Also support common password aliases (e.g., cond123/conductor123, stud123/student123)
                String enteredHash = hashPassword(plainPassword);
                String altHash = enteredHash;
                if ("cond123".equals(plainPassword)) altHash = hashPassword("conductor123");
                else if ("conductor123".equals(plainPassword)) altHash = hashPassword("cond123");
                else if ("stud123".equals(plainPassword)) altHash = hashPassword("student123");
                else if ("student123".equals(plainPassword)) altHash = hashPassword("stud123");

                try (PreparedStatement auth = conn.prepareStatement("""
                        SELECT id, name, email, role, active FROM users
                        WHERE (LOWER(email) = ? OR LOWER(name) = ? OR (LOWER(role) = ? AND ? IN ('admin', 'conductor', 'student', 'commuter')))
                          AND (password = ? OR password = ?)""")) {
                    auth.setString(1, normalizedEmail);
                    auth.setString(2, rawInput.toLowerCase(Locale.ROOT));
                    auth.setString(3, rawInput.toLowerCase(Locale.ROOT));
                    auth.setString(4, rawInput.toLowerCase(Locale.ROOT));
                    auth.setString(5, enteredHash);
                    auth.setString(6, altHash);
                    try (ResultSet urs = auth.executeQuery()) {
                        boolean found = urs.next();
                        boolean active = found && urs.getBoolean("active");

                        // Log attempt
                        try (PreparedStatement log = conn.prepareStatement(
                                "INSERT INTO login_attempts(email, success) VALUES (?, ?)")) {
                            log.setString(1, normalizedEmail);
                            log.setInt(2, (found && active) ? 1 : 0);
                            log.executeUpdate();
                        }

                        if (!found) {
                            int remaining = MAX_LOGIN_ATTEMPTS - recentFails - 1;
                            return new LoginResult(null, "INVALID_CREDENTIALS", Math.max(0, remaining), 0);
                        }
                        if (!active) {
                            return new LoginResult(null, "ACCOUNT_DISABLED", 0, 0);
                        }

                        // Clear failed login attempts on successful login
                        try (PreparedStatement clr = conn.prepareStatement(
                                "DELETE FROM login_attempts WHERE email = ? AND success = 0")) {
                            clr.setString(1, normalizedEmail);
                            clr.executeUpdate();
                        }

                        User user = readUser(urs);
                        // Log successful login to audit
                        logAction(conn, user.id(), "LOGIN", "Role: " + user.role() + " | Email: " + user.email());
                        return new LoginResult(user, null, MAX_LOGIN_ATTEMPTS, 0);
                    }
                }
            }
        }
    }

    /** Legacy-compatible authenticate for --check mode */
    public User authenticate(String email, String password) throws SQLException {
        LoginResult result = login(email, password);
        return result.success() ? result.user() : null;
    }

    public User registerStudent(String name, String email, String password) throws SQLException {
        try (Connection conn = connection();
             PreparedStatement stmt = conn.prepareStatement(
                     "INSERT INTO users(name, email, password, role) VALUES (?, ?, ?, 'STUDENT')",
                     Statement.RETURN_GENERATED_KEYS)) {
            stmt.setString(1, name.trim());
            stmt.setString(2, email.trim().toLowerCase(Locale.ROOT));
            stmt.setString(3, hashPassword(password));
            stmt.executeUpdate();
            try (ResultSet keys = stmt.getGeneratedKeys()) {
                int id = keys.next() ? keys.getInt(1) : 0;
                User user = new User(id, name.trim(), email.trim().toLowerCase(Locale.ROOT), "STUDENT", true);
                logAction(conn, id, "REGISTER", "New STUDENT account: " + email);
                return user;
            }
        }
    }

    /** Admin creates a conductor account */
    public User createConductorAccount(String name, String email, String password, int adminId) throws SQLException {
        try (Connection conn = connection();
             PreparedStatement stmt = conn.prepareStatement(
                     "INSERT INTO users(name, email, password, role) VALUES (?, ?, ?, 'CONDUCTOR')",
                     Statement.RETURN_GENERATED_KEYS)) {
            stmt.setString(1, name.trim());
            stmt.setString(2, email.trim().toLowerCase(Locale.ROOT));
            stmt.setString(3, hashPassword(password));
            stmt.executeUpdate();
            try (ResultSet keys = stmt.getGeneratedKeys()) {
                int newId = keys.next() ? keys.getInt(1) : 0;
                logAction(conn, adminId, "CREATE_CONDUCTOR", "Created conductor: " + name + " <" + email + ">");
                return new User(newId, name.trim(), email.trim().toLowerCase(Locale.ROOT), "CONDUCTOR", true);
            }
        }
    }

    /** Change password for any user */
    public void changePassword(int userId, String oldPassword, String newPassword) throws SQLException {
        try (Connection conn = connection();
             PreparedStatement verify = conn.prepareStatement(
                     "SELECT id FROM users WHERE id = ? AND password = ?")) {
            verify.setInt(1, userId);
            verify.setString(2, hashPassword(oldPassword));
            try (ResultSet rs = verify.executeQuery()) {
                if (!rs.next()) throw new IllegalArgumentException("Current password is incorrect.");
            }
        }
        if (newPassword == null || newPassword.length() < 6)
            throw new IllegalArgumentException("New password must be at least 6 characters.");
        try (Connection conn = connection();
             PreparedStatement upd = conn.prepareStatement(
                     "UPDATE users SET password = ? WHERE id = ?")) {
            upd.setString(1, hashPassword(newPassword));
            upd.setInt(2, userId);
            upd.executeUpdate();
            logAction(conn, userId, "CHANGE_PASSWORD", "Password changed successfully.");
        }
    }

    /** Admin resets a user's password directly */
    public void adminResetPassword(int targetUserId, String newPassword, int adminId) throws SQLException {
        if (newPassword == null || newPassword.length() < 6)
            throw new IllegalArgumentException("Password must be at least 6 characters.");
        try (Connection conn = connection();
             PreparedStatement upd = conn.prepareStatement(
                     "UPDATE users SET password = ? WHERE id = ?")) {
            upd.setString(1, hashPassword(newPassword));
            upd.setInt(2, targetUserId);
            upd.executeUpdate();
            logAction(conn, adminId, "ADMIN_RESET_PASSWORD", "Reset password for user ID: " + targetUserId);
        }
    }

    /** Count of recent failed login attempts (for UI warning) */
    public int recentFailedAttempts(String email) throws SQLException {
        try (Connection conn = connection();
             PreparedStatement stmt = conn.prepareStatement("""
                     SELECT COUNT(*) FROM login_attempts
                     WHERE email = ? AND success = 0
                     AND attempt_time > datetime('now', '-15 minutes')""")) {
            stmt.setString(1, email.trim().toLowerCase(Locale.ROOT));
            try (ResultSet rs = stmt.executeQuery()) {
                return rs.next() ? rs.getInt(1) : 0;
            }
        }
    }

    // ── Audit Logging ─────────────────────────────────────────────────────────

    private void logAction(Connection conn, int userId, String action, String details) {
        try (PreparedStatement stmt = conn.prepareStatement(
                "INSERT INTO audit_log(user_id, action, details) VALUES (?, ?, ?)")) {
            stmt.setInt(1, userId);
            stmt.setString(2, action);
            stmt.setString(3, details);
            stmt.executeUpdate();
        } catch (SQLException ignored) { /* audit failure should not block operation */ }
    }

    public void logAction(int userId, String action, String details) throws SQLException {
        try (Connection conn = connection()) {
            logAction(conn, userId, action, details);
        }
    }

    public List<AuditEntry> getAuditLog(int limit) throws SQLException {
        List<AuditEntry> entries = new ArrayList<>();
        String sql = """
                SELECT al.id, COALESCE(u.name, 'System') AS user_name, al.action, al.details, al.created_at
                FROM audit_log al
                LEFT JOIN users u ON u.id = al.user_id
                ORDER BY al.id DESC LIMIT ?""";
        try (Connection conn = connection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setInt(1, limit);
            try (ResultSet rs = stmt.executeQuery()) {
                while (rs.next()) {
                    entries.add(new AuditEntry(rs.getInt("id"), rs.getString("user_name"),
                            rs.getString("action"), rs.getString("details"), rs.getString("created_at")));
                }
            }
        }
        return entries;
    }

    // ── Route Management ─────────────────────────────────────────────────────

    public List<Route> routes() throws SQLException {
        List<Route> routes = new ArrayList<>();
        try (Connection conn = connection();
             Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(
                     "SELECT id, route_name, fare FROM routes WHERE active = 1 ORDER BY route_name")) {
            while (rs.next()) {
                routes.add(new Route(rs.getInt("id"), rs.getString("route_name"), rs.getDouble("fare")));
            }
        }
        return routes;
    }

    public List<Route> allRoutes() throws SQLException {
        List<Route> routes = new ArrayList<>();
        try (Connection conn = connection();
             Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(
                     "SELECT id, route_name, fare, active FROM routes ORDER BY route_name")) {
            while (rs.next()) {
                routes.add(new Route(rs.getInt("id"), rs.getString("route_name"), rs.getDouble("fare")));
            }
        }
        return routes;
    }

    public void addRoute(String routeName, double fare, int adminId) throws SQLException {
        try (Connection conn = connection();
             PreparedStatement stmt = conn.prepareStatement(
                     "INSERT INTO routes(route_name, fare) VALUES (?, ?)")) {
            stmt.setString(1, routeName.trim());
            stmt.setDouble(2, fare);
            stmt.executeUpdate();
            logAction(conn, adminId, "ADD_ROUTE", "Added route: " + routeName + " @ Rs." + fare);
        }
    }

    public void updateRouteFare(int routeId, double newFare, int adminId) throws SQLException {
        try (Connection conn = connection();
             PreparedStatement stmt = conn.prepareStatement(
                     "UPDATE routes SET fare = ? WHERE id = ?")) {
            stmt.setDouble(1, newFare);
            stmt.setInt(2, routeId);
            stmt.executeUpdate();
            logAction(conn, adminId, "UPDATE_ROUTE_FARE", "Route ID " + routeId + " fare updated to Rs." + newFare);
        }
    }

    public void deactivateRoute(int routeId, int adminId) throws SQLException {
        try (Connection conn = connection();
             PreparedStatement stmt = conn.prepareStatement(
                     "UPDATE routes SET active = 0 WHERE id = ?")) {
            stmt.setInt(1, routeId);
            stmt.executeUpdate();
            logAction(conn, adminId, "DEACTIVATE_ROUTE", "Route ID " + routeId + " deactivated.");
        }
    }

    // ── Pass Management ───────────────────────────────────────────────────────

    public Pass generatePass(int studentId, Route route, String passType, int days, String payment) throws SQLException {
        LocalDate start = LocalDate.now();
        LocalDate end = start.plusDays(days);
        String code = "BP" + start.format(CODE_DATE) + studentId + String.valueOf(System.nanoTime()).substring(9);
        double factor = days <= 31 ? 1 : days <= 93 ? 2.7 : 5.0;
        double amount = route.fare() * factor;
        try (Connection conn = connection();
             PreparedStatement expire = conn.prepareStatement(
                     "UPDATE passes SET status = 'REPLACED' WHERE student_id = ? AND status = 'ACTIVE'");
             PreparedStatement insert = conn.prepareStatement("""
                     INSERT INTO passes(pass_code, student_id, route_id, pass_type, start_date, valid_until,
                                        amount, payment_method) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                     """, Statement.RETURN_GENERATED_KEYS)) {
            conn.setAutoCommit(false);
            expire.setInt(1, studentId);
            expire.executeUpdate();
            insert.setString(1, code);
            insert.setInt(2, studentId);
            insert.setInt(3, route.id());
            insert.setString(4, passType);
            insert.setString(5, start.toString());
            insert.setString(6, end.toString());
            insert.setDouble(7, amount);
            insert.setString(8, payment);
            insert.executeUpdate();
            conn.commit();
            logAction(conn, studentId, "GENERATE_PASS",
                    "Pass: " + code + " | Route: " + route.name() + " | " + days + " days");
        }
        return findPass(code);
    }

    public void saveQrPath(String passCode, String path) throws SQLException {
        try (Connection conn = connection();
             PreparedStatement stmt = conn.prepareStatement("UPDATE passes SET qr_path = ? WHERE pass_code = ?")) {
            stmt.setString(1, path);
            stmt.setString(2, passCode);
            stmt.executeUpdate();
        }
    }

    public Pass activePass(int studentId) throws SQLException {
        try (Connection conn = connection();
             PreparedStatement stmt = conn.prepareStatement("""
                     SELECT p.*, u.name AS student_name, r.route_name
                     FROM passes p JOIN users u ON u.id = p.student_id JOIN routes r ON r.id = p.route_id
                     WHERE p.student_id = ? AND p.status = 'ACTIVE'
                     ORDER BY p.id DESC LIMIT 1""")) {
            stmt.setInt(1, studentId);
            try (ResultSet rs = stmt.executeQuery()) {
                return rs.next() ? readPass(rs) : null;
            }
        }
    }

    public Pass findPass(String passCode) throws SQLException {
        try (Connection conn = connection();
             PreparedStatement stmt = conn.prepareStatement("""
                     SELECT p.*, u.name AS student_name, r.route_name
                     FROM passes p JOIN users u ON u.id = p.student_id JOIN routes r ON r.id = p.route_id
                     WHERE p.pass_code = ?""")) {
            stmt.setString(1, passCode.trim());
            try (ResultSet rs = stmt.executeQuery()) {
                return rs.next() ? readPass(rs) : null;
            }
        }
    }

    public List<Pass> passesForStudent(int studentId) throws SQLException {
        return selectPasses("WHERE p.student_id = ?", studentId);
    }

    public List<Pass> allPasses() throws SQLException {
        return selectPasses("", null);
    }

    private List<Pass> selectPasses(String where, Integer value) throws SQLException {
        List<Pass> passes = new ArrayList<>();
        String sql = """
                SELECT p.*, u.name AS student_name, r.route_name
                FROM passes p JOIN users u ON u.id = p.student_id JOIN routes r ON r.id = p.route_id
                """ + where + " ORDER BY p.id DESC";
        try (Connection conn = connection(); PreparedStatement stmt = conn.prepareStatement(sql)) {
            if (value != null) stmt.setInt(1, value);
            try (ResultSet rs = stmt.executeQuery()) {
                while (rs.next()) passes.add(readPass(rs));
            }
        }
        return passes;
    }

    // ── Verification ─────────────────────────────────────────────────────────

    public Verification verify(String passCode, int conductorId) throws SQLException {
        Pass pass = findPass(passCode);
        String result = pass != null && pass.currentlyValid() ? "VALID" : "INVALID";
        if (pass != null) {
            try (Connection conn = connection();
                 PreparedStatement stmt = conn.prepareStatement(
                         "INSERT INTO verifications(pass_id, conductor_id, result) VALUES (?, ?, ?)")) {
                stmt.setInt(1, pass.id());
                stmt.setInt(2, conductorId);
                stmt.setString(3, result);
                stmt.executeUpdate();
                logAction(conn, conductorId, "VERIFY_PASS",
                        "Pass: " + passCode + " | Result: " + result + " | Passenger: " + pass.studentName());
            }
        }
        return new Verification(pass, result, "Now", "");
    }

    public List<Verification> verificationHistory() throws SQLException {
        List<Verification> entries = new ArrayList<>();
        try (Connection conn = connection();
             Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery("""
                     SELECT v.result, v.verified_at, c.name AS conductor_name,
                            p.*, s.name AS student_name, r.route_name
                     FROM verifications v JOIN passes p ON p.id = v.pass_id
                     JOIN users c ON c.id = v.conductor_id
                     JOIN users s ON s.id = p.student_id JOIN routes r ON r.id = p.route_id
                     ORDER BY v.id DESC LIMIT 100""")) {
            while (rs.next()) {
                entries.add(new Verification(readPass(rs), rs.getString("result"),
                        rs.getString("verified_at"), rs.getString("conductor_name")));
            }
        }
        return entries;
    }

    // ── Conductor Shift Management ───────────────────────────────────────────

    public ConductorShift startShift(int conductorId, int routeId) throws SQLException {
        // End any active shift first
        try (Connection conn = connection();
             PreparedStatement end = conn.prepareStatement(
                     "UPDATE conductor_shifts SET active = 0, end_time = CURRENT_TIMESTAMP WHERE conductor_id = ? AND active = 1")) {
            end.setInt(1, conductorId);
            end.executeUpdate();
        }
        try (Connection conn = connection();
             PreparedStatement stmt = conn.prepareStatement(
                     "INSERT INTO conductor_shifts(conductor_id, route_id) VALUES (?, ?)",
                     Statement.RETURN_GENERATED_KEYS)) {
            stmt.setInt(1, conductorId);
            stmt.setInt(2, routeId);
            stmt.executeUpdate();
            logAction(conn, conductorId, "SHIFT_START", "Route ID: " + routeId);
            try (ResultSet keys = stmt.getGeneratedKeys()) {
                int shiftId = keys.next() ? keys.getInt(1) : 0;
                return getShift(shiftId);
            }
        }
    }

    public ConductorShift endShift(int conductorId) throws SQLException {
        ConductorShift active = activeShift(conductorId);
        if (active == null) return null;
        try (Connection conn = connection();
             PreparedStatement stmt = conn.prepareStatement(
                     "UPDATE conductor_shifts SET active = 0, end_time = CURRENT_TIMESTAMP WHERE conductor_id = ? AND active = 1")) {
            stmt.setInt(1, conductorId);
            stmt.executeUpdate();
            logAction(conn, conductorId, "SHIFT_END",
                    "Route: " + active.routeName() + " | Passengers: " + active.passengersBoarded());
        }
        return getShift(active.id());
    }

    public void incrementPassengerCount(int conductorId) throws SQLException {
        try (Connection conn = connection();
             PreparedStatement stmt = conn.prepareStatement(
                     "UPDATE conductor_shifts SET passengers_boarded = passengers_boarded + 1 WHERE conductor_id = ? AND active = 1")) {
            stmt.setInt(1, conductorId);
            stmt.executeUpdate();
        }
    }

    public ConductorShift activeShift(int conductorId) throws SQLException {
        try (Connection conn = connection();
             PreparedStatement stmt = conn.prepareStatement("""
                     SELECT cs.*, u.name AS conductor_name, r.route_name
                     FROM conductor_shifts cs
                     JOIN users u ON u.id = cs.conductor_id
                     JOIN routes r ON r.id = cs.route_id
                     WHERE cs.conductor_id = ? AND cs.active = 1
                     ORDER BY cs.id DESC LIMIT 1""")) {
            stmt.setInt(1, conductorId);
            try (ResultSet rs = stmt.executeQuery()) {
                return rs.next() ? readShift(rs) : null;
            }
        }
    }

    public List<ConductorShift> shiftHistory(int conductorId, int limit) throws SQLException {
        List<ConductorShift> list = new ArrayList<>();
        try (Connection conn = connection();
             PreparedStatement stmt = conn.prepareStatement("""
                     SELECT cs.*, u.name AS conductor_name, r.route_name
                     FROM conductor_shifts cs
                     JOIN users u ON u.id = cs.conductor_id
                     JOIN routes r ON r.id = cs.route_id
                     WHERE cs.conductor_id = ?
                     ORDER BY cs.id DESC LIMIT ?""")) {
            stmt.setInt(1, conductorId);
            stmt.setInt(2, limit);
            try (ResultSet rs = stmt.executeQuery()) {
                while (rs.next()) list.add(readShift(rs));
            }
        }
        return list;
    }

    private ConductorShift getShift(int shiftId) throws SQLException {
        try (Connection conn = connection();
             PreparedStatement stmt = conn.prepareStatement("""
                     SELECT cs.*, u.name AS conductor_name, r.route_name
                     FROM conductor_shifts cs
                     JOIN users u ON u.id = cs.conductor_id
                     JOIN routes r ON r.id = cs.route_id
                     WHERE cs.id = ?""")) {
            stmt.setInt(1, shiftId);
            try (ResultSet rs = stmt.executeQuery()) {
                return rs.next() ? readShift(rs) : null;
            }
        }
    }

    private ConductorShift readShift(ResultSet rs) throws SQLException {
        return new ConductorShift(
                rs.getInt("id"), rs.getInt("conductor_id"), rs.getString("conductor_name"),
                rs.getInt("route_id"), rs.getString("route_name"),
                rs.getString("start_time"), rs.getString("end_time"),
                rs.getInt("passengers_boarded"), rs.getInt("active") == 1);
    }

    // ── System Alerts / Broadcasts ───────────────────────────────────────────

    public void broadcastAlert(String title, String message, String severity, int adminId) throws SQLException {
        try (Connection conn = connection();
             PreparedStatement stmt = conn.prepareStatement(
                     "INSERT INTO system_alerts(title, message, severity, created_by) VALUES (?, ?, ?, ?)")) {
            stmt.setString(1, title.trim());
            stmt.setString(2, message.trim());
            stmt.setString(3, severity);
            stmt.setInt(4, adminId);
            stmt.executeUpdate();
            logAction(conn, adminId, "BROADCAST_ALERT", "Title: " + title + " | Severity: " + severity);
        }
    }

    public void dismissAlert(int alertId, int adminId) throws SQLException {
        try (Connection conn = connection();
             PreparedStatement stmt = conn.prepareStatement(
                     "UPDATE system_alerts SET active = 0 WHERE id = ?")) {
            stmt.setInt(1, alertId);
            stmt.executeUpdate();
            logAction(conn, adminId, "DISMISS_ALERT", "Alert ID: " + alertId);
        }
    }

    public List<SystemAlert> getActiveAlerts() throws SQLException {
        List<SystemAlert> alerts = new ArrayList<>();
        String sql = """
                SELECT sa.*, u.name AS creator_name
                FROM system_alerts sa
                LEFT JOIN users u ON u.id = sa.created_by
                WHERE sa.active = 1
                ORDER BY sa.id DESC""";
        try (Connection conn = connection();
             Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(sql)) {
            while (rs.next()) {
                alerts.add(new SystemAlert(
                        rs.getInt("id"), rs.getString("title"), rs.getString("message"),
                        rs.getString("severity"), rs.getString("creator_name"),
                        rs.getString("created_at"), true));
            }
        }
        return alerts;
    }

    // ── User Management ───────────────────────────────────────────────────────

    public List<User> users() throws SQLException {
        List<User> users = new ArrayList<>();
        try (Connection conn = connection();
             Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(
                     "SELECT id, name, email, role, active FROM users ORDER BY role, name")) {
            while (rs.next()) users.add(readUser(rs));
        }
        return users;
    }

    public void toggleUser(int id) throws SQLException {
        try (Connection conn = connection();
             PreparedStatement stmt = conn.prepareStatement(
                     "UPDATE users SET active = CASE active WHEN 1 THEN 0 ELSE 1 END WHERE id = ? AND role <> 'ADMIN'")) {
            stmt.setInt(1, id);
            stmt.executeUpdate();
        }
    }

    // ── Route Issues ──────────────────────────────────────────────────────────

    public void reportIssue(int routeId, int userId, String issueType, String severity,
                            String stopLocation, String description) throws SQLException {
        try (Connection conn = connection();
             PreparedStatement stmt = conn.prepareStatement("""
                     INSERT INTO route_issues(route_id, user_id, issue_type, severity, stop_location, description)
                     VALUES (?, ?, ?, ?, ?, ?)""")) {
            stmt.setInt(1, routeId);
            stmt.setInt(2, userId);
            stmt.setString(3, issueType);
            stmt.setString(4, severity);
            stmt.setString(5, stopLocation == null ? "" : stopLocation.trim());
            stmt.setString(6, description.trim());
            stmt.executeUpdate();
            logAction(conn, userId, "REPORT_ISSUE",
                    "Route ID: " + routeId + " | Type: " + issueType + " | Severity: " + severity);
        }
    }

    public void updateIssueStatus(int issueId, String status, String adminNotes) throws SQLException {
        try (Connection conn = connection();
             PreparedStatement stmt = conn.prepareStatement("""
                     UPDATE route_issues SET status = ?, admin_notes = ?,
                     resolved_at = CASE WHEN ? = 'RESOLVED' THEN CURRENT_TIMESTAMP ELSE resolved_at END
                     WHERE id = ?""")) {
            stmt.setString(1, status);
            stmt.setString(2, adminNotes == null ? "" : adminNotes.trim());
            stmt.setString(3, status);
            stmt.setInt(4, issueId);
            stmt.executeUpdate();
        }
    }

    public List<RouteIssue> allIssues() throws SQLException { return selectIssues("", null); }
    public List<RouteIssue> activeIssues() throws SQLException { return selectIssues("WHERE ri.status <> 'RESOLVED'", null); }
    public List<RouteIssue> issuesForUser(int userId) throws SQLException { return selectIssues("WHERE ri.user_id = ?", userId); }
    public List<RouteIssue> activeIssuesForRoute(int routeId) throws SQLException { return selectIssues("WHERE ri.route_id = ? AND ri.status <> 'RESOLVED'", routeId); }

    private List<RouteIssue> selectIssues(String where, Integer param) throws SQLException {
        List<RouteIssue> list = new ArrayList<>();
        String sql = """
                SELECT ri.*, r.route_name, u.name AS reporter_name, u.role AS reporter_role
                FROM route_issues ri
                JOIN routes r ON r.id = ri.route_id
                JOIN users u ON u.id = ri.user_id
                """ + where + " ORDER BY ri.id DESC";
        try (Connection conn = connection(); PreparedStatement stmt = conn.prepareStatement(sql)) {
            if (param != null) stmt.setInt(1, param);
            try (ResultSet rs = stmt.executeQuery()) {
                while (rs.next()) {
                    list.add(new RouteIssue(
                            rs.getInt("id"), rs.getInt("route_id"), rs.getString("route_name"),
                            rs.getInt("user_id"), rs.getString("reporter_name"), rs.getString("reporter_role"),
                            rs.getString("issue_type"), rs.getString("severity"), rs.getString("stop_location"),
                            rs.getString("description"), rs.getString("status"), rs.getString("admin_notes"),
                            rs.getString("created_at"), rs.getString("resolved_at")));
                }
            }
        }
        return list;
    }

    // ── Feedback ──────────────────────────────────────────────────────────────

    public void submitFeedback(int routeId, int userId, String category, int rating, String comments) throws SQLException {
        try (Connection conn = connection();
             PreparedStatement stmt = conn.prepareStatement("""
                     INSERT INTO feedback(route_id, user_id, category, rating, comments)
                     VALUES (?, ?, ?, ?, ?)""")) {
            stmt.setInt(1, routeId);
            stmt.setInt(2, userId);
            stmt.setString(3, category);
            stmt.setInt(4, rating);
            stmt.setString(5, comments == null ? "" : comments.trim());
            stmt.executeUpdate();
        }
    }

    public List<Feedback> allFeedback() throws SQLException {
        List<Feedback> list = new ArrayList<>();
        try (Connection conn = connection();
             Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery("""
                     SELECT f.*, r.route_name, u.name AS user_name
                     FROM feedback f
                     JOIN routes r ON r.id = f.route_id
                     JOIN users u ON u.id = f.user_id
                     ORDER BY f.id DESC""")) {
            while (rs.next()) {
                list.add(new Feedback(rs.getInt("id"), rs.getInt("route_id"), rs.getString("route_name"),
                        rs.getInt("user_id"), rs.getString("user_name"), rs.getString("category"),
                        rs.getInt("rating"), rs.getString("comments"), rs.getString("created_at")));
            }
        }
        return list;
    }

    // ── Lost & Found ──────────────────────────────────────────────────────────

    public void reportLostItem(int routeId, int userId, String itemName, String itemType,
                               String description, String dateLost, String contactInfo) throws SQLException {
        try (Connection conn = connection();
             PreparedStatement stmt = conn.prepareStatement("""
                     INSERT INTO lost_found(route_id, user_id, item_name, item_type, description, date_lost, contact_info)
                     VALUES (?, ?, ?, ?, ?, ?, ?)""")) {
            stmt.setInt(1, routeId);
            stmt.setInt(2, userId);
            stmt.setString(3, itemName.trim());
            stmt.setString(4, itemType);
            stmt.setString(5, description.trim());
            stmt.setString(6, dateLost);
            stmt.setString(7, contactInfo.trim());
            stmt.executeUpdate();
        }
    }

    public void updateLostStatus(int itemId, String status) throws SQLException {
        try (Connection conn = connection();
             PreparedStatement stmt = conn.prepareStatement("UPDATE lost_found SET status = ? WHERE id = ?")) {
            stmt.setString(1, status);
            stmt.setInt(2, itemId);
            stmt.executeUpdate();
        }
    }

    public List<LostFoundItem> allLostFound() throws SQLException {
        List<LostFoundItem> list = new ArrayList<>();
        try (Connection conn = connection();
             Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery("""
                     SELECT lf.*, r.route_name, u.name AS reporter_name
                     FROM lost_found lf
                     JOIN routes r ON r.id = lf.route_id
                     JOIN users u ON u.id = lf.user_id
                     ORDER BY lf.id DESC""")) {
            while (rs.next()) {
                list.add(new LostFoundItem(rs.getInt("id"), rs.getInt("route_id"), rs.getString("route_name"),
                        rs.getInt("user_id"), rs.getString("reporter_name"), rs.getString("item_name"),
                        rs.getString("item_type"), rs.getString("description"), rs.getString("date_lost"),
                        rs.getString("status"), rs.getString("contact_info"), rs.getString("created_at")));
            }
        }
        return list;
    }

    // ── Route Health & Analytics ──────────────────────────────────────────────

    public List<RouteHealth> routeHealthReport() throws SQLException {
        List<RouteHealth> list = new ArrayList<>();
        try (Connection conn = connection();
             Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery("""
                     SELECT r.id AS route_id, r.route_name,
                            COALESCE(AVG(f.rating), 0.0) AS avg_rating,
                            COUNT(DISTINCT f.id) AS feedback_count,
                            COUNT(DISTINCT CASE WHEN ri.status <> 'RESOLVED' THEN ri.id END) AS open_issues,
                            COUNT(DISTINCT ri.id) AS total_issues
                     FROM routes r
                     LEFT JOIN feedback f ON f.route_id = r.id
                     LEFT JOIN route_issues ri ON ri.route_id = r.id
                     WHERE r.active = 1
                     GROUP BY r.id, r.route_name
                     ORDER BY open_issues DESC, avg_rating ASC""")) {
            while (rs.next()) {
                double avg = rs.getDouble("avg_rating");
                int fbCount = rs.getInt("feedback_count");
                int openIssues = rs.getInt("open_issues");
                int totalIssues = rs.getInt("total_issues");
                int score = 100 - (openIssues * 20);
                if (fbCount > 0) {
                    score = (int) Math.round((score * 0.5) + ((avg / 5.0) * 100.0 * 0.5));
                }
                score = Math.max(10, Math.min(100, score));
                list.add(new RouteHealth(rs.getInt("route_id"), rs.getString("route_name"),
                        avg, fbCount, openIssues, totalIssues, score));
            }
        }
        return list;
    }

    public DashboardStats stats() throws SQLException {
        try (Connection conn = connection(); Statement stmt = conn.createStatement()) {
            int users       = scalarInt(stmt, "SELECT COUNT(*) FROM users");
            int active      = scalarInt(stmt, "SELECT COUNT(*) FROM passes WHERE status = 'ACTIVE'");
            int scans       = scalarInt(stmt, "SELECT COUNT(*) FROM verifications");
            double revenue;
            try (ResultSet rs = stmt.executeQuery("SELECT COALESCE(SUM(amount), 0) FROM passes")) {
                revenue = rs.next() ? rs.getDouble(1) : 0;
            }
            int openIssues = scalarInt(stmt, "SELECT COUNT(*) FROM route_issues WHERE status <> 'RESOLVED'");
            double avgRating;
            try (ResultSet rs = stmt.executeQuery("SELECT COALESCE(AVG(rating), 0.0) FROM feedback")) {
                avgRating = rs.next() ? rs.getDouble(1) : 0.0;
            }
            int lostItems = scalarInt(stmt, "SELECT COUNT(*) FROM lost_found WHERE status = 'LOST'");
            return new DashboardStats(users, active, scans, revenue, openIssues, avgRating, lostItems);
        }
    }

    // ── CSV Export ────────────────────────────────────────────────────────────

    public String exportIssuesCsv() throws SQLException {
        StringBuilder sb = new StringBuilder();
        sb.append("ID,Route,Issue Type,Severity,Stop Location,Reporter,Status,Admin Notes,Created At\n");
        for (RouteIssue i : allIssues()) {
            sb.append(csvRow(String.valueOf(i.id()), i.routeName(), i.issueType(), i.severity(),
                    i.stopLocation(), i.reporterName(), i.status(),
                    i.adminNotes() != null ? i.adminNotes() : "", i.createdAt()));
        }
        return sb.toString();
    }

    public String exportFeedbackCsv() throws SQLException {
        StringBuilder sb = new StringBuilder();
        sb.append("ID,Route,Passenger,Category,Rating,Comments,Submitted At\n");
        for (Feedback f : allFeedback()) {
            sb.append(csvRow(String.valueOf(f.id()), f.routeName(), f.userName(),
                    f.category(), String.valueOf(f.rating()), f.comments(), f.createdAt()));
        }
        return sb.toString();
    }

    public String exportPassesCsv() throws SQLException {
        StringBuilder sb = new StringBuilder();
        sb.append("Pass Code,Student,Route,Type,Amount,Payment,Valid Until,Status\n");
        for (Pass p : allPasses()) {
            sb.append(csvRow(p.code(), p.studentName(), p.routeName(), p.passType(),
                    String.format(Locale.US, "%.2f", p.amount()), p.paymentMethod(),
                    p.validUntil().toString(), p.status()));
        }
        return sb.toString();
    }

    private String csvRow(String... fields) {
        StringBuilder row = new StringBuilder();
        for (int i = 0; i < fields.length; i++) {
            String f = fields[i] == null ? "" : fields[i].replace("\"", "\"\"");
            row.append("\"").append(f).append("\"");
            if (i < fields.length - 1) row.append(",");
        }
        return row.append("\n").toString();
    }

    // ── Seed Data ─────────────────────────────────────────────────────────────

    private void seedData() throws SQLException {
        try (Connection conn = connection(); Statement stmt = conn.createStatement()) {
            insertUserIfMissing(conn, "Admin User",    "admin@smartbus.com",     "admin123",     "ADMIN");
            insertUserIfMissing(conn, "Harshith Kumar","student@smartbus.com",   "student123",   "STUDENT");
            insertUserIfMissing(conn, "Ramesh B",      "conductor@smartbus.com", "conductor123", "CONDUCTOR");

            // Core city routes
            insertRouteIfMissing(conn, "Kengeri Bus Stand -> Majestic (KBS)", 750);
            insertRouteIfMissing(conn, "Electronic City Phase 1 -> Silk Board Junction", 620);
            insertRouteIfMissing(conn, "Yelahanka New Town -> Hebbal Flyover", 540);
            insertRouteIfMissing(conn, "Whitefield ITPL Gate -> KR Puram Railway Station", 680);
            insertRouteIfMissing(conn, "Kempegowda International Airport -> Mekhri Circle", 1100);
            insertRouteIfMissing(conn, "Yelahanka Old Town -> Yeshwanthpur Circle", 480);
            insertRouteIfMissing(conn, "Hebbal Lake View -> Shivajinagar Bus Stand", 430);
            insertRouteIfMissing(conn, "RT Nagar Main Road -> Majestic (KBS)", 390);
            insertRouteIfMissing(conn, "Bannerghatta Road -> JP Nagar 7th Phase", 560);
            insertRouteIfMissing(conn, "BTM Layout 2nd Stage -> Silk Board Junction", 310);
            insertRouteIfMissing(conn, "Jayanagar 4th Block -> Lalbagh Botanical Garden", 280);
            insertRouteIfMissing(conn, "Banashankari Bus Stand -> Kengeri Bus Stand", 420);
            insertRouteIfMissing(conn, "Marathahalli Bridge -> Whitefield ITPL Gate", 490);
            insertRouteIfMissing(conn, "Indiranagar 100ft Road -> MG Road Metro Station", 350);
            insertRouteIfMissing(conn, "HAL Old Airport Road -> Koramangala 5th Block", 370);
            insertRouteIfMissing(conn, "Sarjapur Road ORR Junction -> Electronic City Phase 1", 580);
            insertRouteIfMissing(conn, "Rajajinagar 1st Block -> Yeshwanthpur Circle", 320);
            insertRouteIfMissing(conn, "Nagarbhavi Circle -> Majestic (KBS)", 460);
            insertRouteIfMissing(conn, "Yelahanka -> Whitefield (Express)", 920);
            insertRouteIfMissing(conn, "Electronic City -> Hebbal (Via ORR)", 1050);

            List<Integer> routeIds = new ArrayList<>();
            try (ResultSet rs = stmt.executeQuery("SELECT id FROM routes ORDER BY id")) {
                while (rs.next()) routeIds.add(rs.getInt(1));
            }
            int r0 = !routeIds.isEmpty() ? routeIds.get(0) : 1;
            int r1 = routeIds.size() > 1 ? routeIds.get(1) : r0;
            int r2 = routeIds.size() > 2 ? routeIds.get(2) : r0;
            int r3 = routeIds.size() > 3 ? routeIds.get(3) : r0;

            int stuId = scalarInt(stmt, "SELECT id FROM users WHERE role = 'STUDENT' LIMIT 1");
            int conId = scalarInt(stmt, "SELECT id FROM users WHERE role = 'CONDUCTOR' LIMIT 1");
            if (stuId == 0) stuId = 2;
            if (conId == 0) conId = 3;

            if (scalarInt(stmt, "SELECT COUNT(*) FROM route_issues") == 0) {
                insertIssue(conn, r1, stuId, "TRAFFIC_DELAY", "HIGH", "Silk Board Junction flyover",
                        "Water-logging causing 35 min bus delay on Outer Ring Road.", "INVESTIGATING",
                        "Traffic police notified. Standby shuttle dispatched.");
                insertIssue(conn, r2, stuId, "OVERCROWDING", "MEDIUM", "ITPL Main Gate Stop",
                        "Morning 8:45 AM bus #500D is completely packed; students unable to board.", "REPORTED", null);
                insertIssue(conn, r3, conId, "BREAKDOWN", "CRITICAL", "Near Mekhri Circle underpass",
                        "Engine overheating on Volvo bus KA-01-FA-1092; passengers transferred.", "RESOLVED",
                        "Replacement Volvo bus dispatched from KBS Depot. Cleared.");
                insertIssue(conn, r0, stuId, "ROAD_DIVERSION", "LOW", "Near Kengeri Satellite Town",
                        "Flyover construction ongoing; temporary 10 min diversion via Ring Road.", "RESOLVED",
                        "Signage placed and drivers notified.");
            }

            if (scalarInt(stmt, "SELECT COUNT(*) FROM feedback") == 0) {
                insertFeedback(conn, r0, stuId, "Punctuality & Timeliness", 5, "Always on time at KBS platform 18. Very smooth commute!");
                insertFeedback(conn, r1, stuId, "Bus Cleanliness & Hygiene", 4, "Clean bus interiors, functioning AC, and smooth ride.");
                insertFeedback(conn, r2, stuId, "Staff / Conductor Politeness", 5, "Conductor was polite and guided new college students.");
                insertFeedback(conn, r3, stuId, "Driving Safety", 3, "Driver was harsh braking near Dairy Circle junction.");
                insertFeedback(conn, r0, stuId, "General Ride Comfort", 4, "Comfortable seating on Yelahanka route.");
            }

            if (scalarInt(stmt, "SELECT COUNT(*) FROM lost_found") == 0) {
                insertLostFound(conn, r0, stuId, "Black Lenovo Laptop Bag", "Bag / Backpack",
                        "Left on middle seats near emergency exit, contains notebooks and charger.", "2026-11-20",
                        "FOUND", "Depot Officer Mr. Kumar (Ph: 9845012345, KBS Counter 3)");
                insertLostFound(conn, r2, stuId, "Student College ID & Metro Pass", "ID Card / Wallet",
                        "Blue lanyard BMSCE college student ID card.", "2026-11-21",
                        "LOST", "Harshith Kumar (harshith@gmail.com / 9876543210)");
            }
        }
    }

    // ── Private Helpers ───────────────────────────────────────────────────────

    private Connection connection() throws SQLException {
        Connection conn = DriverManager.getConnection(DB_URL);
        try (Statement s = conn.createStatement()) {
            s.execute("PRAGMA foreign_keys = ON");
            s.execute("PRAGMA journal_mode=WAL");
        }
        return conn;
    }

    private void insertUserIfMissing(Connection conn, String name, String email, String password, String role)
            throws SQLException {
        try (PreparedStatement chk = conn.prepareStatement("SELECT id, password FROM users WHERE email = ?")) {
            chk.setString(1, email.toLowerCase(Locale.ROOT));
            try (ResultSet rs = chk.executeQuery()) {
                if (!rs.next()) {
                    // Insert new user with hashed password
                    try (PreparedStatement ins = conn.prepareStatement(
                            "INSERT OR IGNORE INTO users(name, email, password, role) VALUES (?, ?, ?, ?)")) {
                        ins.setString(1, name);
                        ins.setString(2, email.toLowerCase(Locale.ROOT));
                        ins.setString(3, hashPassword(password));
                        ins.setString(4, role);
                        ins.executeUpdate();
                    }
                } else {
                    // Migrate plaintext password if needed
                    String pwd = rs.getString("password");
                    if (pwd != null && pwd.length() < 60) {
                        try (PreparedStatement upd = conn.prepareStatement(
                                "UPDATE users SET password = ? WHERE email = ?")) {
                            upd.setString(1, hashPassword(password));
                            upd.setString(2, email.toLowerCase(Locale.ROOT));
                            upd.executeUpdate();
                        }
                    }
                }
            }
        }
    }

    private void insertRouteIfMissing(Connection conn, String routeName, double fare) throws SQLException {
        try (PreparedStatement stmt = conn.prepareStatement(
                "INSERT OR IGNORE INTO routes(route_name, fare) VALUES (?, ?)")) {
            stmt.setString(1, routeName);
            stmt.setDouble(2, fare);
            stmt.executeUpdate();
        }
    }

    private void insertIssue(Connection conn, int routeId, int userId, String type, String severity,
                             String stop, String desc, String status, String notes) throws SQLException {
        try (PreparedStatement stmt = conn.prepareStatement("""
                INSERT INTO route_issues(route_id, user_id, issue_type, severity, stop_location, description, status, admin_notes)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)""")) {
            stmt.setInt(1, routeId); stmt.setInt(2, userId); stmt.setString(3, type);
            stmt.setString(4, severity); stmt.setString(5, stop); stmt.setString(6, desc);
            stmt.setString(7, status); stmt.setString(8, notes);
            stmt.executeUpdate();
        }
    }

    private void insertFeedback(Connection conn, int routeId, int userId, String cat, int rating, String comments)
            throws SQLException {
        try (PreparedStatement stmt = conn.prepareStatement(
                "INSERT INTO feedback(route_id, user_id, category, rating, comments) VALUES (?, ?, ?, ?, ?)")) {
            stmt.setInt(1, routeId); stmt.setInt(2, userId); stmt.setString(3, cat);
            stmt.setInt(4, rating); stmt.setString(5, comments);
            stmt.executeUpdate();
        }
    }

    private void insertLostFound(Connection conn, int routeId, int userId, String name, String type,
                                 String desc, String date, String status, String contact) throws SQLException {
        try (PreparedStatement stmt = conn.prepareStatement("""
                INSERT INTO lost_found(route_id, user_id, item_name, item_type, description, date_lost, status, contact_info)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)""")) {
            stmt.setInt(1, routeId); stmt.setInt(2, userId); stmt.setString(3, name);
            stmt.setString(4, type); stmt.setString(5, desc); stmt.setString(6, date);
            stmt.setString(7, status); stmt.setString(8, contact);
            stmt.executeUpdate();
        }
    }

    private int scalarInt(Statement stmt, String sql) throws SQLException {
        try (ResultSet rs = stmt.executeQuery(sql)) {
            return rs.next() ? rs.getInt(1) : 0;
        }
    }

    private User readUser(ResultSet rs) throws SQLException {
        return new User(rs.getInt("id"), rs.getString("name"), rs.getString("email"),
                rs.getString("role"), rs.getBoolean("active"));
    }

    private Pass readPass(ResultSet rs) throws SQLException {
        return new Pass(rs.getInt("id"), rs.getString("pass_code"), rs.getInt("student_id"),
                rs.getString("student_name"), rs.getString("route_name"), rs.getString("pass_type"),
                LocalDate.parse(rs.getString("start_date")), LocalDate.parse(rs.getString("valid_until")),
                rs.getDouble("amount"), rs.getString("payment_method"), rs.getString("status"),
                rs.getString("qr_path"));
    }
}
