package com.smartbus;

import javax.swing.BorderFactory;
import javax.swing.Box;
import javax.swing.BoxLayout;
import javax.swing.ImageIcon;
import javax.swing.JButton;
import javax.swing.JComboBox;
import javax.swing.JComponent;
import javax.swing.JDialog;
import javax.swing.JFileChooser;
import javax.swing.JFrame;
import javax.swing.JLabel;
import javax.swing.JPanel;
import javax.swing.JPasswordField;
import javax.swing.JScrollPane;
import javax.swing.JTable;
import javax.swing.JTextArea;
import javax.swing.JTextField;
import javax.swing.SwingConstants;
import javax.swing.SwingUtilities;
import javax.swing.Timer;
import javax.swing.UIManager;
import javax.swing.border.EmptyBorder;
import javax.swing.filechooser.FileNameExtensionFilter;
import javax.swing.table.DefaultTableCellRenderer;
import javax.swing.table.DefaultTableModel;
import java.awt.BasicStroke;
import java.awt.BorderLayout;
import java.awt.CardLayout;
import java.awt.Color;
import java.awt.Component;
import java.awt.Cursor;
import java.awt.Dimension;
import java.awt.FlowLayout;
import java.awt.Font;
import java.awt.FontMetrics;
import java.awt.GradientPaint;
import java.awt.Graphics;
import java.awt.Graphics2D;
import java.awt.GridBagLayout;
import java.awt.GridLayout;
import java.awt.Image;
import java.awt.Point;
import java.awt.RenderingHints;
import java.awt.event.MouseAdapter;
import java.awt.event.MouseEvent;
import java.awt.event.MouseMotionAdapter;
import java.awt.geom.Path2D;
import java.io.File;
import java.nio.file.Path;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

public final class SmartBusApp extends JFrame {
    // ── 2026 Modern SaaS Color Palette ──────────────────────────────────────
    public static final Color HEADER_BG      = new Color(11, 25, 44);
    public static final Color CANVAS_BG      = new Color(246, 248, 252);
    public static final Color CARD_WHITE     = Color.WHITE;
    public static final Color BORDER_LIGHT   = new Color(228, 235, 243);
    public static final Color PRIMARY        = new Color(24, 114, 184);
    public static final Color PRIMARY_HOVER  = new Color(18, 92, 150);
    public static final Color ACCENT_AMBER   = new Color(245, 147, 10);
    public static final Color SUCCESS_GREEN  = new Color(16, 149, 93);
    public static final Color DANGER_RED     = new Color(220, 38, 38);
    public static final Color TEXT_MAIN      = new Color(15, 23, 42);
    public static final Color TEXT_MUTED     = new Color(100, 116, 139);
    public static final Color GOLD           = new Color(245, 158, 11);

    private static final DateTimeFormatter DISPLAY_DATE = DateTimeFormatter.ofPattern("dd MMM yyyy");

    private final Database  database;
    private final QrService qrService;
    private final JPanel    pages = new JPanel(new CardLayout());
    private Database.User   session;

    public SmartBusApp(Database database, QrService qrService) {
        super("Smart Public Transport - Feedback, Route Issue & Pass System");
        this.database   = database;
        this.qrService  = qrService;
        setDefaultCloseOperation(JFrame.EXIT_ON_CLOSE);
        setMinimumSize(new Dimension(1080, 680));
        setSize(1240, 740);
        setLocationRelativeTo(null);
        pages.add(new LoginPanel(), "login");
        setContentPane(pages);
        showPage("login");
    }

    public static void main(String[] args) {
        try {
            System.setProperty("awt.useSystemAAFontSettings", "on");
            System.setProperty("swing.aatext", "true");

            Database  database  = new Database();
            QrService qrService = new QrService();
            database.initialize();
            if (args.length > 0 && "--check".equals(args[0])) {
                runCheck(database, qrService);
                return;
            }
            if (args.length > 0 && ("--gui".equals(args[0]) || "--swing".equals(args[0]))) {
                try {
                    UIManager.setLookAndFeel(UIManager.getSystemLookAndFeelClassName());
                } catch (Exception ignored) {}

                UIManager.put("Button.font", new Font("Segoe UI", Font.PLAIN, 13));
                UIManager.put("Label.font", new Font("Segoe UI", Font.PLAIN, 13));
                UIManager.put("TextField.font", new Font("Segoe UI", Font.PLAIN, 13));
                UIManager.put("ComboBox.font", new Font("Segoe UI", Font.PLAIN, 13));
                UIManager.put("Table.font", new Font("Segoe UI", Font.PLAIN, 13));
                UIManager.put("Table.gridColor", new Color(238, 242, 248));
                UIManager.put("TableHeader.font", new Font("Segoe UI", Font.BOLD, 12));
                SwingUtilities.invokeLater(() -> new SmartBusApp(database, qrService).setVisible(true));
                return;
            }

            // DEFAULT: Start Full-Stack Web Server (Port 3001)
            int port = 3001;
            for (int i = 0; i < args.length; i++) {
                if ("--server".equals(args[i]) || "-s".equals(args[i]) || "--port".equals(args[i])) {
                    if (i + 1 < args.length) {
                        try { port = Integer.parseInt(args[i + 1]); } catch (Exception ignored) {}
                    }
                }
            }
            new SmartBusServer(database, port).start();

            // Attempt to automatically open browser on local desktop
            try {
                if (java.awt.Desktop.isDesktopSupported() && java.awt.Desktop.getDesktop().isSupported(java.awt.Desktop.Action.BROWSE)) {
                    java.awt.Desktop.getDesktop().browse(new java.net.URI("http://localhost:" + port));
                }
            } catch (Throwable ignored) {}
        } catch (Exception exception) {
            exception.printStackTrace();
            System.err.println("Startup failure: " + exception.getMessage());
        }
    }

    private static void runCheck(Database database, QrService qrService) throws Exception {
        Database.User student   = database.authenticate("student@smartbus.com", "student123");
        Database.User conductor = database.authenticate("conductor@smartbus.com", "conductor123");
        Database.Pass pass      = database.activePass(student.id());
        if (pass == null || !pass.currentlyValid()) {
            pass = database.generatePass(student.id(), database.routes().get(0), "Monthly Pass", 30, "UPI");
        }
        Path qr = qrService.generate(pass);
        database.saveQrPath(pass.code(), qr.toString());
        String scannedPassCode = qrService.scan(qr.toFile());
        Database.Verification verification = database.verify(scannedPassCode, conductor.id());
        if (!"VALID".equals(verification.result())) {
            throw new IllegalStateException("Smoke check could not validate the generated pass.");
        }
        System.out.println("CHECK PASSED: " + pass.code() + " QR=" + qr.toAbsolutePath());
    }

    private void showPage(String name) { ((CardLayout) pages.getLayout()).show(pages, name); }

    private void login(Database.User user) {
        session = user;
        if (pages.getComponentCount() > 1) pages.remove(1);
        JPanel dashboard = switch (user.role()) {
            case "ADMIN"     -> new AdminPortal();
            case "CONDUCTOR" -> new ConductorPortal();
            default          -> new CommuterPortal();
        };
        pages.add(dashboard, "dashboard");
        showPage("dashboard");
    }

    private void logout() { session = null; showPage("login"); }

    // ── Vector Micro-Icons ───────────────────────────────────────────────────

    public static void drawAlertTriangle(Graphics2D g, int cx, int cy, int size, Color color) {
        g.setColor(color);
        int half = size / 2;
        int[] x = {cx, cx + half, cx - half};
        int[] y = {cy - half + 2, cy + half, cy + half};
        g.fillPolygon(x, y, 3);
        g.setColor(Color.WHITE);
        g.fillRect(cx - 1, cy - 2, 2, half - 3);
        g.fillOval(cx - 1, cy + half - 4, 2, 2);
    }

    public static void drawStar(Graphics2D g, double cx, double cy, double radius, Color fill, Color outline) {
        Path2D star = new Path2D.Double();
        for (int i = 0; i < 10; i++) {
            double angle = i * Math.PI / 5 - Math.PI / 2;
            double r = (i % 2 == 0) ? radius : radius * 0.45;
            double x = cx + r * Math.cos(angle);
            double y = cy + r * Math.sin(angle);
            if (i == 0) star.moveTo(x, y); else star.lineTo(x, y);
        }
        star.closePath();
        if (fill != null) { g.setColor(fill); g.fill(star); }
        if (outline != null) { g.setColor(outline); g.setStroke(new BasicStroke(1.2f)); g.draw(star); }
    }

    public static void drawBusIcon(Graphics2D g, int x, int y, int w, int h, Color bodyColor) {
        g.setColor(bodyColor);
        g.fillRoundRect(x, y, w, h - 4, 5, 5);
        g.setColor(new Color(230, 245, 255));
        int winW = (w - 10) / 3;
        for (int i = 0; i < 3; i++) {
            g.fillRoundRect(x + 3 + i * (winW + 2), y + 3, winW, h / 3, 2, 2);
        }
        g.setColor(new Color(30, 40, 50));
        int wheelR = h / 4;
        g.fillOval(x + 3, y + h - wheelR - 1, wheelR, wheelR);
        g.fillOval(x + w - wheelR - 3, y + h - wheelR - 1, wheelR, wheelR);
    }

    // ── Custom Modern Rounded Button ─────────────────────────────────────────

    public static class ModernButton extends JButton {
        public static final int PRIMARY   = 0;
        public static final int SECONDARY = 1;
        public static final int DANGER    = 2;
        public static final int ACCENT    = 3;
        public static final int SUCCESS   = 4;

        private final int style;
        private boolean isHovered = false;
        private boolean isPressed = false;
        private int iconCode = 0; // 1=alert, 2=star, 3=sos, 4=bus

        public ModernButton(String text, int style) {
            super(text);
            this.style = style;
            setOpaque(false);
            setContentAreaFilled(false);
            setBorderPainted(false);
            setFocusPainted(false);
            setCursor(new Cursor(Cursor.HAND_CURSOR));
            setFont(new Font("Segoe UI", Font.BOLD, 13));
            setBorder(new EmptyBorder(8, 16, 8, 16));

            addMouseListener(new MouseAdapter() {
                @Override public void mouseEntered(MouseEvent e) { isHovered = true; repaint(); }
                @Override public void mouseExited(MouseEvent e)  { isHovered = false; isPressed = false; repaint(); }
                @Override public void mousePressed(MouseEvent e) { isPressed = true; repaint(); }
                @Override public void mouseReleased(MouseEvent e){ isPressed = false; repaint(); }
            });
        }

        public ModernButton withIcon(int code) {
            this.iconCode = code;
            return this;
        }

        @Override protected void paintComponent(Graphics g) {
            Graphics2D g2 = (Graphics2D) g.create();
            g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
            int w = getWidth(), h = getHeight();

            Color baseColor, textColor, borderColor = null;
            switch (style) {
                case SECONDARY -> {
                    baseColor = isPressed ? new Color(228, 235, 243) : isHovered ? new Color(244, 248, 252) : Color.WHITE;
                    textColor = TEXT_MAIN;
                    borderColor = isHovered ? SmartBusApp.PRIMARY : BORDER_LIGHT;
                }
                case DANGER -> {
                    baseColor = isPressed ? new Color(175, 28, 28) : isHovered ? new Color(239, 68, 68) : DANGER_RED;
                    textColor = Color.WHITE;
                }
                case ACCENT -> {
                    baseColor = isPressed ? new Color(195, 115, 8) : isHovered ? new Color(255, 165, 30) : ACCENT_AMBER;
                    textColor = Color.WHITE;
                }
                case SUCCESS -> {
                    baseColor = isPressed ? new Color(10, 115, 70) : isHovered ? new Color(20, 170, 105) : SUCCESS_GREEN;
                    textColor = Color.WHITE;
                }
                default -> { // PRIMARY
                    baseColor = isPressed ? new Color(15, 80, 135) : isHovered ? PRIMARY_HOVER : SmartBusApp.PRIMARY;
                    textColor = Color.WHITE;
                }
            }

            g2.setColor(baseColor);
            g2.fillRoundRect(0, 0, w, h, 8, 8);

            if (borderColor != null) {
                g2.setColor(borderColor);
                g2.setStroke(new BasicStroke(1.2f));
                g2.drawRoundRect(0, 0, w - 1, h - 1, 8, 8);
            }

            g2.setFont(getFont());
            FontMetrics fm = g2.getFontMetrics();
            int stringWidth = fm.stringWidth(getText());
            int stringHeight = fm.getAscent();

            int iconW = (iconCode > 0) ? 18 : 0;
            int gap   = (iconCode > 0) ? 8 : 0;
            int totalContentW = iconW + gap + stringWidth;
            int startX = Math.max(8, (w - totalContentW) / 2);

            if (iconCode > 0) {
                int iconX = startX;
                int iconY = h / 2;
                if (iconCode == 1) drawAlertTriangle(g2, iconX + 8, iconY, 13, textColor);
                else if (iconCode == 2) drawStar(g2, iconX + 8, iconY, 7, GOLD, textColor);
                else if (iconCode == 3) {
                    drawAlertTriangle(g2, iconX + 8, iconY, 13, Color.WHITE);
                } else if (iconCode == 4) {
                    drawBusIcon(g2, iconX, iconY - 8, 18, 16, textColor);
                }
            }

            g2.setColor(textColor);
            int textX = startX + iconW + gap;
            int textY = (h + stringHeight) / 2 - 2;
            g2.drawString(getText(), textX, textY);
            g2.dispose();
        }
    }

    // ── Interactive Star Rating Component ────────────────────────────────────

    public static class StarRatingWidget extends JPanel {
        private int currentRating = 5;
        private int hoverRating = 0;
        private final JLabel ratingText = new JLabel("5 / 5 - Outstanding Commute!");

        public StarRatingWidget() {
            setOpaque(false);
            setLayout(new FlowLayout(FlowLayout.LEFT, 10, 4));

            JPanel starsCanvas = new JPanel() {
                {
                    setPreferredSize(new Dimension(160, 36));
                    setOpaque(false);
                    setCursor(new Cursor(Cursor.HAND_CURSOR));

                    addMouseMotionListener(new MouseMotionAdapter() {
                        @Override public void mouseMoved(MouseEvent e) {
                            int star = Math.min(5, Math.max(1, (e.getX() / 30) + 1));
                            if (star != hoverRating) {
                                hoverRating = star;
                                updateLabel(hoverRating);
                                repaint();
                            }
                        }
                    });

                    addMouseListener(new MouseAdapter() {
                        @Override public void mouseExited(MouseEvent e) {
                            hoverRating = 0;
                            updateLabel(currentRating);
                            repaint();
                        }
                        @Override public void mouseClicked(MouseEvent e) {
                            currentRating = Math.min(5, Math.max(1, (e.getX() / 30) + 1));
                            updateLabel(currentRating);
                            repaint();
                        }
                    });
                }

                @Override protected void paintComponent(Graphics g) {
                    super.paintComponent(g);
                    Graphics2D g2 = (Graphics2D) g.create();
                    g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);

                    int activeStars = (hoverRating > 0) ? hoverRating : currentRating;
                    for (int i = 1; i <= 5; i++) {
                        int cx = (i - 1) * 30 + 14;
                        int cy = 18;
                        if (i <= activeStars) {
                            drawStar(g2, cx, cy, 11, GOLD, new Color(200, 130, 10));
                        } else {
                            drawStar(g2, cx, cy, 11, new Color(235, 240, 245), new Color(180, 195, 210));
                        }
                    }
                    g2.dispose();
                }
            };

