const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const multer = require('multer');
const nodemailer = require('nodemailer');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Initialize SQLite database
const db = new sqlite3.Database('portfolio.db', (err) => {
    if (err) {
        console.error('Error opening database:', err);
    } else {
        console.log('Connected to SQLite database');
        initializeDatabase();
    }
});

// Create tables
function initializeDatabase() {
    db.serialize(() => {
        db.run(`
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT UNIQUE NOT NULL,
                email TEXT UNIQUE NOT NULL,
                password TEXT NOT NULL,
                role TEXT DEFAULT 'user',
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `);

        db.run(`
            CREATE TABLE IF NOT EXISTS projects (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                description TEXT,
                image_url TEXT,
                project_url TEXT,
                github_url TEXT,
                technologies TEXT,
                featured INTEGER DEFAULT 0,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `);

        db.run(`
            CREATE TABLE IF NOT EXISTS portfolio_content (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                section TEXT NOT NULL,
                content TEXT,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `);

        db.run(`
            CREATE TABLE IF NOT EXISTS contact_messages (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT NOT NULL,
                subject TEXT,
                message TEXT NOT NULL,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // Create default admin user if not exists
        db.get('SELECT COUNT(*) as count FROM users WHERE role = ?', ['admin'], (err, row) => {
            if (err) {
                console.error('Error checking admin user:', err);
            } else if (row.count === 0) {
                const hashedPassword = bcrypt.hashSync('admin123', 10);
                db.run('INSERT INTO users (username, email, password, role) VALUES (?, ?, ?, ?)',
                    ['admin', 'admin@portfolio.com', hashedPassword, 'admin'],
                    (err) => {
                        if (err) {
                            console.error('Error creating admin user:', err);
                        } else {
                            console.log('Default admin user created: admin / admin123');
                        }
                    }
                );
            }
        });
    });
}

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname)));
app.use(session({
    secret: process.env.SESSION_SECRET || 'your-secret-key-change-this',
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false, maxAge: 24 * 60 * 60 * 1000 } // 24 hours
}));

// Configure multer for file uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const uploadDir = path.join(__dirname, 'uploads');
        if (!require('fs').existsSync(uploadDir)) {
            require('fs').mkdirSync(uploadDir);
        }
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + '-' + file.originalname);
    }
});

const upload = multer({ storage: storage });

// Email configuration
const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: process.env.SMTP_PORT || 587,
    secure: false,
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
    }
});

// Middleware to check if user is authenticated
const requireAuth = (req, res, next) => {
    if (req.session.userId) {
        next();
    } else {
        res.status(401).json({ error: 'Unauthorized' });
    }
};

// Middleware to check if user is admin
const requireAdmin = (req, res, next) => {
    if (req.session.userId && req.session.role === 'admin') {
        next();
    } else {
        res.status(403).json({ error: 'Forbidden' });
    }
};

// Auth Routes
app.post('/api/register', async (req, res) => {
    try {
        const { username, email, password } = req.body;
        
        if (!username || !email || !password) {
            return res.status(400).json({ error: 'All fields are required' });
        }

        const hashedPassword = bcrypt.hashSync(password, 10);
        
        db.run('INSERT INTO users (username, email, password) VALUES (?, ?, ?)',
            [username, email, hashedPassword],
            function(err) {
                if (err) {
                    if (err.message.includes('UNIQUE constraint')) {
                        res.status(400).json({ error: 'Username or email already exists' });
                    } else {
                        res.status(500).json({ error: 'Internal server error' });
                    }
                } else {
                    res.status(201).json({ message: 'User registered successfully' });
                }
            }
        );
    } catch (error) {
        res.status(500).json({ error: 'Internal server error' });
    }
});

app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    
    db.get('SELECT * FROM users WHERE username = ? OR email = ?', [username, username], (err, user) => {
        if (err) {
            res.status(500).json({ error: 'Internal server error' });
        } else if (user && bcrypt.compareSync(password, user.password)) {
            req.session.userId = user.id;
            req.session.username = user.username;
            req.session.role = user.role;
            res.json({ 
                message: 'Login successful', 
                user: { id: user.id, username: user.username, role: user.role }
            });
        } else {
            res.status(401).json({ error: 'Invalid credentials' });
        }
    });
});

app.post('/api/logout', (req, res) => {
    req.session.destroy();
    res.json({ message: 'Logout successful' });
});

app.get('/api/me', requireAuth, (req, res) => {
    db.get('SELECT id, username, email, role FROM users WHERE id = ?', [req.session.userId], (err, user) => {
        if (err) {
            res.status(500).json({ error: 'Internal server error' });
        } else if (user) {
            res.json(user);
        } else {
            res.status(404).json({ error: 'User not found' });
        }
    });
});

// Project Routes
app.get('/api/projects', (req, res) => {
    db.all('SELECT * FROM projects ORDER BY featured DESC, created_at DESC', (err, projects) => {
        if (err) {
            res.status(500).json({ error: 'Internal server error' });
        } else {
            res.json(projects);
        }
    });
});

app.get('/api/projects/:id', (req, res) => {
    db.get('SELECT * FROM projects WHERE id = ?', [req.params.id], (err, project) => {
        if (err) {
            res.status(500).json({ error: 'Internal server error' });
        } else if (project) {
            res.json(project);
        } else {
            res.status(404).json({ error: 'Project not found' });
        }
    });
});

app.post('/api/projects', requireAdmin, upload.single('image'), (req, res) => {
    const { title, description, project_url, github_url, technologies, featured } = req.body;
    const image_url = req.file ? `/uploads/${req.file.filename}` : null;
    
    db.run(`
        INSERT INTO projects (title, description, image_url, project_url, github_url, technologies, featured)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [title, description, image_url, project_url, github_url, technologies, featured ? 1 : 0],
    function(err) {
        if (err) {
            res.status(500).json({ error: 'Internal server error' });
        } else {
            res.status(201).json({ id: this.lastID, message: 'Project created successfully' });
        }
    });
});

app.put('/api/projects/:id', requireAdmin, upload.single('image'), (req, res) => {
    const { title, description, project_url, github_url, technologies, featured } = req.body;
    const image_url = req.file ? `/uploads/${req.file.filename}` : req.body.existing_image;
    
    db.run(`
        UPDATE projects 
        SET title = ?, description = ?, image_url = ?, project_url = ?, github_url = ?, technologies = ?, featured = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
    `, [title, description, image_url, project_url, github_url, technologies, featured ? 1 : 0, req.params.id],
    function(err) {
        if (err) {
            res.status(500).json({ error: 'Internal server error' });
        } else {
            res.json({ message: 'Project updated successfully' });
        }
    });
});

app.delete('/api/projects/:id', requireAdmin, (req, res) => {
    db.run('DELETE FROM projects WHERE id = ?', [req.params.id], function(err) {
        if (err) {
            res.status(500).json({ error: 'Internal server error' });
        } else {
            res.json({ message: 'Project deleted successfully' });
        }
    });
});

// Portfolio Content Routes
app.get('/api/content/:section', (req, res) => {
    db.get('SELECT content FROM portfolio_content WHERE section = ?', [req.params.section], (err, content) => {
        if (err) {
            res.status(500).json({ error: 'Internal server error' });
        } else {
            res.json(content || { content: '' });
        }
    });
});

app.put('/api/content/:section', requireAdmin, (req, res) => {
    const { content } = req.body;
    
    db.get('SELECT id FROM portfolio_content WHERE section = ?', [req.params.section], (err, existing) => {
        if (err) {
            res.status(500).json({ error: 'Internal server error' });
        } else if (existing) {
            db.run('UPDATE portfolio_content SET content = ?, updated_at = CURRENT_TIMESTAMP WHERE section = ?',
                [content, req.params.section],
                function(err) {
                    if (err) {
                        res.status(500).json({ error: 'Internal server error' });
                    } else {
                        res.json({ message: 'Content updated successfully' });
                    }
                }
            );
        } else {
            db.run('INSERT INTO portfolio_content (section, content) VALUES (?, ?)',
                [req.params.section, content],
                function(err) {
                    if (err) {
                        res.status(500).json({ error: 'Internal server error' });
                    } else {
                        res.json({ message: 'Content updated successfully' });
                    }
                }
            );
        }
    });
});

// Contact Form Route
app.post('/api/contact', async (req, res) => {
    const { name, email, subject, message } = req.body;
    
    if (!name || !email || !message) {
        return res.status(400).json({ error: 'Name, email, and message are required' });
    }
    
    // Save to database
    db.run('INSERT INTO contact_messages (name, email, subject, message) VALUES (?, ?, ?, ?)',
        [name, email, subject, message],
        async function(err) {
            if (err) {
                res.status(500).json({ error: 'Internal server error' });
                return;
            }
            
            // Send email notification
            try {
                if (process.env.SMTP_USER && process.env.SMTP_PASS) {
                    await transporter.sendMail({
                        from: process.env.SMTP_USER,
                        to: 'saurabh.vksyadav@gmail.com',
                        subject: `Portfolio Contact: ${subject || 'New Message'}`,
                        html: `
                            <h3>New Contact Message</h3>
                            <p><strong>Name:</strong> ${name}</p>
                            <p><strong>Email:</strong> ${email}</p>
                            <p><strong>Subject:</strong> ${subject || 'N/A'}</p>
                            <p><strong>Message:</strong></p>
                            <p>${message}</p>
                        `
                    });
                }
            } catch (emailError) {
                console.error('Email sending failed:', emailError);
            }
            
            res.json({ message: 'Message sent successfully' });
        }
    );
});

// Admin Routes
app.get('/api/admin/messages', requireAdmin, (req, res) => {
    db.all('SELECT * FROM contact_messages ORDER BY created_at DESC', (err, messages) => {
        if (err) {
            res.status(500).json({ error: 'Internal server error' });
        } else {
            res.json(messages);
        }
    });
});

app.get('/api/admin/stats', requireAdmin, (req, res) => {
    db.get('SELECT COUNT(*) as count FROM projects', (err, projectCount) => {
        if (err) {
            res.status(500).json({ error: 'Internal server error' });
            return;
        }
        
        db.get('SELECT COUNT(*) as count FROM contact_messages', (err, messageCount) => {
            if (err) {
                res.status(500).json({ error: 'Internal server error' });
                return;
            }
            
            db.get('SELECT COUNT(*) as count FROM users', (err, userCount) => {
                if (err) {
                    res.status(500).json({ error: 'Internal server error' });
                    return;
                }
                
                res.json({
                    projects: projectCount.count,
                    messages: messageCount.count,
                    users: userCount.count
                });
            });
        });
    });
});

// Serve the main HTML file
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Serve admin dashboard
app.get('/admin', (req, res) => {
    res.sendFile(path.join(__dirname, 'admin.html'));
});

// Start server
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log(`Admin dashboard: http://localhost:${PORT}/admin`);
});
