# Portfolio Website

A modern, full-featured portfolio website with user authentication, admin dashboard, and dynamic content management.

## Features

- **User Authentication**: Secure login/logout system with role-based access control
- **Admin Dashboard**: Comprehensive admin panel for managing portfolio content
- **Project Showcase**: Dynamic project display with CRUD operations
- **Contact Form**: Functional contact form with email notifications
- **Portfolio Management**: Edit and update portfolio content dynamically
- **Responsive UI**: Fully responsive design that works on all devices
- **Modern Animations**: Beautiful animations and transitions throughout

## Tech Stack

- **Frontend**: HTML5, CSS3, JavaScript, Bootstrap 5
- **Backend**: Node.js, Express.js
- **Database**: SQLite (better-sqlite3)
- **Authentication**: bcryptjs, express-session
- **Email**: Nodemailer (optional)
- **File Upload**: Multer

## Installation

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Configure Environment Variables**
   
   Copy `.env.example` to `.env` and configure:
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` file with your settings:
   ```
   PORT=3000
   SESSION_SECRET=your-secret-key-change-in-production
   
   # Optional: For email functionality
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_USER=your-email@gmail.com
   SMTP_PASS=your-app-password
   ```

3. **Start the Server**
   ```bash
   npm start
   ```
   
   For development with auto-reload:
   ```bash
   npm run dev
   ```

4. **Access the Application**
   - Portfolio: http://localhost:3000
   - Admin Dashboard: http://localhost:3000/admin

## Default Admin Credentials

- **Username**: admin
- **Password**: admin123
- **Email**: admin@portfolio.com

⚠️ **Important**: Change the default admin password after first login!

## Usage

### Admin Dashboard Features

1. **Dashboard Overview**: View statistics for projects, messages, and users
2. **Project Management**: 
   - Add new projects with images
   - Edit existing projects
   - Delete projects
   - Mark projects as featured
3. **Message Management**: View and manage contact form submissions
4. **Content Management**: Edit portfolio sections (About, Skills, Contact)

### Adding Projects

1. Login to admin dashboard
2. Navigate to Projects section
3. Click "Add Project" button
4. Fill in project details:
   - Title
   - Description
   - Project image (optional)
   - Project URL
   - GitHub URL
   - Technologies (comma-separated)
   - Featured project toggle
5. Click "Save Project"

### Contact Form

The contact form:
- Saves messages to the database
- Sends email notifications (if SMTP is configured)
- Displays success/error notifications to users

## Email Configuration (Optional)

To enable email notifications:

1. For Gmail users:
   - Enable 2-Factor Authentication
   - Generate an App Password: https://support.google.com/accounts/answer/185833
   - Use the App Password in `.env` file

2. For other email providers:
   - Configure SMTP settings in `.env` file
   - Use your provider's SMTP host, port, and credentials

If email is not configured, messages will still be saved to the database and can be viewed in the admin dashboard.

## File Structure

```
my-Portfolio/
├── server.js              # Express server and API routes
├── admin.html             # Admin dashboard UI
├── admin.js               # Admin dashboard JavaScript
├── index.html             # Main portfolio page
├── script.js              # Frontend JavaScript
├── style.css              # Styles
├── package.json           # Dependencies
├── .env                   # Environment variables
├── .env.example           # Environment variables template
├── portfolio.db           # SQLite database (auto-created)
└── uploads/               # Uploaded project images (auto-created)
```

## Database Schema

The application uses SQLite with the following tables:

- **users**: User authentication and roles
- **projects**: Project information and metadata
- **portfolio_content**: Dynamic portfolio content
- **contact_messages**: Contact form submissions

## Security Features

- Password hashing with bcryptjs
- Session-based authentication
- Role-based access control (admin/user)
- CSRF protection
- SQL injection prevention (prepared statements)
- File upload validation

## Responsive Design

The portfolio is fully responsive and works on:
- Desktop computers
- Tablets
- Mobile devices

## Customization

### Styling
- Edit `style.css` to customize colors, fonts, and animations
- CSS variables are defined in `:root` for easy theming

### Content
- Use the admin dashboard to edit portfolio content dynamically
- Or edit HTML directly in `index.html` for static content

### Features
- Add new API routes in `server.js`
- Extend admin dashboard in `admin.html` and `admin.js`
- Add frontend functionality in `script.js`

## Troubleshooting

### Port Already in Use
If port 3000 is already in use, change the PORT in `.env` file.

### Database Issues
If you encounter database issues, delete `portfolio.db` and restart the server. A new database will be created automatically.

### Email Not Working
- Check SMTP credentials in `.env`
- Verify your email provider's SMTP settings
- Check if 2-Factor Authentication is enabled (for Gmail)
- Ensure App Password is used instead of regular password

### Images Not Uploading
- Ensure the `uploads/` directory has write permissions
- Check file size limits in server configuration
- Verify image format is supported

## Development

### Adding New Features

1. **Backend**: Add routes in `server.js`
2. **Frontend**: Add functions in `script.js`
3. **Admin**: Add UI components in `admin.html`
4. **Styles**: Add CSS in `style.css`

### Testing

Test the application thoroughly:
- User authentication flow
- Project CRUD operations
- Contact form submission
- Admin dashboard functionality
- Responsive design on different devices

## Deployment

### Deploy to Vercel/Netlify

1. Build the application
2. Deploy backend separately (e.g., Railway, Render)
3. Update API URLs in frontend
4. Configure environment variables

### Deploy to VPS

1. Install Node.js on server
2. Clone repository
3. Install dependencies
4. Configure environment variables
5. Start server with PM2 or similar
6. Set up reverse proxy (nginx)
7. Configure SSL certificate

## License

This project is open source and available for personal and commercial use.

## Support

For issues and questions, please contact the developer.

## Credits

- Built by Saurabh Vijaykumar Yadav
- Technologies: Node.js, Express, SQLite, Bootstrap 5