            ratingText.setFont(new Font("Segoe UI", Font.BOLD, 13));
            ratingText.setForeground(TEXT_MAIN);

            add(starsCanvas);
            add(ratingText);
        }

        private void updateLabel(int r) {
            String desc = switch (r) {
                case 1 -> "1 / 5 - Poor · Major Delays / Issues";
                case 2 -> "2 / 5 - Below Average · Needs Improvement";
                case 3 -> "3 / 5 - Acceptable · Average Commute";
                case 4 -> "4 / 5 - Good · Smooth & Punctual";
                default -> "5 / 5 - Outstanding Commute!";
            };
            ratingText.setText(desc);
        }

        public int getRating() { return currentRating; }
    }

    // ── Interactive Animated Transit Map ─────────────────────────────────────

    public static class InteractiveTransitMap extends JPanel {
        private final String[] stops = {
            "Yelahanka", "Hebbal", "Mekhri Circle", "Yeshwanthpur",
            "Majestic", "Shivajinagar", "KR Puram",
            "Whitefield", "Silk Board", "Electronic City",
            "Kengeri", "JP Nagar"
        };
        private final float[] sx = { .10f,.22f,.32f,.20f,.38f,.50f,.70f,.88f,.62f,.72f,.15f,.38f };
        private final float[] sy = { .08f,.20f,.32f,.42f,.50f,.38f,.35f,.38f,.62f,.82f,.62f,.78f };

        private final int[][] edges = {
            {0,1},{1,2},{2,3},{3,4},{4,5},{5,6},{6,7},
            {4,10},{4,8},{8,9},{5,8},{2,4},{6,8},{10,11},{11,8}
        };

        private static class SimBus {
            int edgeIdx;
            float progress;
            float speed;
            Color color;
            String busNo;
            SimBus(int edgeIdx, float progress, float speed, Color color, String busNo) {
                this.edgeIdx = edgeIdx; this.progress = progress; this.speed = speed; this.color = color; this.busNo = busNo;
            }
        }

        private final List<SimBus> buses = new ArrayList<>();
        private int hoveredStop = -1;
        private Point mousePoint = new Point(0, 0);
        private float pulsePhase = 0f;
        private final Timer animTimer;

        public InteractiveTransitMap() {
            setOpaque(false);
            setPreferredSize(new Dimension(340, 240));

            buses.add(new SimBus(7, 0.2f, 0.007f, PRIMARY, "500D"));
            buses.add(new SimBus(9, 0.6f, 0.006f, SUCCESS_GREEN, "365J"));
            buses.add(new SimBus(4, 0.4f, 0.008f, ACCENT_AMBER, "G-4"));
            buses.add(new SimBus(6, 0.7f, 0.005f, new Color(140, 60, 180), "V-335E"));

            animTimer = new Timer(33, e -> {
                pulsePhase += 0.08f;
                if (pulsePhase > Math.PI * 2) pulsePhase = 0f;
                for (SimBus b : buses) {
                    b.progress += b.speed;
                    if (b.progress > 1.0f) b.progress = 0f;
                }
                repaint();
            });
            animTimer.start();

            addMouseMotionListener(new MouseMotionAdapter() {
                @Override public void mouseMoved(MouseEvent e) {
                    mousePoint = e.getPoint();
                    int w = getWidth(), h = getHeight();
                    int found = -1;
                    for (int i = 0; i < stops.length; i++) {
                        int px = (int)(sx[i] * w), py = (int)(sy[i] * h);
                        if (Math.hypot(e.getX() - px, e.getY() - py) <= 16) {
                            found = i; break;
                        }
                    }
                    if (found != hoveredStop) {
                        hoveredStop = found;
                        setCursor(hoveredStop >= 0 ? new Cursor(Cursor.HAND_CURSOR) : new Cursor(Cursor.DEFAULT_CURSOR));
                        repaint();
                    }
                }
            });
        }

        @Override protected void paintComponent(Graphics graphics) {
            super.paintComponent(graphics);
            Graphics2D g = (Graphics2D) graphics.create();
            g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
            int w = getWidth(), h = getHeight();

            g.setColor(new Color(241, 245, 249));
            g.fillRoundRect(0, 0, w, h, 12, 12);

            Color[] lineColors = { PRIMARY, SUCCESS_GREEN, new Color(140, 60, 180) };
            g.setStroke(new BasicStroke(3.2f, BasicStroke.CAP_ROUND, BasicStroke.JOIN_ROUND));
            for (int i = 0; i < edges.length; i++) {
                int a = edges[i][0], b = edges[i][1];
                g.setColor(lineColors[i % lineColors.length]);
                g.drawLine((int)(sx[a]*w), (int)(sy[a]*h), (int)(sx[b]*w), (int)(sy[b]*h));
            }

            for (SimBus bus : buses) {
                int u = edges[bus.edgeIdx][0], v = edges[bus.edgeIdx][1];
                float bx = (sx[u] + (sx[v] - sx[u]) * bus.progress) * w;
                float by = (sy[u] + (sy[v] - sy[u]) * bus.progress) * h;

                g.setColor(new Color(bus.color.getRed(), bus.color.getGreen(), bus.color.getBlue(), 60));
                g.fillOval((int)bx - 8, (int)by - 8, 16, 16);
                g.setColor(bus.color);
                g.fillOval((int)bx - 5, (int)by - 5, 10, 10);
                g.setColor(Color.WHITE);
                g.fillOval((int)bx - 2, (int)by - 2, 4, 4);
            }

            int[] hotspotStops = {8, 7}; // Silk Board, Whitefield
            for (int hi : hotspotStops) {
                int hx = (int)(sx[hi]*w), hy = (int)(sy[hi]*h);
                float radius = 10f + (float)Math.sin(pulsePhase) * 6f;
                int alpha = (int)(160 - (radius - 10f) * 15);
                g.setColor(new Color(DANGER_RED.getRed(), DANGER_RED.getGreen(), DANGER_RED.getBlue(), Math.max(20, Math.min(180, alpha))));
                g.setStroke(new BasicStroke(2f));
                g.drawOval((int)(hx - radius), (int)(hy - radius), (int)(radius * 2), (int)(radius * 2));
            }

            for (int i = 0; i < stops.length; i++) {
                int px = (int)(sx[i]*w), py = (int)(sy[i]*h);
                boolean isHotspot = (i == 8 || i == 7);
                boolean isHov = (i == hoveredStop);

                int rad = isHov ? 10 : 7;
                g.setColor(Color.WHITE);
                g.fillOval(px - rad, py - rad, rad * 2, rad * 2);
                g.setColor(isHotspot ? DANGER_RED : HEADER_BG);
                g.setStroke(new BasicStroke(isHov ? 3f : 2.2f));
                g.drawOval(px - rad, py - rad, rad * 2, rad * 2);

                g.setFont(new Font("Segoe UI", Font.BOLD, isHov ? 10 : 9));
                g.setColor(isHov ? PRIMARY : TEXT_MAIN);
                g.drawString(stops[i], px + 10, py + 4);
            }

            if (hoveredStop >= 0) {
                String stopName = stops[hoveredStop];
                boolean isHotspot = (hoveredStop == 8 || hoveredStop == 7);
                String status = isHotspot ? "Active Incident Hotspot" : "Normal Transit Schedule";

                int cardW = 190, cardH = 48;
                int cardX = Math.min(mousePoint.x + 12, w - cardW - 10);
                int cardY = Math.max(mousePoint.y - cardH - 10, 10);

                g.setColor(new Color(11, 25, 44, 235));
                g.fillRoundRect(cardX, cardY, cardW, cardH, 8, 8);
                g.setColor(Color.WHITE);
                g.setFont(new Font("Segoe UI", Font.BOLD, 11));
                g.drawString(stopName, cardX + 10, cardY + 18);
                g.setFont(new Font("Segoe UI", Font.PLAIN, 10));
                g.setColor(isHotspot ? new Color(255, 120, 120) : new Color(130, 230, 180));
                g.drawString(status, cardX + 10, cardY + 34);
            }

            g.setFont(new Font("Segoe UI", Font.BOLD, 10));
            g.setColor(new Color(11, 25, 44, 190));
            g.fillRoundRect(8, h - 28, 270, 22, 6, 6);
            g.setColor(Color.WHITE);
            g.drawString("● Stop    - Corridor    ● Live Bus    ! Hotspot", 14, h - 14);
            g.dispose();
        }
    }

    // ── Pulsing Route Advisory Banner ────────────────────────────────────────

    public static class PulsingAlertBanner extends JPanel {
        private final JLabel alertText = new JLabel();
        private boolean isDisrupted = false;
        private float pulseVal = 0f;
        private final Timer pulseTimer;

        public PulsingAlertBanner() {
            setLayout(new BorderLayout(12, 0));
            setBorder(BorderFactory.createCompoundBorder(
                    BorderFactory.createLineBorder(BORDER_LIGHT, 1),
                    new EmptyBorder(8, 14, 8, 14)));
            setOpaque(false);

            alertText.setFont(new Font("Segoe UI", Font.BOLD, 12));
            add(alertText, BorderLayout.CENTER);

            pulseTimer = new Timer(40, e -> {
                pulseVal += 0.1f;
                if (pulseVal > Math.PI * 2) pulseVal = 0f;
                repaint();
            });
            pulseTimer.start();
        }

        public void setAlert(String title, String desc, String status, String severity) {
            isDisrupted = (title != null && !title.isBlank());
            if (isDisrupted) {
                alertText.setForeground(TEXT_MAIN);
                alertText.setText("<html><b>LIVE TRANSIT ADVISORY:</b> " + title + " — " + desc
                        + " [Status: <b>" + status + "</b>]</html>");
            } else {
                alertText.setForeground(SUCCESS_GREEN);
                alertText.setText("All transit routes operating normally. No active disruptions reported.");
            }
            repaint();
        }

        @Override protected void paintComponent(Graphics g) {
            Graphics2D g2 = (Graphics2D) g.create();
            g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
            int w = getWidth(), h = getHeight();

            if (isDisrupted) {
                g2.setColor(new Color(254, 243, 199));
                g2.fillRoundRect(0, 0, w, h, 8, 8);
                g2.setColor(ACCENT_AMBER);
                g2.setStroke(new BasicStroke(1.2f));
                g2.drawRoundRect(0, 0, w - 1, h - 1, 8, 8);

                int cx = 10, cy = h / 2;
                float r = 5f + (float)Math.sin(pulseVal) * 2f;
                g2.setColor(new Color(ACCENT_AMBER.getRed(), ACCENT_AMBER.getGreen(), ACCENT_AMBER.getBlue(), 120));
                g2.fillOval((int)(cx - r), (int)(cy - r), (int)(r * 2), (int)(r * 2));
                drawAlertTriangle(g2, cx, cy, 14, ACCENT_AMBER);
            } else {
                g2.setColor(new Color(228, 248, 238));
                g2.fillRoundRect(0, 0, w, h, 8, 8);
                g2.setColor(SUCCESS_GREEN);
                g2.setStroke(new BasicStroke(1.2f));
                g2.drawRoundRect(0, 0, w - 1, h - 1, 8, 8);
            }
            g2.dispose();
            super.paintComponent(g);
        }
    }

    // ── Reusable Modal Dialog ────────────────────────────────────────────────

    public static class ModernModalDialog extends JDialog {
        protected final JPanel contentPanel = new JPanel();

        public ModernModalDialog(JFrame parent, String titleText, String subtitleText) {
            super(parent, true);
            setLayout(new BorderLayout());
            setBackground(Color.WHITE);

            JPanel header = new JPanel(new BorderLayout());
            header.setBackground(HEADER_BG);
            header.setBorder(new EmptyBorder(14, 20, 14, 20));

            JPanel titleArea = new JPanel();
            titleArea.setOpaque(false);
            titleArea.setLayout(new BoxLayout(titleArea, BoxLayout.Y_AXIS));

            JLabel titleLbl = new JLabel(titleText);
            titleLbl.setFont(new Font("Segoe UI", Font.BOLD, 16));
            titleLbl.setForeground(Color.WHITE);
            titleArea.add(titleLbl);

            if (subtitleText != null && !subtitleText.isBlank()) {
                titleArea.add(Box.createVerticalStrut(3));
                JLabel subLbl = new JLabel(subtitleText);
                subLbl.setFont(new Font("Segoe UI", Font.PLAIN, 12));
                subLbl.setForeground(new Color(180, 210, 240));
                titleArea.add(subLbl);
            }
            header.add(titleArea, BorderLayout.WEST);
            add(header, BorderLayout.NORTH);

            contentPanel.setBackground(Color.WHITE);
            contentPanel.setBorder(new EmptyBorder(18, 22, 18, 22));
            add(contentPanel, BorderLayout.CENTER);
        }

        public static JLabel formLabel(String text) {
            JLabel l = new JLabel(text);
            l.setFont(new Font("Segoe UI", Font.BOLD, 13));
            l.setForeground(TEXT_MAIN);
            return l;
        }

        public static void styleInput(JComponent comp) {
            comp.setFont(new Font("Segoe UI", Font.PLAIN, 14));
            comp.setBorder(BorderFactory.createCompoundBorder(
                    BorderFactory.createLineBorder(BORDER_LIGHT, 1),
                    new EmptyBorder(8, 10, 8, 10)));
        }
    }

    // ── Modern Floating Toast / Alert Notification (No raw JOptionPane) ─────

    public static class ModernNoticeDialog extends JDialog {
        public static final int SUCCESS = 0;
        public static final int ERROR   = 1;
        public static final int INFO    = 2;

        public ModernNoticeDialog(JFrame parent, String title, String message, int type) {
            super(parent, true);
            setLayout(new BorderLayout());
            setBackground(Color.WHITE);

            JPanel mainCard = new JPanel(new BorderLayout(14, 14));
            mainCard.setBackground(Color.WHITE);
            mainCard.setBorder(new EmptyBorder(22, 26, 18, 26));

            JPanel top = new JPanel(new FlowLayout(FlowLayout.LEFT, 12, 0));
            top.setOpaque(false);

            JLabel icon = new JLabel() {
                @Override protected void paintComponent(Graphics g) {
                    super.paintComponent(g);
                    Graphics2D g2 = (Graphics2D) g.create();
                    g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
                    if (type == SUCCESS) {
                        g2.setColor(new Color(220, 252, 231));
                        g2.fillOval(0, 0, 36, 36);
                        g2.setColor(SUCCESS_GREEN);
                        g2.setStroke(new BasicStroke(2.6f));
                        g2.drawLine(10, 18, 16, 25);
                        g2.drawLine(16, 25, 26, 12);
                    } else if (type == ERROR) {
                        g2.setColor(new Color(254, 226, 226));
                        g2.fillOval(0, 0, 36, 36);
                        drawAlertTriangle(g2, 18, 18, 20, DANGER_RED);
                    } else {
                        g2.setColor(new Color(224, 242, 254));
                        g2.fillOval(0, 0, 36, 36);
                        g2.setColor(PRIMARY);
                        g2.setFont(new Font("Segoe UI", Font.BOLD, 20));
                        g2.drawString("i", 15, 25);
                    }
                    g2.dispose();
                }
            };
            icon.setPreferredSize(new Dimension(36, 36));
            top.add(icon);

            JLabel titleLbl = new JLabel(title);
            titleLbl.setFont(new Font("Segoe UI", Font.BOLD, 16));
            titleLbl.setForeground(TEXT_MAIN);
            top.add(titleLbl);

            mainCard.add(top, BorderLayout.NORTH);

            JLabel msgLbl = new JLabel("<html><body style='width: 320px; font-family: Segoe UI; font-size: 13px; color: #334155;'>"
                    + message.replace("\n", "<br>") + "</body></html>");
            msgLbl.setBorder(new EmptyBorder(8, 48, 12, 8));
            mainCard.add(msgLbl, BorderLayout.CENTER);

            JPanel btnRow = new JPanel(new FlowLayout(FlowLayout.RIGHT, 0, 0));
            btnRow.setOpaque(false);
            ModernButton okBtn = new ModernButton("Acknowledge", type == ERROR ? ModernButton.DANGER : ModernButton.PRIMARY);
            okBtn.setPreferredSize(new Dimension(130, 36));
            okBtn.addActionListener(e -> dispose());
            btnRow.add(okBtn);
            mainCard.add(btnRow, BorderLayout.SOUTH);

            setContentPane(mainCard);
            pack();
            setLocationRelativeTo(parent);
        }
    }

    public void showNotice(String title, String message, int type) {
        new ModernNoticeDialog(this, title, message, type).setVisible(true);
    }
    public void showNotice(String title, String message) {
        showNotice(title, message, ModernNoticeDialog.SUCCESS);
    }
    public void showError(Exception ex) {
        showNotice("Action Notification", ex.getMessage() != null ? ex.getMessage() : ex.toString(), ModernNoticeDialog.ERROR);
    }

    // ── Modern Surface Card ──────────────────────────────────────────────────

    private JPanel modernCard() {
        JPanel panel = new JPanel() {
            @Override protected void paintComponent(Graphics g) {
                Graphics2D g2 = (Graphics2D) g.create();
                g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
                g2.setColor(Color.WHITE);
                g2.fillRoundRect(0, 0, getWidth(), getHeight(), 10, 10);
                g2.setColor(BORDER_LIGHT);
                g2.setStroke(new BasicStroke(1.2f));
                g2.drawRoundRect(0, 0, getWidth() - 1, getHeight() - 1, 10, 10);
                g2.dispose();
                super.paintComponent(g);
            }
        };
        panel.setOpaque(false);
        panel.setBorder(new EmptyBorder(14, 16, 14, 16));
        return panel;
    }

    private JLabel heading(String text, int size) {
        JLabel l = new JLabel(text);
        l.setFont(new Font("Segoe UI", Font.BOLD, size));
        l.setForeground(TEXT_MAIN);
        return l;
    }

    // ── Table Styling Helper ─────────────────────────────────────────────────

    private void styleTable(JTable table) {
        table.setRowHeight(32);
        table.setShowVerticalLines(false);
        table.setGridColor(new Color(238, 242, 248));
        table.getTableHeader().setFont(new Font("Segoe UI", Font.BOLD, 12));
        table.getTableHeader().setBackground(new Color(245, 248, 252));
        table.getTableHeader().setForeground(TEXT_MAIN);
        table.getTableHeader().setPreferredSize(new Dimension(0, 34));
        table.setFillsViewportHeight(true);
        table.setBackground(Color.WHITE);

        table.setDefaultRenderer(Object.class, new DefaultTableCellRenderer() {
            @Override public Component getTableCellRendererComponent(JTable t, Object value, boolean isSelected, boolean hasFocus, int row, int col) {
                JLabel l = (JLabel) super.getTableCellRendererComponent(t, value, isSelected, hasFocus, row, col);
                l.setFont(new Font("Segoe UI", Font.PLAIN, 12));
                l.setBorder(new EmptyBorder(0, 10, 0, 10));

                if (!isSelected) {
                    l.setBackground(row % 2 == 0 ? Color.WHITE : new Color(249, 251, 254));
                    l.setForeground(TEXT_MAIN);
                }

                if (value != null) {
                    String val = value.toString();
                    if ("ACTIVE".equals(val) || "VALID".equals(val) || "RESOLVED".equals(val) || "CLAIMED".equals(val)) {
                        l.setForeground(SUCCESS_GREEN);
                        l.setFont(new Font("Segoe UI", Font.BOLD, 12));
                    } else if ("REPORTED".equals(val) || "CRITICAL".equals(val) || "INVALID".equals(val)) {
                        l.setForeground(DANGER_RED);
                        l.setFont(new Font("Segoe UI", Font.BOLD, 12));
                    } else if ("INVESTIGATING".equals(val) || "HIGH".equals(val) || "EXPIRED".equals(val)) {
                        l.setForeground(ACCENT_AMBER);
                        l.setFont(new Font("Segoe UI", Font.BOLD, 12));
                    }
                }
                return l;
            }
        });
    }

    private JScrollPane modernScrollPane(JTable table) {
        styleTable(table);
        JScrollPane sp = new JScrollPane(table);
        sp.getViewport().setBackground(Color.WHITE);
        sp.setBackground(Color.WHITE);
        sp.setBorder(BorderFactory.createLineBorder(BORDER_LIGHT, 1));
        return sp;
    }

    // ════════════════════════════════════════════════════════════════════════
    // LOGIN SCREEN
    // ════════════════════════════════════════════════════════════════════════

    private final class LoginPanel extends JPanel {
        private final JTextField     email    = new JTextField("student@smartbus.com");
        private final JPasswordField password = new JPasswordField("student123");

        LoginPanel() {
            setLayout(new GridLayout(1, 2));
            add(new HeroPanel());
            add(buildForm());
        }

        private JPanel buildForm() {
            JPanel outer = new JPanel(new GridBagLayout());
            outer.setBackground(Color.WHITE);
            JPanel form = new JPanel();
            form.setBackground(Color.WHITE);
            form.setPreferredSize(new Dimension(420, 580));
            form.setLayout(new BoxLayout(form, BoxLayout.Y_AXIS));

            JLabel heading  = heading("SMART PUBLIC TRANSPORT", 23);
            JLabel heading2 = heading("TRANSIT INCIDENT & PASS NETWORK", 15);
            JLabel sub      = new JLabel("Real-time corridor reporting, digital passes & commuter ratings");
            sub.setFont(new Font("Segoe UI", Font.PLAIN, 12));
            sub.setForeground(TEXT_MUTED);

            form.add(heading);
            form.add(Box.createVerticalStrut(2));
            form.add(heading2);
            form.add(Box.createVerticalStrut(8));
            form.add(sub);
            form.add(Box.createVerticalStrut(22));

            form.add(fieldLabel("Email Address"));
            setupInput(email); form.add(email);
            form.add(Box.createVerticalStrut(12));
            form.add(fieldLabel("Password"));
            setupInput(password); form.add(password);
            form.add(Box.createVerticalStrut(18));

            ModernButton submit = new ModernButton("LOGIN TO TRANSIT PORTAL", ModernButton.PRIMARY);
            submit.setMaximumSize(new Dimension(Integer.MAX_VALUE, 44));
            submit.addActionListener(e -> authenticate());
            form.add(submit);
            form.add(Box.createVerticalStrut(8));

            ModernButton register = new ModernButton("Register Commuter Account", ModernButton.SECONDARY);
            register.setMaximumSize(new Dimension(Integer.MAX_VALUE, 40));
            register.addActionListener(e -> registerDialog());
            form.add(register);
            form.add(Box.createVerticalStrut(18));

            // Quick 1-Click Login Row
            JLabel qk = new JLabel("QUICK DEMO ACCESS (1-CLICK):");
            qk.setFont(new Font("Segoe UI", Font.BOLD, 10));
            qk.setForeground(TEXT_MUTED);
            form.add(qk);
            form.add(Box.createVerticalStrut(6));

            JPanel qkRow = new JPanel(new GridLayout(1, 3, 8, 0));
            qkRow.setOpaque(false);
            qkRow.setMaximumSize(new Dimension(Integer.MAX_VALUE, 34));

            ModernButton btnStu = new ModernButton("Commuter", ModernButton.SECONDARY);
            btnStu.addActionListener(e -> { email.setText("student@smartbus.com"); password.setText("student123"); authenticate(); });
            ModernButton btnCon = new ModernButton("Conductor", ModernButton.SECONDARY);
            btnCon.addActionListener(e -> { email.setText("conductor@smartbus.com"); password.setText("conductor123"); authenticate(); });
            ModernButton btnAdm = new ModernButton("Admin", ModernButton.SECONDARY);
            btnAdm.addActionListener(e -> { email.setText("admin@smartbus.com"); password.setText("admin123"); authenticate(); });

            qkRow.add(btnStu); qkRow.add(btnCon); qkRow.add(btnAdm);
            form.add(qkRow);

            outer.add(form);
            return outer;
        }

        private void authenticate() {
            try {
                Database.User user = database.authenticate(email.getText(), new String(password.getPassword()));
                if (user == null) throw new IllegalArgumentException("Incorrect login details or account is deactivated.");
                login(user);
            } catch (Exception ex) { showError(ex); }
        }

        private void registerDialog() {
            ModernModalDialog dialog = new ModernModalDialog(SmartBusApp.this,
                    "Register Commuter Account", "Create your digital transit identity for bus passes & incident alerts");
            dialog.setSize(440, 390);
            dialog.setLocationRelativeTo(SmartBusApp.this);

            JPanel body = dialog.contentPanel;
            body.setLayout(new GridLayout(0, 1, 6, 6));

            JTextField name      = new JTextField();
            JTextField newEmail  = new JTextField();
            JPasswordField newPw = new JPasswordField();

            ModernModalDialog.styleInput(name);
            ModernModalDialog.styleInput(newEmail);
            ModernModalDialog.styleInput(newPw);

            body.add(ModernModalDialog.formLabel("Full Passenger Name:")); body.add(name);
            body.add(ModernModalDialog.formLabel("Email Address:"));        body.add(newEmail);
            body.add(ModernModalDialog.formLabel("Account Password:"));    body.add(newPw);

            JPanel btnRow = new JPanel(new FlowLayout(FlowLayout.RIGHT, 10, 10));
            btnRow.setBackground(Color.WHITE);

            ModernButton cancelBtn = new ModernButton("Cancel", ModernButton.SECONDARY);
            cancelBtn.addActionListener(e -> dialog.dispose());

            ModernButton createBtn = new ModernButton("Create Account", ModernButton.PRIMARY);
            createBtn.addActionListener(e -> {
                try {
                    if (name.getText().isBlank() || newEmail.getText().isBlank() || newPw.getPassword().length < 4)
                        throw new IllegalArgumentException("Enter full name, email and password (min 4 characters).");
                    Database.User u = database.registerStudent(name.getText(), newEmail.getText(), new String(newPw.getPassword()));
                    dialog.dispose();
                    login(u);
                } catch (Exception ex) { showError(ex); }
            });

            btnRow.add(cancelBtn); btnRow.add(createBtn);
            dialog.add(btnRow, BorderLayout.SOUTH);
            dialog.setVisible(true);
        }

        private JLabel fieldLabel(String text) {
            JLabel l = new JLabel(text);
            l.setFont(new Font("Segoe UI", Font.BOLD, 12));
            l.setForeground(TEXT_MAIN);
            l.setAlignmentX(Component.LEFT_ALIGNMENT);
            return l;
        }

        private void setupInput(JTextField field) {
            field.setMaximumSize(new Dimension(Integer.MAX_VALUE, 40));
            field.setPreferredSize(new Dimension(380, 40));
            field.setFont(new Font("Segoe UI", Font.PLAIN, 13));
            field.setBorder(BorderFactory.createCompoundBorder(
                    BorderFactory.createLineBorder(BORDER_LIGHT, 1), new EmptyBorder(6, 10, 6, 10)));
            field.setAlignmentX(Component.LEFT_ALIGNMENT);
        }
    }

    // ── Hero Panel ───────────────────────────────────────────────────────────

    private final class HeroPanel extends JPanel {
        private float busX = -120;
        private final Timer anim;

        HeroPanel() {
            setBackground(HEADER_BG);
            anim = new Timer(16, e -> {
                busX += 1.8f;
                if (busX > getWidth() + 20) busX = -120;
                repaint();
            });
            anim.start();
        }

        @Override protected void paintComponent(Graphics graphics) {
            super.paintComponent(graphics);
            Graphics2D g = (Graphics2D) graphics.create();
            g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
            int w = getWidth(), h = getHeight();

            GradientPaint gp = new GradientPaint(0, 0, HEADER_BG, 0, h, new Color(24, 52, 84));
            g.setPaint(gp);
            g.fillRect(0, 0, w, h);

            g.setColor(new Color(255,255,255,16));
            g.fillOval(-80, -80, 320, 320);
            g.fillOval(w - 150, h - 180, 280, 280);

            int roadY = h - 110;
            g.setColor(new Color(36, 48, 64));
            g.fillRect(0, roadY, w, 70);
            g.setColor(new Color(255, 220, 80, 180));
            g.setStroke(new BasicStroke(3, BasicStroke.CAP_BUTT, BasicStroke.JOIN_BEVEL, 0, new float[]{26, 16}, 0));
            g.drawLine(0, roadY + 35, w, roadY + 35);
            g.setStroke(new BasicStroke(1));
            g.setColor(new Color(198, 210, 224));
            g.fillRect(0, roadY - 5, w, 5);

            int bx = (int) busX, by = roadY - 56;
            g.setColor(new Color(0,0,0,60));
            g.fillOval(bx + 10, roadY - 4, 96, 16);
            g.setColor(PRIMARY);
            g.fillRoundRect(bx, by, 114, 54, 12, 12);
            g.setColor(ACCENT_AMBER);
            g.fillRoundRect(bx + 4, by, 106, 9, 7, 7);
            g.setColor(new Color(200, 230, 250));
            for (int wx = bx + 10; wx < bx + 95; wx += 24) {
                g.fillRoundRect(wx, by + 13, 19, 15, 4, 4);
            }
            g.setColor(new Color(20, 80, 130));
            g.fillRoundRect(bx + 86, by + 22, 18, 28, 4, 4);
            g.setColor(new Color(30, 30, 30));
            g.fillOval(bx + 14, roadY - 10, 24, 24);
            g.fillOval(bx + 76, roadY - 10, 24, 24);
            g.setColor(new Color(180,180,180));
            g.fillOval(bx + 20, roadY - 5, 12, 12);
            g.fillOval(bx + 82, roadY - 5, 12, 12);
            g.setColor(new Color(255, 250, 180));
            g.fillOval(bx + 106, by + 28, 9, 9);

            g.setColor(Color.WHITE);
            g.setFont(new Font("Segoe UI", Font.BOLD, 28));
            g.drawString("Smart Public Transit", 42, 80);
            g.setFont(new Font("Segoe UI", Font.PLAIN, 14));
            g.setColor(new Color(180, 210, 240));
            g.drawString("Route Issue Reporting, Commuter Feedback & Pass Network", 42, 108);

            String[] badges = {"QR Passes", "Route Issues", "Live Feedback", "Lost & Found"};
            Color[]  bclrs  = {PRIMARY, DANGER_RED, SUCCESS_GREEN, new Color(140,60,180)};
            for (int i = 0; i < badges.length; i++) {
                int bxb = 42 + i * 136, byb = 142;
                g.setColor(bclrs[i]);
                g.fillRoundRect(bxb, byb, 126, 30, 12, 12);
                g.setColor(Color.WHITE);
                g.setFont(new Font("Segoe UI", Font.BOLD, 11));
                g.drawString(badges[i], bxb + 16, byb + 19);
            }
            g.dispose();
        }
    }

    // ════════════════════════════════════════════════════════════════════════
    // MODERN COMMUTER PORTAL (SaaS Top Header + Tabs Architecture)
    // ════════════════════════════════════════════════════════════════════════

    private final class CommuterPortal extends JPanel {
        private final JPanel contentCards = new JPanel(new CardLayout());
        private final PulsingAlertBanner alertBanner = new PulsingAlertBanner();
        private final JPanel metricsRow = new JPanel(new GridLayout(1, 4, 12, 0));

        private final DefaultTableModel historyModel  = tableModel("Pass ID", "Route Corridor", "Type", "Valid Until", "Amount", "Status");
        private final DefaultTableModel issuesModel   = tableModel("ID", "Route", "Issue Type", "Severity", "Stop/Location", "Status", "Resolution Notes", "Reported At");
        private final DefaultTableModel feedbackModel = tableModel("Corridor", "Category", "Rating", "Comments", "Date");
        private final DefaultTableModel lostModel     = tableModel("Item Name", "Category", "Route", "Date Lost", "Status", "Contact Info", "Description");

        private final JTable historyTable  = new JTable(historyModel);
        private final JTable issuesTable   = new JTable(issuesModel);
        private final JTable feedbackTable = new JTable(feedbackModel);
        private final JTable lostTable     = new JTable(lostModel);

        private Database.Pass activePass;
        private String currentTab = "passes";
        private final List<JButton> tabButtons = new ArrayList<>();

        CommuterPortal() {
            setLayout(new BorderLayout());
            setBackground(CANVAS_BG);

            // Persistent Top SaaS Header Bar
            add(buildHeader(), BorderLayout.NORTH);

            // Center Content
            JPanel center = new JPanel(new BorderLayout(12, 12));
            center.setBackground(CANVAS_BG);
            center.setBorder(new EmptyBorder(12, 16, 14, 16));

            // Sub-header (Advisory + Metrics)
            JPanel topStack = new JPanel();
            topStack.setLayout(new BoxLayout(topStack, BoxLayout.Y_AXIS));
            topStack.setOpaque(false);
            topStack.add(alertBanner);
            topStack.add(Box.createVerticalStrut(10));
            metricsRow.setOpaque(false);
            topStack.add(metricsRow);
            center.add(topStack, BorderLayout.NORTH);

            // Card views
            contentCards.setOpaque(false);
            contentCards.add(buildPassesView(), "passes");
            contentCards.add(buildIssuesView(), "issues");
            contentCards.add(buildFeedbackView(), "feedback");
            contentCards.add(buildLostView(), "lost");
            contentCards.add(buildSosView(), "sos");
            center.add(contentCards, BorderLayout.CENTER);

            add(center, BorderLayout.CENTER);

            styleTable(historyTable);
            styleTable(issuesTable);
            styleTable(feedbackTable);
            styleTable(lostTable);

            refresh();
        }

        private JPanel buildHeader() {
            JPanel header = new JPanel(new BorderLayout());
            header.setBackground(HEADER_BG);
            header.setBorder(new EmptyBorder(10, 16, 8, 16));

            // Left Brand
            JPanel brand = new JPanel(new FlowLayout(FlowLayout.LEFT, 10, 0));
            brand.setOpaque(false);
            JLabel busLogo = new JLabel() {
                @Override protected void paintComponent(Graphics g) {
                    super.paintComponent(g);
                    Graphics2D g2 = (Graphics2D) g.create();
                    g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
                    drawBusIcon(g2, 0, 4, 32, 26, new Color(245, 147, 10));
                    g2.dispose();
                }
            };
            busLogo.setPreferredSize(new Dimension(34, 32));
            brand.add(busLogo);

            JPanel textGroup = new JPanel();
            textGroup.setLayout(new BoxLayout(textGroup, BoxLayout.Y_AXIS));
            textGroup.setOpaque(false);
            JLabel title = new JLabel("SMART PUBLIC TRANSPORT");
            title.setFont(new Font("Segoe UI", Font.BOLD, 17));
            title.setForeground(Color.WHITE);
            JLabel sub = new JLabel("Route Issues, Commuter Feedback & Pass Network");
            sub.setFont(new Font("Segoe UI", Font.PLAIN, 11));
            sub.setForeground(new Color(180, 210, 240));
            textGroup.add(title);
            textGroup.add(sub);
            brand.add(textGroup);
            header.add(brand, BorderLayout.WEST);

            // Right User Profile & Quick Actions
            JPanel right = new JPanel(new FlowLayout(FlowLayout.RIGHT, 10, 2));
            right.setOpaque(false);

            ModernButton issueBtn = new ModernButton("+ Report Issue", ModernButton.PRIMARY).withIcon(1);
            issueBtn.addActionListener(e -> reportIssueDialog());
            right.add(issueBtn);

            ModernButton feedBtn = new ModernButton("+ Rate Ride", ModernButton.SECONDARY).withIcon(2);
            feedBtn.addActionListener(e -> submitFeedbackDialog());
            right.add(feedBtn);

            JLabel userLbl = new JLabel("<html><b>" + session.name() + "</b> (COMMUTER / STUDENT)</html>");
            userLbl.setFont(new Font("Segoe UI", Font.PLAIN, 12));
            userLbl.setForeground(Color.WHITE);
            right.add(userLbl);

            ModernButton logoutBtn = new ModernButton("Logout", ModernButton.SECONDARY);
            logoutBtn.setPreferredSize(new Dimension(70, 32));
            logoutBtn.addActionListener(e -> logout());
            right.add(logoutBtn);

            header.add(right, BorderLayout.EAST);

            // Top Navigation Tab Bar
            JPanel navBar = new JPanel(new FlowLayout(FlowLayout.LEFT, 6, 6));
            navBar.setOpaque(false);

            addTabButton(navBar, "My Passes & Route Map", "passes");
            addTabButton(navBar, "Reported Route Issues & Alerts", "issues");
            addTabButton(navBar, "Commuter Reviews & Ratings", "feedback");
            addTabButton(navBar, "Lost & Found Board", "lost");
            addTabButton(navBar, "EMERGENCY SOS SAFETY", "sos");

            JPanel wrapper = new JPanel(new BorderLayout());
            wrapper.setBackground(HEADER_BG);
            wrapper.add(header, BorderLayout.NORTH);
            wrapper.add(navBar, BorderLayout.SOUTH);
            return wrapper;
        }

        private void addTabButton(JPanel nav, String text, String cardKey) {
            JButton btn = new JButton(text) {
                @Override protected void paintComponent(Graphics g) {
                    Graphics2D g2 = (Graphics2D) g.create();
                    g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
                    boolean isSelected = cardKey.equals(currentTab);
                    if (isSelected) {
                        g2.setColor(cardKey.equals("sos") ? DANGER_RED : PRIMARY);
                        g2.fillRoundRect(0, 0, getWidth(), getHeight(), 6, 6);
                    } else if (getModel().isRollover()) {
                        g2.setColor(new Color(255, 255, 255, 25));
                        g2.fillRoundRect(0, 0, getWidth(), getHeight(), 6, 6);
                    }
                    g2.dispose();
                    super.paintComponent(g);
                }
            };
            btn.setFont(new Font("Segoe UI", Font.BOLD, 12));
            btn.setForeground(Color.WHITE);
            btn.setBorder(new EmptyBorder(6, 12, 6, 12));
            btn.setOpaque(false);
            btn.setContentAreaFilled(false);
            btn.setFocusPainted(false);
            btn.setCursor(new Cursor(Cursor.HAND_CURSOR));

            btn.addActionListener(e -> {
                currentTab = cardKey;
                ((CardLayout) contentCards.getLayout()).show(contentCards, cardKey);
                for (JButton b : tabButtons) b.repaint();
            });
            tabButtons.add(btn);
            nav.add(btn);
        }

        private JPanel buildPassesView() {
            JPanel p = new JPanel(new GridLayout(1, 2, 14, 0));
            p.setOpaque(false);

            // Pass History
            JPanel historyCard = modernCard();
            historyCard.setLayout(new BorderLayout(8, 8));
            JPanel hHead = new JPanel(new BorderLayout());
            hHead.setOpaque(false);
            hHead.add(heading("My Digital Pass History", 15), BorderLayout.WEST);

            ModernButton buyBtn = new ModernButton("+ Generate New Pass", ModernButton.PRIMARY);
            buyBtn.addActionListener(e -> generatePassDialog());
            hHead.add(buyBtn, BorderLayout.EAST);
            historyCard.add(hHead, BorderLayout.NORTH);
            historyCard.add(modernScrollPane(historyTable), BorderLayout.CENTER);
            p.add(historyCard);

            // Interactive Live Network Map
            JPanel mapCard = modernCard();
            mapCard.setLayout(new BorderLayout(8, 8));
            JPanel mHead = new JPanel(new BorderLayout());
            mHead.setOpaque(false);
            mHead.add(heading("Transit Network & Active Buses", 15), BorderLayout.WEST);

            ModernButton qrBtn = new ModernButton("View Active QR Pass", ModernButton.SECONDARY);
            qrBtn.addActionListener(e -> viewQr());
            mHead.add(qrBtn, BorderLayout.EAST);
            mapCard.add(mHead, BorderLayout.NORTH);

            mapCard.add(new InteractiveTransitMap(), BorderLayout.CENTER);
            JLabel hint = new JLabel("Live animated network: Moving dots show buses. Hover over stops for status.");
            hint.setFont(new Font("Segoe UI", Font.PLAIN, 11));
            hint.setForeground(TEXT_MUTED);
            mapCard.add(hint, BorderLayout.SOUTH);

            p.add(mapCard);
            return p;
        }

        private JPanel buildIssuesView() {
            JPanel p = modernCard();
            p.setLayout(new BorderLayout(10, 10));

            JPanel head = new JPanel(new BorderLayout());
            head.setOpaque(false);
            head.add(heading("Reported Route Issues & Operational Delays", 15), BorderLayout.WEST);

            ModernButton repBtn = new ModernButton("+ Report Route Issue / Delay", ModernButton.PRIMARY).withIcon(1);
            repBtn.addActionListener(e -> reportIssueDialog());
            head.add(repBtn, BorderLayout.EAST);
            p.add(head, BorderLayout.NORTH);

            p.add(modernScrollPane(issuesTable), BorderLayout.CENTER);
            return p;
        }

        private JPanel buildFeedbackView() {
            JPanel p = modernCard();
            p.setLayout(new BorderLayout(10, 10));

            JPanel head = new JPanel(new BorderLayout());
            head.setOpaque(false);
            head.add(heading("Commuter Experience Ratings & Reviews", 15), BorderLayout.WEST);

            ModernButton feedBtn = new ModernButton("+ Submit Ride Rating", ModernButton.PRIMARY).withIcon(2);
            feedBtn.addActionListener(e -> submitFeedbackDialog());
            head.add(feedBtn, BorderLayout.EAST);
            p.add(head, BorderLayout.NORTH);

            p.add(modernScrollPane(feedbackTable), BorderLayout.CENTER);
            return p;
        }

        private JPanel buildLostView() {
            JPanel p = modernCard();
            p.setLayout(new BorderLayout(10, 10));

            JPanel head = new JPanel(new BorderLayout());
            head.setOpaque(false);
            head.add(heading("Bus Network Lost & Found Board", 15), BorderLayout.WEST);

            ModernButton postBtn = new ModernButton("+ Report Lost Property", ModernButton.PRIMARY);
            postBtn.addActionListener(e -> reportLostDialog());
            head.add(postBtn, BorderLayout.EAST);
            p.add(head, BorderLayout.NORTH);

            p.add(modernScrollPane(lostTable), BorderLayout.CENTER);
            return p;
        }

        private JPanel buildSosView() {
            JPanel p = modernCard();
            p.setLayout(new BorderLayout(12, 12));

            JPanel head = new JPanel(new BorderLayout());
            head.setOpaque(false);
            head.add(heading("Emergency SOS & Safety Hotline Center", 16), BorderLayout.WEST);
            p.add(head, BorderLayout.NORTH);

            JPanel center = new JPanel(new GridLayout(2, 2, 14, 14));
            center.setOpaque(false);

            center.add(buildSosCard("Medical Emergency Onboard", "Immediate ambulance dispatch & route intervention", "MEDICAL"));
            center.add(buildSosCard("Harassment / Women Safety", "Depot control room & women safety hotline trigger", "HARASSMENT"));
            center.add(buildSosCard("Reckless / Speeding Driver", "Immediate crew alert & telematics speed inspection", "RECKLESS"));
            center.add(buildSosCard("Bus Smoke / Hazard / Fire", "Route emergency vehicle evacuation protocol", "HAZARD"));

            p.add(center, BorderLayout.CENTER);

            // Direct Hotline Bar
            JPanel hotlines = new JPanel(new FlowLayout(FlowLayout.CENTER, 20, 6));
            hotlines.setBackground(new Color(254, 242, 242));
            hotlines.setBorder(BorderFactory.createLineBorder(new Color(252, 165, 165), 1));
            JLabel h1 = new JLabel("Transit Police: 112"); h1.setFont(new Font("Segoe UI", Font.BOLD, 12)); h1.setForeground(DANGER_RED);
            JLabel h2 = new JLabel("Women Helpline: 1091"); h2.setFont(new Font("Segoe UI", Font.BOLD, 12)); h2.setForeground(DANGER_RED);
            JLabel h3 = new JLabel("Ambulance: 108"); h3.setFont(new Font("Segoe UI", Font.BOLD, 12)); h3.setForeground(DANGER_RED);
            JLabel h4 = new JLabel("Central Transit Depot: 080-22952522"); h4.setFont(new Font("Segoe UI", Font.BOLD, 12)); h4.setForeground(DANGER_RED);
            hotlines.add(h1); hotlines.add(new JLabel("·"));
            hotlines.add(h2); hotlines.add(new JLabel("·"));
            hotlines.add(h3); hotlines.add(new JLabel("·"));
            hotlines.add(h4);
            p.add(hotlines, BorderLayout.SOUTH);

            return p;
        }

        private JPanel buildSosCard(String title, String desc, String code) {
            JPanel card = modernCard();
            card.setLayout(new BorderLayout(8, 8));

            JPanel top = new JPanel();
            top.setLayout(new BoxLayout(top, BoxLayout.Y_AXIS));
            top.setOpaque(false);

            JLabel t = new JLabel(title);
            t.setFont(new Font("Segoe UI", Font.BOLD, 15));
            t.setForeground(DANGER_RED);
            top.add(t);
            top.add(Box.createVerticalStrut(4));

            JLabel d = new JLabel("<html>" + desc + "<br><small color='#64748B'>Expected Response: &lt; 4 mins · Depot link: Central Patrol</small></html>");
            d.setFont(new Font("Segoe UI", Font.PLAIN, 12));
            top.add(d);

            card.add(top, BorderLayout.CENTER);

            ModernButton trigger = new ModernButton("Dispatch Emergency SOS", ModernButton.DANGER).withIcon(3);
            trigger.setPreferredSize(new Dimension(210, 38));
            trigger.addActionListener(e -> emergencySosDialog());
            card.add(trigger, BorderLayout.SOUTH);

            return card;
        }

        private void refresh() {
            try {
                activePass = database.activePass(session.id());
                List<Database.RouteIssue> userIssues = database.issuesForUser(session.id());
                List<Database.RouteIssue> activeDisruptions = database.activeIssues();

                if (!activeDisruptions.isEmpty()) {
                    Database.RouteIssue top = activeDisruptions.get(0);
                    alertBanner.setAlert(top.issueType().replace('_', ' ') + " on " + top.routeName(),
                            "(" + top.stopLocation() + ") — " + top.description(), top.status(), top.severity());
                } else {
                    alertBanner.setAlert(null, null, null, null);
                }

                metricsRow.removeAll();
                metricsRow.add(colorMetric("Passenger", session.name(), new Color(232, 244, 253), PRIMARY));
                metricsRow.add(colorMetric("Active Pass", activePass == null ? "None" : activePass.code(), new Color(228, 248, 238), SUCCESS_GREEN));
                metricsRow.add(colorMetric("Pass Validity", activePass == null ? "--" : activePass.validUntil().format(DISPLAY_DATE), new Color(254, 243, 199), ACCENT_AMBER));
                metricsRow.add(colorMetric("My Incident Reports", Integer.toString(userIssues.size()), new Color(243, 232, 255), new Color(126, 34, 206)));

                historyModel.setRowCount(0);
                for (Database.Pass pass : database.passesForStudent(session.id())) {
                    historyModel.addRow(new Object[]{
                        pass.code(), pass.routeName(), pass.passType(),
                        pass.validUntil().format(DISPLAY_DATE), money(pass.amount()), pass.status()
                    });
                }

                issuesModel.setRowCount(0);
                for (Database.RouteIssue issue : userIssues) {
                    issuesModel.addRow(new Object[]{
                        "#" + issue.id(), issue.routeName(), issue.issueType().replace('_', ' '),
                        issue.severity(), issue.stopLocation(), issue.status(),
                        issue.adminNotes() == null ? "Pending Review" : issue.adminNotes(), issue.createdAt()
                    });
                }

                feedbackModel.setRowCount(0);
                for (Database.Feedback fb : database.allFeedback()) {
                    feedbackModel.addRow(new Object[]{
                        fb.routeName(), fb.category(), fb.rating() + " / 5 ★", fb.comments(), fb.createdAt()
                    });
                }

                lostModel.setRowCount(0);
                for (Database.LostFoundItem item : database.allLostFound()) {
                    lostModel.addRow(new Object[]{
                        item.itemName(), item.itemType(), item.routeName(),
                        item.dateLost(), item.status(), item.contactInfo(), item.description()
                    });
                }

                revalidate(); repaint();
            } catch (SQLException ex) { showError(ex); }
        }

        private void generatePassDialog() {
            try {
                ModernModalDialog dialog = new ModernModalDialog(SmartBusApp.this,
                        "Generate Digital Transit Pass", "Instant pass issuance with QR token generation");
                dialog.setSize(500, 480);
                dialog.setLocationRelativeTo(SmartBusApp.this);

                JPanel body = dialog.contentPanel;
                body.setLayout(new GridLayout(0, 1, 6, 6));

                JComboBox<Database.Route> routeBox = new JComboBox<>(database.routes().toArray(Database.Route[]::new));
                JComboBox<String> typeBox = new JComboBox<>(new String[]{
                        "Monthly Pass - 30 days", "Quarterly Pass - 90 days", "Semester Pass - 180 days"
                });
                JComboBox<String> payBox = new JComboBox<>(new String[]{
                        "UPI / Instant QR", "Debit / Credit Card", "Transit Wallet"
                });

                ModernModalDialog.styleInput(routeBox);
                ModernModalDialog.styleInput(typeBox);
                ModernModalDialog.styleInput(payBox);

                JLabel priceLabel = new JLabel("Total Fare: Rs. 310.00 (Student Concession Applied)");
                priceLabel.setFont(new Font("Segoe UI", Font.BOLD, 13));
                priceLabel.setForeground(SUCCESS_GREEN);

                routeBox.addActionListener(e -> {
                    Database.Route r = (Database.Route) routeBox.getSelectedItem();
                    if (r != null) {
                        int mul = typeBox.getSelectedIndex() == 0 ? 1 : typeBox.getSelectedIndex() == 1 ? 3 : 6;
                        double total = r.fare() * mul;
                        priceLabel.setText("Total Fare: Rs. " + String.format(Locale.US, "%.2f", total) + " (Student Concession Applied)");
                    }
                });

                typeBox.addActionListener(e -> {
                    Database.Route r = (Database.Route) routeBox.getSelectedItem();
                    if (r != null) {
                        int mul = typeBox.getSelectedIndex() == 0 ? 1 : typeBox.getSelectedIndex() == 1 ? 3 : 6;
                        double total = r.fare() * mul;
                        priceLabel.setText("Total Fare: Rs. " + String.format(Locale.US, "%.2f", total) + " (Student Concession Applied)");
                    }
                });

                body.add(ModernModalDialog.formLabel("Select Route Corridor:"));
                body.add(routeBox);
                body.add(ModernModalDialog.formLabel("Pass Duration:"));
                body.add(typeBox);
                body.add(ModernModalDialog.formLabel("Payment Gateway:"));
                body.add(payBox);
                body.add(priceLabel);

                JPanel btnRow = new JPanel(new FlowLayout(FlowLayout.RIGHT, 10, 10));
                btnRow.setBackground(Color.WHITE);

                ModernButton cancelBtn = new ModernButton("Cancel", ModernButton.SECONDARY);
                cancelBtn.addActionListener(e -> dialog.dispose());

                ModernButton submitBtn = new ModernButton("Issue Digital Pass", ModernButton.PRIMARY).withIcon(4);
                submitBtn.addActionListener(e -> {
                    try {
                        Database.Route r = (Database.Route) routeBox.getSelectedItem();
                        int days = typeBox.getSelectedIndex() == 0 ? 30 : typeBox.getSelectedIndex() == 1 ? 90 : 180;
                        String lbl = typeBox.getSelectedItem().toString().split(" - ")[0];
                        Database.Pass pass = database.generatePass(session.id(), r, lbl, days, payBox.getSelectedItem().toString());
                        Path qrPath = qrService.generate(pass);
                        database.saveQrPath(pass.code(), qrPath.toString());
                        dialog.dispose();
                        refresh();
                        showNotice("Pass Issued Successfully", "Digital Pass ID: " + pass.code() + "\nValid for " + days + " days on " + r.name());
                        displayQr(database.findPass(pass.code()));
                    } catch (Exception ex) { showError(ex); }
                });

                btnRow.add(cancelBtn); btnRow.add(submitBtn);
                dialog.add(btnRow, BorderLayout.SOUTH);
                dialog.setVisible(true);
            } catch (Exception ex) { showError(ex); }
        }

        private void viewQr() {
            if (activePass == null) {
                showNotice("No Active Pass", "You currently do not have an active pass. Click '+ Generate New Pass' to issue one.", ModernNoticeDialog.INFO);
                return;
            }
            try {
                if (activePass.qrPath() == null) {
                    Path path = qrService.generate(activePass);
                    database.saveQrPath(activePass.code(), path.toString());
                    activePass = database.findPass(activePass.code());
                }
                displayQr(activePass);
            } catch (Exception ex) { showError(ex); }
        }

        private void displayQr(Database.Pass pass) {
            ModernModalDialog dialog = new ModernModalDialog(SmartBusApp.this, "Digital Transit Pass", "Show this QR ticket to bus conductor for contactless scan");
            dialog.setSize(420, 530);
            dialog.setLocationRelativeTo(SmartBusApp.this);

            JPanel content = dialog.contentPanel;
            content.setLayout(new BoxLayout(content, BoxLayout.Y_AXIS));

            JPanel card = modernCard();
            card.setLayout(new BoxLayout(card, BoxLayout.Y_AXIS));
            JLabel ht = new JLabel("SMART TRANSIT PASS");
            ht.setFont(new Font("Segoe UI", Font.BOLD, 15)); ht.setForeground(PRIMARY);
            ht.setAlignmentX(Component.CENTER_ALIGNMENT); card.add(ht);
            JLabel sub = new JLabel(pass.studentName());
            sub.setFont(new Font("Segoe UI", Font.PLAIN, 13)); sub.setForeground(TEXT_MAIN);
            sub.setAlignmentX(Component.CENTER_ALIGNMENT); card.add(sub);
            card.setAlignmentX(Component.CENTER_ALIGNMENT);
            content.add(card);
            content.add(Box.createVerticalStrut(8));

            JLabel info = new JLabel("<html><center><b>" + pass.routeName()
                    + "</b><br>Valid till: <font color='#16A34A'>" + pass.validUntil().format(DISPLAY_DATE) + "</font></center></html>");
            info.setAlignmentX(Component.CENTER_ALIGNMENT); content.add(info);
            content.add(Box.createVerticalStrut(8));

            try {
                ImageIcon image = new ImageIcon(Path.of(pass.qrPath()).toAbsolutePath().toString());
                JLabel qr = new JLabel(new ImageIcon(image.getImage().getScaledInstance(240, 240, Image.SCALE_SMOOTH)));
                qr.setAlignmentX(Component.CENTER_ALIGNMENT); content.add(qr);
            } catch (Exception ignored) {}

            JLabel code = new JLabel(pass.code());
            code.setFont(new Font("Consolas", Font.BOLD, 14));
            code.setForeground(TEXT_MUTED);
            code.setAlignmentX(Component.CENTER_ALIGNMENT); content.add(code);

            JPanel btnRow = new JPanel(new FlowLayout(FlowLayout.CENTER));
            btnRow.setBackground(Color.WHITE);
            ModernButton closeBtn = new ModernButton("Close Pass", ModernButton.SECONDARY);
            closeBtn.addActionListener(e -> dialog.dispose());
            btnRow.add(closeBtn);
            dialog.add(btnRow, BorderLayout.SOUTH);

            dialog.setVisible(true);
        }

        private void reportIssueDialog() {
            try {
                ModernModalDialog dialog = new ModernModalDialog(SmartBusApp.this,
                        "Report Route Issue / Delay", "Submit incident to Transit Control & notify all commuters");
                dialog.setSize(500, 520);
                dialog.setLocationRelativeTo(SmartBusApp.this);

                JPanel body = dialog.contentPanel;
                body.setLayout(new GridLayout(0, 1, 6, 6));

                JComboBox<Database.Route> routeBox = new JComboBox<>(database.routes().toArray(Database.Route[]::new));
                JComboBox<String> typeBox = new JComboBox<>(new String[]{
                        "TRAFFIC_DELAY - Heavy Traffic Bottleneck",
                        "BREAKDOWN - Mechanical Failure / Engine Issue",
                        "OVERCROWDING - Bus Packed / Unable to Board",
                        "ROAD_DIVERSION - Construction / Road Closure",
                        "SKIPPED_STOP - Driver did not stop",
                        "OTHER - Miscellaneous Issue"
                });
                JComboBox<String> severityBox = new JComboBox<>(new String[]{"LOW", "MEDIUM", "HIGH", "CRITICAL"});
                severityBox.setSelectedIndex(1);
                JTextField stopField = new JTextField();
                JTextArea descArea = new JTextArea(3, 20);
                descArea.setLineWrap(true);

                ModernModalDialog.styleInput(routeBox);
                ModernModalDialog.styleInput(typeBox);
                ModernModalDialog.styleInput(severityBox);
                ModernModalDialog.styleInput(stopField);
                ModernModalDialog.styleInput(descArea);

                body.add(ModernModalDialog.formLabel("Affected Bus Corridor:"));
                body.add(routeBox);
                body.add(ModernModalDialog.formLabel("Incident Category:"));
                body.add(typeBox);
                body.add(ModernModalDialog.formLabel("Severity Level:"));
                body.add(severityBox);
                body.add(ModernModalDialog.formLabel("Nearest Bus Stop / Landmark:"));
                body.add(stopField);
                body.add(ModernModalDialog.formLabel("Detailed Description:"));
                body.add(new JScrollPane(descArea));

                JPanel btnRow = new JPanel(new FlowLayout(FlowLayout.RIGHT, 10, 10));
                btnRow.setBackground(Color.WHITE);

                ModernButton cancelBtn = new ModernButton("Cancel", ModernButton.SECONDARY);
                cancelBtn.addActionListener(e -> dialog.dispose());

                ModernButton submitBtn = new ModernButton("Submit Report", ModernButton.PRIMARY).withIcon(1);
                submitBtn.addActionListener(e -> {
                    try {
                        if (descArea.getText().isBlank()) throw new IllegalArgumentException("Please enter a description.");
                        Database.Route r = (Database.Route) routeBox.getSelectedItem();
                        String rawType = typeBox.getSelectedItem().toString().split(" - ")[0];
                        database.reportIssue(r.id(), session.id(), rawType,
                                severityBox.getSelectedItem().toString(), stopField.getText(), descArea.getText());
                        dialog.dispose();
                        refresh();
                        showNotice("Report Dispatched", "Incident reported successfully. Alert broadcast to commuters and route dispatch.");
                    } catch (Exception ex) { showError(ex); }
                });

                btnRow.add(cancelBtn); btnRow.add(submitBtn);
                dialog.add(btnRow, BorderLayout.SOUTH);
                dialog.setVisible(true);
            } catch (Exception ex) { showError(ex); }
        }

        private void submitFeedbackDialog() {
            try {
                ModernModalDialog dialog = new ModernModalDialog(SmartBusApp.this,
                        "Submit Ride Feedback", "Rate your travel experience across quality dimensions");
                dialog.setSize(500, 500);
                dialog.setLocationRelativeTo(SmartBusApp.this);

                JPanel body = dialog.contentPanel;
                body.setLayout(new GridLayout(0, 1, 6, 6));

                JComboBox<Database.Route> routeBox = new JComboBox<>(database.routes().toArray(Database.Route[]::new));
                JComboBox<String> catBox = new JComboBox<>(new String[]{
                        "Punctuality & Timeliness", "Bus Cleanliness & Hygiene",
                        "Staff / Conductor Courtesy", "Driving Safety", "General Ride Comfort"
                });
                StarRatingWidget stars = new StarRatingWidget();
                JTextArea commentArea = new JTextArea(3, 20);
                commentArea.setLineWrap(true);

                ModernModalDialog.styleInput(routeBox);
                ModernModalDialog.styleInput(catBox);
                ModernModalDialog.styleInput(commentArea);

                body.add(ModernModalDialog.formLabel("Corridor Traveled:"));
                body.add(routeBox);
                body.add(ModernModalDialog.formLabel("Feedback Category:"));
                body.add(catBox);
                body.add(ModernModalDialog.formLabel("Interactive Star Rating (Click to rate):"));
                body.add(stars);
                body.add(ModernModalDialog.formLabel("Your Comments & Suggestions:"));
                body.add(new JScrollPane(commentArea));

                JPanel btnRow = new JPanel(new FlowLayout(FlowLayout.RIGHT, 10, 10));
                btnRow.setBackground(Color.WHITE);

                ModernButton cancelBtn = new ModernButton("Cancel", ModernButton.SECONDARY);
                cancelBtn.addActionListener(e -> dialog.dispose());

                ModernButton submitBtn = new ModernButton("Submit Rating", ModernButton.PRIMARY).withIcon(2);
                submitBtn.addActionListener(e -> {
                    try {
                        Database.Route r = (Database.Route) routeBox.getSelectedItem();
                        database.submitFeedback(r.id(), session.id(), catBox.getSelectedItem().toString(),
                                stars.getRating(), commentArea.getText());
                        dialog.dispose();
                        refresh();
                        showNotice("Feedback Recorded", "Thank you! Your " + stars.getRating() + " ★ rating helps improve transit quality.");
                    } catch (Exception ex) { showError(ex); }
                });

                btnRow.add(cancelBtn); btnRow.add(submitBtn);
                dialog.add(btnRow, BorderLayout.SOUTH);
                dialog.setVisible(true);
            } catch (Exception ex) { showError(ex); }
        }

        private void reportLostDialog() {
            try {
                ModernModalDialog dialog = new ModernModalDialog(SmartBusApp.this,
                        "Report Lost Property", "Post missing luggage or belongings to transit depot register");
                dialog.setSize(500, 520);
                dialog.setLocationRelativeTo(SmartBusApp.this);

                JPanel body = dialog.contentPanel;
                body.setLayout(new GridLayout(0, 1, 6, 6));

                JTextField itemField = new JTextField();
                JComboBox<String> typeBox = new JComboBox<>(new String[]{
                        "Bag / Backpack", "ID Card / Wallet", "Electronics / Phone",
                        "Books / Documents", "Keys / Umbrella", "Other"
                });
                JComboBox<Database.Route> routeBox = new JComboBox<>(database.routes().toArray(Database.Route[]::new));
                JTextField dateField = new JTextField(LocalDate.now().toString());
                JTextField contactField = new JTextField(session.name() + " (" + session.email() + ")");
                JTextArea descArea = new JTextArea(3, 20);
                descArea.setLineWrap(true);

                ModernModalDialog.styleInput(itemField);
                ModernModalDialog.styleInput(typeBox);
                ModernModalDialog.styleInput(routeBox);
                ModernModalDialog.styleInput(dateField);
                ModernModalDialog.styleInput(contactField);
                ModernModalDialog.styleInput(descArea);

                body.add(ModernModalDialog.formLabel("Item Name (e.g. Blue Dell Laptop Bag):"));
                body.add(itemField);
                body.add(ModernModalDialog.formLabel("Item Category:"));
                body.add(typeBox);
                body.add(ModernModalDialog.formLabel("Bus Corridor Traveled:"));
                body.add(routeBox);
                body.add(ModernModalDialog.formLabel("Date Lost (YYYY-MM-DD):"));
                body.add(dateField);
                body.add(ModernModalDialog.formLabel("Contact Information (Phone / Email):"));
                body.add(contactField);
                body.add(ModernModalDialog.formLabel("Distinguishing Features / Seat Location:"));
                body.add(new JScrollPane(descArea));

                JPanel btnRow = new JPanel(new FlowLayout(FlowLayout.RIGHT, 10, 10));
                btnRow.setBackground(Color.WHITE);

                ModernButton cancelBtn = new ModernButton("Cancel", ModernButton.SECONDARY);
                cancelBtn.addActionListener(e -> dialog.dispose());

                ModernButton submitBtn = new ModernButton("Broadcast Notice", ModernButton.PRIMARY);
                submitBtn.addActionListener(e -> {
                    try {
                        if (itemField.getText().isBlank()) throw new IllegalArgumentException("Enter an item name.");
                        Database.Route r = (Database.Route) routeBox.getSelectedItem();
                        database.reportLostItem(r.id(), session.id(), itemField.getText(),
                                typeBox.getSelectedItem().toString(), descArea.getText(),
                                dateField.getText(), contactField.getText());
                        dialog.dispose();
                        refresh();
                        showNotice("Property Logged", "Lost item posted to depot bulletin board and conductor terminal.");
                    } catch (Exception ex) { showError(ex); }
                });

                btnRow.add(cancelBtn); btnRow.add(submitBtn);
                dialog.add(btnRow, BorderLayout.SOUTH);
                dialog.setVisible(true);
            } catch (Exception ex) { showError(ex); }
        }

        private void emergencySosDialog() {
            try {
                ModernModalDialog dialog = new ModernModalDialog(SmartBusApp.this,
                        "CRITICAL EMERGENCY SOS", "Immediate safety broadcast to Transit Control & emergency services");
                dialog.setSize(500, 460);
                dialog.setLocationRelativeTo(SmartBusApp.this);

                JPanel body = dialog.contentPanel;
                body.setLayout(new GridLayout(0, 1, 6, 6));

                JLabel warn = new JLabel("<html><font color='#DC2626'><b>EMERGENCY WARNING:</b><br>"
                        + "Triggering SOS immediately alerts the central transit dispatch room, route conductors, and local authorities.</font></html>");
                body.add(warn);

                JComboBox<Database.Route> routeBox = new JComboBox<>(database.routes().toArray(Database.Route[]::new));
                JComboBox<String> reasonBox = new JComboBox<>(new String[]{
                        "Medical Emergency Onboard", "Harassment / Commuter Safety Threat",
                        "Reckless / Dangerous Driving", "Vehicle Smoke / Fire / Accident"
                });
                JTextField locationField = new JTextField();

                ModernModalDialog.styleInput(routeBox);
                ModernModalDialog.styleInput(reasonBox);
                ModernModalDialog.styleInput(locationField);

                body.add(ModernModalDialog.formLabel("Bus Route:"));
                body.add(routeBox);
                body.add(ModernModalDialog.formLabel("Nature of Emergency:"));
                body.add(reasonBox);
                body.add(ModernModalDialog.formLabel("Current Location / Nearest Stop:"));
                body.add(locationField);

                JPanel btnRow = new JPanel(new FlowLayout(FlowLayout.RIGHT, 10, 10));
                btnRow.setBackground(Color.WHITE);

                ModernButton cancelBtn = new ModernButton("Cancel", ModernButton.SECONDARY);
                cancelBtn.addActionListener(e -> dialog.dispose());

                ModernButton sosBtn = new ModernButton("Dispatch Emergency SOS", ModernButton.DANGER).withIcon(3);
                sosBtn.addActionListener(e -> {
                    try {
                        Database.Route r = (Database.Route) routeBox.getSelectedItem();
                        database.reportIssue(r.id(), session.id(), "EMERGENCY_SOS", "CRITICAL",
                                locationField.getText(), "EMERGENCY SOS: " + reasonBox.getSelectedItem().toString());
                        dialog.dispose();
                        refresh();
                        showNotice("SOS Dispatched", "EMERGENCY ALERT DISPATCHED TO TRANSIT CONTROL ROOM & NEAREST CREW!", ModernNoticeDialog.ERROR);
                    } catch (Exception ex) { showError(ex); }
                });

                btnRow.add(cancelBtn); btnRow.add(sosBtn);
                dialog.add(btnRow, BorderLayout.SOUTH);
                dialog.setVisible(true);
            } catch (Exception ex) { showError(ex); }
        }
    }

    // ════════════════════════════════════════════════════════════════════════
    // MODERN CONDUCTOR PORTAL
    // ════════════════════════════════════════════════════════════════════════

    private final class ConductorPortal extends JPanel {
        private final JTextField passCode = new JTextField();
        private JPanel statusBadge;
        private final JLabel statusIcon = new JLabel("", SwingConstants.CENTER);
        private final JLabel statusText = new JLabel("", SwingConstants.CENTER);
        private final JLabel statusSub  = new JLabel("", SwingConstants.CENTER);

        private final JComboBox<Database.Route> operatingRoute = new JComboBox<>();
        private final PulsingAlertBanner routeAlertBanner = new PulsingAlertBanner();

        private final DefaultTableModel scansModel = tableModel("Scan Time", "Pass Code", "Passenger Name", "Route Corridor", "Validation Result");
        private float scanLine = -1f;
        private final Timer scanAnim;

        ConductorPortal() {
            setLayout(new BorderLayout());
            setBackground(CANVAS_BG);

            scanAnim = new Timer(25, e -> {
                if (scanLine >= 0f) {
                    scanLine += 0.08f;
                    if (scanLine > 1.2f) {
                        scanLine = -1f;
                        ((Timer)e.getSource()).stop();
                    }
                    if (statusBadge != null) statusBadge.repaint();
                }
            });

            // Persistent Header
            JPanel head = new JPanel(new BorderLayout());
            head.setBackground(HEADER_BG);
            head.setBorder(new EmptyBorder(10, 16, 10, 16));

            JPanel brand = new JPanel(new FlowLayout(FlowLayout.LEFT, 10, 0));
            brand.setOpaque(false);
            JLabel title = new JLabel("CREW TERMINAL · BOARDING SCANNER");
            title.setFont(new Font("Segoe UI", Font.BOLD, 17));
            title.setForeground(Color.WHITE);
            brand.add(title);
            head.add(brand, BorderLayout.WEST);

            JPanel right = new JPanel(new FlowLayout(FlowLayout.RIGHT, 10, 0));
            right.setOpaque(false);

            ModernButton incBtn = new ModernButton("Report Breakdown", ModernButton.DANGER).withIcon(1);
            incBtn.addActionListener(e -> crewReportIncident());
            right.add(incBtn);

            ModernButton fndBtn = new ModernButton("Log Found Property", ModernButton.PRIMARY);
            fndBtn.addActionListener(e -> crewLogFoundItem());
            right.add(fndBtn);

            JLabel userLbl = new JLabel("<html><b>" + session.name() + "</b> (CONDUCTOR)</html>");
            userLbl.setFont(new Font("Segoe UI", Font.PLAIN, 12));
            userLbl.setForeground(Color.WHITE);
            right.add(userLbl);

            ModernButton logoutBtn = new ModernButton("Logout", ModernButton.SECONDARY);
            logoutBtn.setPreferredSize(new Dimension(70, 32));
            logoutBtn.addActionListener(e -> logout());
            right.add(logoutBtn);

            head.add(right, BorderLayout.EAST);
            add(head, BorderLayout.NORTH);

            // Center Layout
            JPanel main = new JPanel(new BorderLayout(14, 14));
            main.setBackground(CANVAS_BG);
            main.setBorder(new EmptyBorder(14, 18, 14, 18));

            JPanel top = new JPanel();
            top.setLayout(new BoxLayout(top, BoxLayout.Y_AXIS));
            top.setOpaque(false);
            top.add(routeAlertBanner);
            top.add(Box.createVerticalStrut(10));

            // Verify Pass Box
            JPanel verifyBox = modernCard();
            verifyBox.setLayout(new BorderLayout(12, 12));

            JPanel vHead = new JPanel(new BorderLayout());
            vHead.setOpaque(false);
            vHead.add(heading("Scan & Verify Passenger Pass", 16), BorderLayout.WEST);

            JPanel routeSelector = new JPanel(new FlowLayout(FlowLayout.RIGHT, 8, 0));
            routeSelector.setOpaque(false);
            JLabel rLbl = new JLabel("Operating Route:");
            rLbl.setFont(new Font("Segoe UI", Font.BOLD, 12));
            routeSelector.add(rLbl);
            operatingRoute.setPreferredSize(new Dimension(280, 32));
            operatingRoute.addActionListener(e -> updateRouteAlerts());
            routeSelector.add(operatingRoute);
            vHead.add(routeSelector, BorderLayout.EAST);
            verifyBox.add(vHead, BorderLayout.NORTH);

            JPanel inputRow = new JPanel(new FlowLayout(FlowLayout.LEFT, 12, 4));
            inputRow.setOpaque(false);
            passCode.setPreferredSize(new Dimension(320, 38));
            ModernModalDialog.styleInput(passCode);
            inputRow.add(passCode);

            ModernButton vBtn = new ModernButton("Verify Pass ID", ModernButton.PRIMARY);
            vBtn.addActionListener(e -> verify());
            inputRow.add(vBtn);

            ModernButton sBtn = new ModernButton("Scan QR Image", ModernButton.SECONDARY);
            sBtn.addActionListener(e -> scan());
            inputRow.add(sBtn);

            verifyBox.add(inputRow, BorderLayout.CENTER);

            statusBadge = new JPanel(new BorderLayout()) {
                @Override protected void paintComponent(Graphics g) {
                    super.paintComponent(g);
                    if (scanLine >= 0f) {
                        Graphics2D g2 = (Graphics2D) g.create();
                        g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
                        int sy = (int)(getHeight() * scanLine);
                        g2.setColor(new Color(24, 114, 184, 180));
                        g2.setStroke(new BasicStroke(3f));
                        g2.drawLine(0, sy, getWidth(), sy);
                        g2.dispose();
                    }
                }
            };
            statusBadge.setBackground(new Color(245, 247, 250));
            statusBadge.setBorder(new EmptyBorder(12, 16, 12, 16));

            JPanel badgeInner = new JPanel();
            badgeInner.setOpaque(false);
            badgeInner.setLayout(new BoxLayout(badgeInner, BoxLayout.Y_AXIS));

            statusIcon.setFont(new Font("Segoe UI", Font.BOLD, 36));
            statusIcon.setAlignmentX(Component.CENTER_ALIGNMENT);
            statusText.setFont(new Font("Segoe UI", Font.BOLD, 18));
            statusText.setAlignmentX(Component.CENTER_ALIGNMENT);
            statusSub.setFont(new Font("Segoe UI", Font.PLAIN, 12));
            statusSub.setForeground(TEXT_MUTED);
            statusSub.setAlignmentX(Component.CENTER_ALIGNMENT);

            badgeInner.add(statusIcon);
            badgeInner.add(Box.createVerticalStrut(2));
            badgeInner.add(statusText);
            badgeInner.add(Box.createVerticalStrut(2));
            badgeInner.add(statusSub);
            statusBadge.add(badgeInner, BorderLayout.CENTER);
            resetBadge();

            verifyBox.add(statusBadge, BorderLayout.SOUTH);
            top.add(verifyBox);
            main.add(top, BorderLayout.NORTH);

            // Audit table
            JPanel tableCard = modernCard();
            tableCard.setLayout(new BorderLayout(8, 8));
            tableCard.add(heading("Recent Passenger Verifications", 15), BorderLayout.NORTH);
            JTable scanTable = new JTable(scansModel);
            tableCard.add(modernScrollPane(scanTable), BorderLayout.CENTER);
            main.add(tableCard, BorderLayout.CENTER);

            add(main, BorderLayout.CENTER);

            populateRoutes();
            refreshScans();
        }

        private void populateRoutes() {
            try {
                operatingRoute.removeAllItems();
                for (Database.Route r : database.routes()) operatingRoute.addItem(r);
                updateRouteAlerts();
            } catch (SQLException ex) { showError(ex); }
        }

        private void updateRouteAlerts() {
            Database.Route r = (Database.Route) operatingRoute.getSelectedItem();
            if (r == null) return;
            try {
                List<Database.RouteIssue> routeIssues = database.activeIssuesForRoute(r.id());
                if (!routeIssues.isEmpty()) {
                    Database.RouteIssue issue = routeIssues.get(0);
                    routeAlertBanner.setAlert("ATTENTION CREW: " + issue.issueType() + " near " + issue.stopLocation(),
                            issue.description(), issue.status(), issue.severity());
                } else {
                    routeAlertBanner.setAlert(null, null, null, null);
                }
            } catch (SQLException ex) { showError(ex); }
        }

        private void resetBadge() {
            statusBadge.setBackground(new Color(245, 247, 250));
            statusIcon.setForeground(new Color(180, 190, 200));
            statusIcon.setText("?");
            statusText.setForeground(new Color(130, 140, 150));
            statusText.setText("Awaiting Pass Validation...");
            statusSub.setText("Enter pass code or scan QR ticket above");
        }

        private void triggerScanAnimation() {
            scanLine = 0f;
            scanAnim.start();
        }

        private void scan() {
            JFileChooser chooser = new JFileChooser(new File("demo-output"));
            chooser.setFileFilter(new FileNameExtensionFilter("QR images (*.png, *.jpg)", "png", "jpg", "jpeg"));
            if (chooser.showOpenDialog(this) == JFileChooser.APPROVE_OPTION) {
                try {
                    triggerScanAnimation();
                    passCode.setText(qrService.scan(chooser.getSelectedFile()));
                    verify();
                } catch (Exception ex) { showError(ex); }
            }
        }

        private void verify() {
            try {
                if (passCode.getText().isBlank()) throw new IllegalArgumentException("Enter a Pass ID first.");
                triggerScanAnimation();
                Database.Verification check = database.verify(passCode.getText(), session.id());
                if (check.pass() == null) {
                    statusBadge.setBackground(new Color(254, 226, 226));
                    statusIcon.setForeground(DANGER_RED); statusIcon.setText("✕");
                    statusText.setForeground(DANGER_RED); statusText.setText("INVALID PASS - ACCESS DENIED");
                    statusSub.setText("No registered pass found for ID: " + passCode.getText());
                } else if ("VALID".equals(check.result())) {
                    statusBadge.setBackground(new Color(220, 252, 231));
                    statusIcon.setForeground(SUCCESS_GREEN); statusIcon.setText("✓");
                    statusText.setForeground(SUCCESS_GREEN); statusText.setText("BOARDING APPROVED");
                    statusSub.setText(check.pass().studentName() + "  ·  " + check.pass().routeName()
                            + "  ·  Valid till: " + check.pass().validUntil().format(DISPLAY_DATE));
                } else {
                    statusBadge.setBackground(new Color(254, 243, 199));
                    statusIcon.setForeground(ACCENT_AMBER); statusIcon.setText("!");
                    statusText.setForeground(ACCENT_AMBER); statusText.setText("EXPIRED / REPLACED");
                    statusSub.setText("Passenger: " + check.pass().studentName() + " (Pass expired or replaced)");
                }
                statusBadge.revalidate(); statusBadge.repaint();
                refreshScans();
            } catch (Exception ex) { showError(ex); }
        }

        private void crewReportIncident() {
            try {
                Database.Route r = (Database.Route) operatingRoute.getSelectedItem();
                ModernModalDialog dialog = new ModernModalDialog(SmartBusApp.this,
                        "Crew Incident Dispatch", "Report mechanical failure, road block, or delay directly from bus");
                dialog.setSize(480, 460);
                dialog.setLocationRelativeTo(SmartBusApp.this);

                JPanel body = dialog.contentPanel;
                body.setLayout(new GridLayout(0, 1, 6, 6));

                JComboBox<String> typeBox = new JComboBox<>(new String[]{"BREAKDOWN", "TRAFFIC_DELAY", "ROAD_DIVERSION", "ACCIDENT", "OVERCROWDING"});
                JComboBox<String> sevBox  = new JComboBox<>(new String[]{"MEDIUM", "HIGH", "CRITICAL"});
                JTextField stopField = new JTextField();
                JTextArea descArea = new JTextArea(3, 20);

                ModernModalDialog.styleInput(typeBox);
                ModernModalDialog.styleInput(sevBox);
                ModernModalDialog.styleInput(stopField);
                ModernModalDialog.styleInput(descArea);

                body.add(ModernModalDialog.formLabel("Corridor: " + (r != null ? r.name() : "")));
                body.add(ModernModalDialog.formLabel("Incident Category:")); body.add(typeBox);
                body.add(ModernModalDialog.formLabel("Severity:"));          body.add(sevBox);
                body.add(ModernModalDialog.formLabel("Current Location:"));  body.add(stopField);
                body.add(ModernModalDialog.formLabel("Description:"));       body.add(new JScrollPane(descArea));

                JPanel btnRow = new JPanel(new FlowLayout(FlowLayout.RIGHT, 10, 10));
                btnRow.setBackground(Color.WHITE);

                ModernButton cancelBtn = new ModernButton("Cancel", ModernButton.SECONDARY);
                cancelBtn.addActionListener(e -> dialog.dispose());

                ModernButton submitBtn = new ModernButton("Dispatch Report", ModernButton.DANGER).withIcon(1);
                submitBtn.addActionListener(e -> {
                    try {
                        if (r == null || descArea.getText().isBlank()) throw new IllegalArgumentException("Provide incident details.");
                        database.reportIssue(r.id(), session.id(), typeBox.getSelectedItem().toString(),
                                sevBox.getSelectedItem().toString(), stopField.getText(), descArea.getText());
                        dialog.dispose();
                        refreshScans();
                        updateRouteAlerts();
                        showNotice("Reported", "Incident logged. Depot dispatch informed.");
                    } catch (Exception ex) { showError(ex); }
                });

                btnRow.add(cancelBtn); btnRow.add(submitBtn);
                dialog.add(btnRow, BorderLayout.SOUTH);
                dialog.setVisible(true);
            } catch (Exception ex) { showError(ex); }
        }

        private void crewLogFoundItem() {
            try {
                Database.Route r = (Database.Route) operatingRoute.getSelectedItem();
                ModernModalDialog dialog = new ModernModalDialog(SmartBusApp.this,
                        "Log Found Property", "Record passenger belongings found onboard bus");
                dialog.setSize(480, 460);
                dialog.setLocationRelativeTo(SmartBusApp.this);

                JPanel body = dialog.contentPanel;
                body.setLayout(new GridLayout(0, 1, 6, 6));

                JTextField itemField = new JTextField();
                JComboBox<String> typeBox = new JComboBox<>(new String[]{"Bag / Backpack", "ID Card / Wallet", "Electronics / Phone", "Books / Documents", "Other"});
                JTextArea descArea = new JTextArea(3, 20);
                JTextField depotContact = new JTextField("Depot Counter / Conductor " + session.name());

                ModernModalDialog.styleInput(itemField);
                ModernModalDialog.styleInput(typeBox);
                ModernModalDialog.styleInput(descArea);
                ModernModalDialog.styleInput(depotContact);

                body.add(ModernModalDialog.formLabel("Bus Corridor: " + (r != null ? r.name() : "")));
                body.add(ModernModalDialog.formLabel("Found Item Name:")); body.add(itemField);
                body.add(ModernModalDialog.formLabel("Category:")); body.add(typeBox);
                body.add(ModernModalDialog.formLabel("Item Description / Seat:")); body.add(new JScrollPane(descArea));
                body.add(ModernModalDialog.formLabel("Custody Contact:")); body.add(depotContact);

                JPanel btnRow = new JPanel(new FlowLayout(FlowLayout.RIGHT, 10, 10));
                btnRow.setBackground(Color.WHITE);

                ModernButton cancelBtn = new ModernButton("Cancel", ModernButton.SECONDARY);
                cancelBtn.addActionListener(e -> dialog.dispose());

                ModernButton submitBtn = new ModernButton("Record in Depot", ModernButton.PRIMARY);
                submitBtn.addActionListener(e -> {
                    try {
                        if (r == null || itemField.getText().isBlank()) throw new IllegalArgumentException("Enter item name.");
                        database.reportLostItem(r.id(), session.id(), itemField.getText(), typeBox.getSelectedItem().toString(),
                                descArea.getText(), LocalDate.now().toString(), depotContact.getText());
                        dialog.dispose();
                        refreshScans();
                        showNotice("Found Property Logged", "Item recorded as FOUND in custody.");
                    } catch (Exception ex) { showError(ex); }
                });

                btnRow.add(cancelBtn); btnRow.add(submitBtn);
                dialog.add(btnRow, BorderLayout.SOUTH);
                dialog.setVisible(true);
            } catch (Exception ex) { showError(ex); }
        }

        private void refreshScans() {
            try {
                scansModel.setRowCount(0);
                for (Database.Verification item : database.verificationHistory()) {
                    scansModel.addRow(new Object[]{
                        item.verifiedAt(), item.pass().code(),
                        item.pass().studentName(), item.pass().routeName(), item.result()
                    });
                }
            } catch (SQLException ex) { showError(ex); }
        }
    }

    // ════════════════════════════════════════════════════════════════════════
    // MODERN ADMIN PORTAL
    // ════════════════════════════════════════════════════════════════════════

    private final class AdminPortal extends JPanel {
        private final JPanel contentCards = new JPanel(new CardLayout());
        private final JPanel metricsRow = new JPanel(new GridLayout(1, 6, 10, 0));

        private final DefaultTableModel issuesModel   = tableModel("ID", "Route Corridor", "Incident Type", "Severity", "Stop/Landmark", "Reporter", "Status", "Reported At", "Resolution Notes");
        private final DefaultTableModel feedbackModel = tableModel("ID", "Route", "Passenger", "Category", "Rating", "Comments", "Submitted At");
        private final DefaultTableModel healthModel   = tableModel("Route ID", "Route Name", "Avg Rating", "Feedbacks", "Open Issues", "Total Issues", "Health Index");
        private final DefaultTableModel usersModel    = tableModel("ID", "Name", "Email", "Role", "Account Status");
        private final DefaultTableModel passesModel   = tableModel("Pass ID", "Student", "Route", "Type", "Amount", "Payment", "Valid Until", "Status");
        private final DefaultTableModel lostModel     = tableModel("ID", "Route", "Item", "Category", "Date Lost", "Status", "Contact", "Reporter");

        private final JTable issuesTable   = new JTable(issuesModel);
        private final JTable feedbackTable = new JTable(feedbackModel);
        private final JTable healthTable   = new JTable(healthModel);
        private final JTable usersTable    = new JTable(usersModel);
        private final JTable passesTable   = new JTable(passesModel);
        private final JTable lostTable     = new JTable(lostModel);

        private String currentAdminTab = "issues";
        private final List<JButton> tabButtons = new ArrayList<>();

        AdminPortal() {
            setLayout(new BorderLayout());
            setBackground(CANVAS_BG);

            // Top Persistent Header with Tabs
            add(buildHeader(), BorderLayout.NORTH);

            JPanel main = new JPanel(new BorderLayout(12, 12));
            main.setBackground(CANVAS_BG);
            main.setBorder(new EmptyBorder(12, 16, 14, 16));

            metricsRow.setOpaque(false);
            main.add(metricsRow, BorderLayout.NORTH);

            contentCards.setOpaque(false);
            contentCards.add(buildIssuesView(), "issues");
            contentCards.add(buildFeedbackView(), "feedback");
            contentCards.add(buildHealthView(), "health");
            contentCards.add(buildUsersView(), "users");
            contentCards.add(buildPassesView(), "passes");
            contentCards.add(buildLostView(), "lost");
            main.add(contentCards, BorderLayout.CENTER);

            add(main, BorderLayout.CENTER);

            styleTable(issuesTable);
            styleTable(feedbackTable);
            styleTable(healthTable);
            styleTable(usersTable);
            styleTable(passesTable);
            styleTable(lostTable);

            // Progress bar renderer for route health
            healthTable.getColumnModel().getColumn(6).setCellRenderer(new DefaultTableCellRenderer() {
                @Override public Component getTableCellRendererComponent(JTable table, Object value, boolean isSelected, boolean hasFocus, int row, int col) {
                    JPanel p = new JPanel(new BorderLayout()) {
                        @Override protected void paintComponent(Graphics g) {
                            super.paintComponent(g);
                            if (value != null) {
                                Graphics2D g2 = (Graphics2D) g.create();
                                g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
                                int pct = Integer.parseInt(value.toString().replace("%", "").trim());
                                int barW = (int)((getWidth() - 20) * (pct / 100.0));
                                g2.setColor(new Color(230, 238, 245));
                                g2.fillRoundRect(10, 6, getWidth() - 20, getHeight() - 12, 6, 6);

                                Color barColor = (pct >= 80) ? SUCCESS_GREEN : (pct >= 50) ? ACCENT_AMBER : DANGER_RED;
                                g2.setColor(barColor);
                                g2.fillRoundRect(10, 6, barW, getHeight() - 12, 6, 6);

                                g2.setColor(Color.WHITE);
                                g2.setFont(new Font("Segoe UI", Font.BOLD, 10));
                                g2.drawString(pct + "%", 16, getHeight() / 2 + 4);
                                g2.dispose();
                            }
                        }
                    };
                    p.setBackground(isSelected ? table.getSelectionBackground() : Color.WHITE);
                    return p;
                }
            });

            refreshAdmin();
        }

        private JPanel buildHeader() {
            JPanel header = new JPanel(new BorderLayout());
            header.setBackground(HEADER_BG);
            header.setBorder(new EmptyBorder(10, 16, 8, 16));

            JPanel brand = new JPanel(new FlowLayout(FlowLayout.LEFT, 10, 0));
            brand.setOpaque(false);
            JLabel title = new JLabel("TRANSIT AUTHORITY CONTROL ROOM");
            title.setFont(new Font("Segoe UI", Font.BOLD, 17));
            title.setForeground(Color.WHITE);
            brand.add(title);
            header.add(brand, BorderLayout.WEST);

            JPanel right = new JPanel(new FlowLayout(FlowLayout.RIGHT, 10, 0));
            right.setOpaque(false);
            JLabel userLbl = new JLabel("<html><b>" + session.name() + "</b> (ADMINISTRATOR)</html>");
            userLbl.setFont(new Font("Segoe UI", Font.PLAIN, 12));
            userLbl.setForeground(Color.WHITE);
            right.add(userLbl);

            ModernButton logoutBtn = new ModernButton("Logout", ModernButton.SECONDARY);
            logoutBtn.setPreferredSize(new Dimension(70, 32));
            logoutBtn.addActionListener(e -> logout());
            right.add(logoutBtn);
            header.add(right, BorderLayout.EAST);

            // Tab bar
            JPanel navBar = new JPanel(new FlowLayout(FlowLayout.LEFT, 6, 6));
            navBar.setOpaque(false);

            addAdminTabButton(navBar, "Incident Dispatch & Resolution", "issues");
            addAdminTabButton(navBar, "Commuter Ratings & Analytics", "feedback");
            addAdminTabButton(navBar, "Route Reliability Health Index", "health");
            addAdminTabButton(navBar, "User Management & Permissions", "users");
            addAdminTabButton(navBar, "Issued Passes Ledger", "passes");
            addAdminTabButton(navBar, "Lost & Found Custody Board", "lost");

            JPanel wrapper = new JPanel(new BorderLayout());
            wrapper.setBackground(HEADER_BG);
            wrapper.add(header, BorderLayout.NORTH);
            wrapper.add(navBar, BorderLayout.SOUTH);
            return wrapper;
        }

        private void addAdminTabButton(JPanel nav, String text, String cardKey) {
            JButton btn = new JButton(text) {
                @Override protected void paintComponent(Graphics g) {
                    Graphics2D g2 = (Graphics2D) g.create();
                    g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
                    boolean isSelected = cardKey.equals(currentAdminTab);
                    if (isSelected) {
                        g2.setColor(PRIMARY);
                        g2.fillRoundRect(0, 0, getWidth(), getHeight(), 6, 6);
                    } else if (getModel().isRollover()) {
                        g2.setColor(new Color(255, 255, 255, 25));
                        g2.fillRoundRect(0, 0, getWidth(), getHeight(), 6, 6);
                    }
                    g2.dispose();
                    super.paintComponent(g);
                }
            };
            btn.setFont(new Font("Segoe UI", Font.BOLD, 12));
            btn.setForeground(Color.WHITE);
            btn.setBorder(new EmptyBorder(6, 12, 6, 12));
            btn.setOpaque(false);
            btn.setContentAreaFilled(false);
            btn.setFocusPainted(false);
            btn.setCursor(new Cursor(Cursor.HAND_CURSOR));

            btn.addActionListener(e -> {
                currentAdminTab = cardKey;
                ((CardLayout) contentCards.getLayout()).show(contentCards, cardKey);
                for (JButton b : tabButtons) b.repaint();
            });
            tabButtons.add(btn);
            nav.add(btn);
        }

        private JPanel buildIssuesView() {
            JPanel p = modernCard();
            p.setLayout(new BorderLayout(10, 10));
            JPanel head = new JPanel(new BorderLayout());
            head.setOpaque(false);
            head.add(heading("Live Route Incidents & Operational Dispatch", 15), BorderLayout.WEST);

            JPanel act = new JPanel(new FlowLayout(FlowLayout.RIGHT, 10, 0));
            act.setOpaque(false);
            ModernButton resolveBtn = new ModernButton("Update Status / Resolve", ModernButton.PRIMARY);
            resolveBtn.addActionListener(e -> updateIssueStatusDialog());
            act.add(resolveBtn);
            ModernButton refBtn = new ModernButton("Refresh", ModernButton.SECONDARY);
            refBtn.addActionListener(e -> refreshAdmin());
            act.add(refBtn);
            head.add(act, BorderLayout.EAST);

            p.add(head, BorderLayout.NORTH);
            p.add(modernScrollPane(issuesTable), BorderLayout.CENTER);
            return p;
        }

        private JPanel buildFeedbackView() {
            JPanel p = modernCard();
            p.setLayout(new BorderLayout(10, 10));
            JPanel head = new JPanel(new BorderLayout());
            head.setOpaque(false);
            head.add(heading("Commuter Ratings & Ride Satisfaction Feedback", 15), BorderLayout.WEST);

            ModernButton refBtn = new ModernButton("Refresh", ModernButton.SECONDARY);
            refBtn.addActionListener(e -> refreshAdmin());
            head.add(refBtn, BorderLayout.EAST);

            p.add(head, BorderLayout.NORTH);
            p.add(modernScrollPane(feedbackTable), BorderLayout.CENTER);
            return p;
        }

        private JPanel buildHealthView() {
            JPanel p = modernCard();
            p.setLayout(new BorderLayout(10, 10));
            JPanel head = new JPanel(new BorderLayout());
            head.setOpaque(false);
            head.add(heading("Smart Corridor Reliability Health Index (0-100%)", 15), BorderLayout.WEST);

            ModernButton refBtn = new ModernButton("Recalculate Health", ModernButton.SECONDARY);
            refBtn.addActionListener(e -> refreshAdmin());
            head.add(refBtn, BorderLayout.EAST);

            p.add(head, BorderLayout.NORTH);
            p.add(modernScrollPane(healthTable), BorderLayout.CENTER);
            return p;
        }

        private JPanel buildUsersView() {
            JPanel p = modernCard();
            p.setLayout(new BorderLayout(10, 10));
            JPanel head = new JPanel(new BorderLayout());
            head.setOpaque(false);
            head.add(heading("System User Control & Permissions", 15), BorderLayout.WEST);

            ModernButton togBtn = new ModernButton("Toggle Account Status", ModernButton.PRIMARY);
            togBtn.addActionListener(e -> toggleUser());
            head.add(togBtn, BorderLayout.EAST);

            p.add(head, BorderLayout.NORTH);
            p.add(modernScrollPane(usersTable), BorderLayout.CENTER);
            return p;
        }

        private JPanel buildPassesView() {
            JPanel p = modernCard();
            p.setLayout(new BorderLayout(10, 10));
            p.add(heading("Issued Digital Passes Ledger", 15), BorderLayout.NORTH);
            p.add(modernScrollPane(passesTable), BorderLayout.CENTER);
            return p;
        }

        private JPanel buildLostView() {
            JPanel p = modernCard();
            p.setLayout(new BorderLayout(10, 10));
            JPanel head = new JPanel(new BorderLayout());
            head.setOpaque(false);
            head.add(heading("Bus Network Lost & Found Custody Ledger", 15), BorderLayout.WEST);

            ModernButton claimBtn = new ModernButton("Update Property Status", ModernButton.PRIMARY);
            claimBtn.addActionListener(e -> updateLostStatusDialog());
            head.add(claimBtn, BorderLayout.EAST);

            p.add(head, BorderLayout.NORTH);
            p.add(modernScrollPane(lostTable), BorderLayout.CENTER);
            return p;
        }

        private void toggleUser() {
            int row = usersTable.getSelectedRow();
            if (row < 0) { showNotice("Selection Required", "Select a user from the table first.", ModernNoticeDialog.INFO); return; }
            try {
                database.toggleUser(Integer.parseInt(usersModel.getValueAt(row, 0).toString()));
                refreshAdmin();
            } catch (SQLException ex) { showError(ex); }
        }

        private void updateIssueStatusDialog() {
            int row = issuesTable.getSelectedRow();
            if (row < 0) { showNotice("Selection Required", "Select an incident from the table to update.", ModernNoticeDialog.INFO); return; }
            try {
                int issueId = Integer.parseInt(issuesModel.getValueAt(row, 0).toString().replace("#", ""));
                String currentStatus = issuesModel.getValueAt(row, 6).toString();
                String currentNotes = issuesModel.getValueAt(row, 8) != null ? issuesModel.getValueAt(row, 8).toString() : "";

                ModernModalDialog dialog = new ModernModalDialog(SmartBusApp.this,
                        "Update Incident Status", "Assign resolution action and broadcast updates to commuters");
                dialog.setSize(480, 360);
                dialog.setLocationRelativeTo(SmartBusApp.this);

                JPanel body = dialog.contentPanel;
                body.setLayout(new GridLayout(0, 1, 6, 6));

                JComboBox<String> statusBox = new JComboBox<>(new String[]{"REPORTED", "INVESTIGATING", "RESOLVED"});
                statusBox.setSelectedItem(currentStatus);
                JTextArea notesArea = new JTextArea(currentNotes, 3, 20);

                ModernModalDialog.styleInput(statusBox);
                ModernModalDialog.styleInput(notesArea);

                body.add(ModernModalDialog.formLabel("Incident #" + issueId + " Status:"));
                body.add(statusBox);
                body.add(ModernModalDialog.formLabel("Authority Action / Resolution Notes:"));
                body.add(new JScrollPane(notesArea));

                JPanel btnRow = new JPanel(new FlowLayout(FlowLayout.RIGHT, 10, 10));
                btnRow.setBackground(Color.WHITE);

                ModernButton cancelBtn = new ModernButton("Cancel", ModernButton.SECONDARY);
                cancelBtn.addActionListener(e -> dialog.dispose());

                ModernButton saveBtn = new ModernButton("Save Resolution", ModernButton.PRIMARY);
                saveBtn.addActionListener(e -> {
                    try {
                        database.updateIssueStatus(issueId, statusBox.getSelectedItem().toString(), notesArea.getText());
                        dialog.dispose();
                        refreshAdmin();
                        showNotice("Resolution Saved", "Incident #" + issueId + " updated to " + statusBox.getSelectedItem().toString());
                    } catch (Exception ex) { showError(ex); }
                });

                btnRow.add(cancelBtn); btnRow.add(saveBtn);
                dialog.add(btnRow, BorderLayout.SOUTH);
                dialog.setVisible(true);
            } catch (Exception ex) { showError(ex); }
        }

        private void updateLostStatusDialog() {
            int row = lostTable.getSelectedRow();
            if (row < 0) { showNotice("Selection Required", "Select a property entry from the table.", ModernNoticeDialog.INFO); return; }
            try {
                int itemId = Integer.parseInt(lostModel.getValueAt(row, 0).toString());
                String cur = lostModel.getValueAt(row, 5).toString();

                ModernModalDialog dialog = new ModernModalDialog(SmartBusApp.this,
                        "Update Property Custody Status", "Update custody state for item #" + itemId);
                dialog.setSize(440, 250);
                dialog.setLocationRelativeTo(SmartBusApp.this);

                JPanel body = dialog.contentPanel;
                body.setLayout(new GridLayout(0, 1, 6, 6));

                JComboBox<String> statusBox = new JComboBox<>(new String[]{"LOST", "FOUND", "CLAIMED"});
                statusBox.setSelectedItem(cur);
                ModernModalDialog.styleInput(statusBox);

                body.add(ModernModalDialog.formLabel("Select Custody Status for Item #" + itemId + ":"));
                body.add(statusBox);

                JPanel btnRow = new JPanel(new FlowLayout(FlowLayout.RIGHT, 10, 10));
                btnRow.setBackground(Color.WHITE);

                ModernButton cancelBtn = new ModernButton("Cancel", ModernButton.SECONDARY);
                cancelBtn.addActionListener(e -> dialog.dispose());

                ModernButton saveBtn = new ModernButton("Save Status", ModernButton.PRIMARY);
                saveBtn.addActionListener(e -> {
                    try {
                        database.updateLostStatus(itemId, statusBox.getSelectedItem().toString());
                        dialog.dispose();
                        refreshAdmin();
                        showNotice("Status Updated", "Property #" + itemId + " marked as " + statusBox.getSelectedItem().toString());
                    } catch (Exception ex) { showError(ex); }
                });

                btnRow.add(cancelBtn); btnRow.add(saveBtn);
                dialog.add(btnRow, BorderLayout.SOUTH);
                dialog.setVisible(true);
            } catch (Exception ex) { showError(ex); }
        }

        private void refreshAdmin() {
            try {
                Database.DashboardStats stats = database.stats();
                metricsRow.removeAll();
                metricsRow.add(colorMetric("Users", Integer.toString(stats.users()), new Color(232, 244, 253), PRIMARY));
                metricsRow.add(colorMetric("Active Passes", Integer.toString(stats.activePasses()), new Color(228, 248, 238), SUCCESS_GREEN));
                metricsRow.add(colorMetric("Revenue", money(stats.revenue()), new Color(254, 243, 199), ACCENT_AMBER));
                metricsRow.add(colorMetric("QR Scans", Integer.toString(stats.scans()), new Color(243, 232, 255), new Color(126, 34, 206)));
                metricsRow.add(colorMetric("Open Incidents", Integer.toString(stats.openIssues()),
                        stats.openIssues() > 0 ? new Color(254, 226, 226) : new Color(228, 248, 238),
                        stats.openIssues() > 0 ? DANGER_RED : SUCCESS_GREEN));
                metricsRow.add(colorMetric("Avg Rating", String.format(Locale.US, "%.1f ★", stats.avgRating()), new Color(255, 250, 230), GOLD));

                usersModel.setRowCount(0);
                for (Database.User user : database.users()) {
                    usersModel.addRow(new Object[]{user.id(), user.name(), user.email(), user.role(),
                            user.active() ? "Active" : "Disabled"});
                }

                passesModel.setRowCount(0);
                for (Database.Pass pass : database.allPasses()) {
                    passesModel.addRow(new Object[]{pass.code(), pass.studentName(), pass.routeName(),
                            pass.passType(), money(pass.amount()), pass.paymentMethod(),
                            pass.validUntil().format(DISPLAY_DATE), pass.status()});
                }

                issuesModel.setRowCount(0);
                for (Database.RouteIssue issue : database.allIssues()) {
                    issuesModel.addRow(new Object[]{
                        "#" + issue.id(), issue.routeName(), issue.issueType().replace('_', ' '),
                        issue.severity(), issue.stopLocation(), issue.reporterName() + " (" + issue.reporterRole() + ")",
                        issue.status(), issue.createdAt(), issue.adminNotes() == null ? "--" : issue.adminNotes()
                    });
                }

                feedbackModel.setRowCount(0);
                for (Database.Feedback fb : database.allFeedback()) {
                    feedbackModel.addRow(new Object[]{
                        "#" + fb.id(), fb.routeName(), fb.userName(), fb.category(),
                        fb.rating() + " / 5 ★", fb.comments(), fb.createdAt()
                    });
                }

                healthModel.setRowCount(0);
                for (Database.RouteHealth h : database.routeHealthReport()) {
                    healthModel.addRow(new Object[]{
                        "R-" + h.routeId(), h.routeName(),
                        h.feedbackCount() > 0 ? String.format(Locale.US, "%.1f ★", h.avgRating()) : "No ratings",
                        h.feedbackCount(), h.openIssues(), h.totalIssues(), h.healthScore() + "%"
                    });
                }

                lostModel.setRowCount(0);
                for (Database.LostFoundItem item : database.allLostFound()) {
                    lostModel.addRow(new Object[]{
                        item.id(), item.routeName(), item.itemName(), item.itemType(),
                        item.dateLost(), item.status(), item.contactInfo(), item.reporterName()
                    });
                }

                revalidate(); repaint();
            } catch (SQLException ex) { showError(ex); }
        }
    }

    // ── Metric Card Component ────────────────────────────────────────────────

    private JPanel colorMetric(String label, String value, Color bg, Color accent) {
        JPanel card = new JPanel() {
            @Override protected void paintComponent(Graphics g) {
                Graphics2D g2 = (Graphics2D) g.create();
                g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
                g2.setColor(bg);
                g2.fillRoundRect(0, 0, getWidth(), getHeight(), 8, 8);
                g2.setColor(new Color(accent.getRed(), accent.getGreen(), accent.getBlue(), 80));
                g2.setStroke(new BasicStroke(1.2f));
                g2.drawRoundRect(0, 0, getWidth() - 1, getHeight() - 1, 8, 8);
                g2.dispose();
                super.paintComponent(g);
            }
        };
        card.setOpaque(false);
        card.setLayout(new BoxLayout(card, BoxLayout.Y_AXIS));
        card.setBorder(new EmptyBorder(10, 12, 10, 12));

        JLabel lbl = new JLabel(label);
        lbl.setFont(new Font("Segoe UI", Font.PLAIN, 11));
        lbl.setForeground(TEXT_MUTED);

        JLabel val = new JLabel(value);
        val.setFont(new Font("Segoe UI", Font.BOLD, 17));
        val.setForeground(accent);

        card.add(lbl);
        card.add(Box.createVerticalStrut(3));
        card.add(val);
        return card;
    }

    private DefaultTableModel tableModel(String... columns) {
        return new DefaultTableModel(columns, 0) {
            @Override public boolean isCellEditable(int r, int c) { return false; }
        };
    }

    private String money(double value) {
        return "Rs. " + String.format(Locale.US, "%,.2f", value);
    }
}
