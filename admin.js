// Check authentication on page load
document.addEventListener('DOMContentLoaded', () => {
    checkAuth();
    setupEventListeners();
});

// Check if user is authenticated
async function checkAuth() {
    try {
        const response = await fetch('/api/me');
        if (response.ok) {
            const user = await response.json();
            if (user.role === 'admin') {
                showDashboard(user);
            } else {
                showLogin();
            }
        } else {
            showLogin();
        }
    } catch (error) {
        showLogin();
    }
}

// Show login section
function showLogin() {
    document.getElementById('loginSection').style.display = 'flex';
    document.getElementById('adminDashboard').style.display = 'none';
}

// Show admin dashboard
function showDashboard(user) {
    document.getElementById('loginSection').style.display = 'none';
    document.getElementById('adminDashboard').style.display = 'block';
    document.getElementById('adminUsername').textContent = user.username;
    loadStats();
    loadProjects();
    loadMessages();
    loadContent();
}

// Setup event listeners
function setupEventListeners() {
    // Login form
    document.getElementById('loginForm').addEventListener('submit', handleLogin);
    
    // Logout button
    document.getElementById('logoutBtn').addEventListener('click', handleLogout);
    
    // Sidebar navigation
    document.querySelectorAll('.sidebar-link').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const section = link.dataset.section;
            showSection(section);
            
            // Update active state
            document.querySelectorAll('.sidebar-link').forEach(l => l.classList.remove('active'));
            link.classList.add('active');
        });
    });
    
    // Project modal
    document.getElementById('projectModal').addEventListener('show.bs.modal', () => {
        document.getElementById('projectForm').reset();
        document.getElementById('projectId').value = '';
        document.getElementById('existingImage').value = '';
        document.getElementById('projectModalTitle').textContent = 'Add New Project';
    });
}

// Handle login
async function handleLogin(e) {
    e.preventDefault();
    const username = document.getElementById('loginUsername').value;
    const password = document.getElementById('loginPassword').value;
    
    try {
        const response = await fetch('/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showDashboard(data.user);
        } else {
            showNotification(data.error, 'error');
        }
    } catch (error) {
        showNotification('Login failed. Please try again.', 'error');
    }
}

// Handle logout
async function handleLogout() {
    try {
        await fetch('/api/logout', { method: 'POST' });
        showLogin();
    } catch (error) {
        showNotification('Logout failed', 'error');
    }
}

// Show specific section
function showSection(section) {
    document.querySelectorAll('.content-section').forEach(s => s.style.display = 'none');
    document.getElementById(`${section}Section`).style.display = 'block';
}

// Load statistics
async function loadStats() {
    try {
        const response = await fetch('/api/admin/stats');
        const stats = await response.json();
        
        document.getElementById('projectCount').textContent = stats.projects;
        document.getElementById('messageCount').textContent = stats.messages;
        document.getElementById('userCount').textContent = stats.users;
    } catch (error) {
        console.error('Failed to load stats:', error);
    }
}

// Load projects
async function loadProjects() {
    try {
        const response = await fetch('/api/projects');
        const projects = await response.json();
        
        const tbody = document.getElementById('projectsTable');
        tbody.innerHTML = '';
        
        projects.forEach(project => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>
                    ${project.image_url 
                        ? `<img src="${project.image_url}" class="project-image-preview" alt="${project.title}">` 
                        : '<span class="text-white-50">No image</span>'}
                </td>
                <td>${project.title}</td>
                <td>${project.technologies || '-'}</td>
                <td>
                    ${project.featured 
                        ? '<span class="featured-badge"><i class="fas fa-star"></i> Featured</span>' 
                        : '<span class="text-white-50">No</span>'}
                </td>
                <td>
                    <button class="btn btn-edit-custom btn-sm" onclick="editProject(${project.id})">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-danger-custom btn-sm" onclick="deleteProject(${project.id})">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            `;
            tbody.appendChild(row);
        });
    } catch (error) {
        console.error('Failed to load projects:', error);
    }
}

// Load messages
async function loadMessages() {
    try {
        const response = await fetch('/api/admin/messages');
        const messages = await response.json();
        
        const tbody = document.getElementById('messagesTable');
        tbody.innerHTML = '';
        
        messages.forEach(message => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${message.name}</td>
                <td>${message.email}</td>
                <td>${message.subject || '-'}</td>
                <td>${new Date(message.created_at).toLocaleDateString()}</td>
                <td>
                    <button class="btn btn-edit-custom btn-sm" onclick="viewMessage(${message.id})">
                        <i class="fas fa-eye"></i>
                    </button>
                </td>
            `;
            tbody.appendChild(row);
        });
    } catch (error) {
        console.error('Failed to load messages:', error);
    }
}

// Load content
async function loadContent() {
    try {
        const sections = ['about', 'skills', 'contact'];
        
        for (const section of sections) {
            const response = await fetch(`/api/content/${section}`);
            const data = await response.json();
            document.getElementById(`${section}Textarea`).value = data.content || '';
        }
    } catch (error) {
        console.error('Failed to load content:', error);
    }
}

// Save project
async function saveProject() {
    const projectId = document.getElementById('projectId').value;
    const formData = new FormData();
    
    formData.append('title', document.getElementById('projectTitle').value);
    formData.append('description', document.getElementById('projectDescription').value);
    formData.append('project_url', document.getElementById('projectUrl').value);
    formData.append('github_url', document.getElementById('githubUrl').value);
    formData.append('technologies', document.getElementById('technologies').value);
    formData.append('featured', document.getElementById('featuredProject').checked);
    formData.append('existing_image', document.getElementById('existingImage').value);
    
    const imageInput = document.getElementById('projectImage');
    if (imageInput.files[0]) {
        formData.append('image', imageInput.files[0]);
    }
    
    try {
        const url = projectId ? `/api/projects/${projectId}` : '/api/projects';
        const method = projectId ? 'PUT' : 'POST';
        
        const response = await fetch(url, {
            method: method,
            body: formData
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showNotification(data.message, 'success');
            bootstrap.Modal.getInstance(document.getElementById('projectModal')).hide();
            loadProjects();
            loadStats();
        } else {
            showNotification(data.error, 'error');
        }
    } catch (error) {
        showNotification('Failed to save project', 'error');
    }
}

// Edit project
async function editProject(id) {
    try {
        const response = await fetch(`/api/projects/${id}`);
        const project = await response.json();
        
        document.getElementById('projectId').value = project.id;
        document.getElementById('projectTitle').value = project.title;
        document.getElementById('projectDescription').value = project.description;
        document.getElementById('projectUrl').value = project.project_url || '';
        document.getElementById('githubUrl').value = project.github_url || '';
        document.getElementById('technologies').value = project.technologies || '';
        document.getElementById('featuredProject').checked = project.featured === 1;
        document.getElementById('existingImage').value = project.image_url || '';
        document.getElementById('projectModalTitle').textContent = 'Edit Project';
        
        const modal = new bootstrap.Modal(document.getElementById('projectModal'));
        modal.show();
    } catch (error) {
        showNotification('Failed to load project', 'error');
    }
}

// Delete project
async function deleteProject(id) {
    if (!confirm('Are you sure you want to delete this project?')) return;
    
    try {
        const response = await fetch(`/api/projects/${id}`, { method: 'DELETE' });
        const data = await response.json();
        
        if (response.ok) {
            showNotification(data.message, 'success');
            loadProjects();
            loadStats();
        } else {
            showNotification(data.error, 'error');
        }
    } catch (error) {
        showNotification('Failed to delete project', 'error');
    }
}

// View message
async function viewMessage(id) {
    try {
        const response = await fetch('/api/admin/messages');
        const messages = await response.json();
        const message = messages.find(m => m.id === id);
        
        if (message) {
            document.getElementById('messageDetails').innerHTML = `
                <div class="mb-3">
                    <strong class="text-white">Name:</strong>
                    <p class="text-white-50 mb-2">${message.name}</p>
                </div>
                <div class="mb-3">
                    <strong class="text-white">Email:</strong>
                    <p class="text-white-50 mb-2">${message.email}</p>
                </div>
                <div class="mb-3">
                    <strong class="text-white">Subject:</strong>
                    <p class="text-white-50 mb-2">${message.subject || 'N/A'}</p>
                </div>
                <div class="mb-3">
                    <strong class="text-white">Message:</strong>
                    <p class="text-white-50 mb-2">${message.message}</p>
                </div>
                <div class="mb-3">
                    <strong class="text-white">Date:</strong>
                    <p class="text-white-50 mb-2">${new Date(message.created_at).toLocaleString()}</p>
                </div>
            `;
            
            const modal = new bootstrap.Modal(document.getElementById('messageModal'));
            modal.show();
        }
    } catch (error) {
        showNotification('Failed to load message', 'error');
    }
}

// Save content
async function saveContent(section) {
    const content = document.getElementById(`${section}Textarea`).value;
    
    try {
        const response = await fetch(`/api/content/${section}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ content })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showNotification(data.message, 'success');
        } else {
            showNotification(data.error, 'error');
        }
    } catch (error) {
        showNotification('Failed to save content', 'error');
    }
}

// Show notification
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `alert alert-${type === 'error' ? 'danger' : type === 'success' ? 'success' : 'info'}`;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        z-index: 10000;
        min-width: 300px;
        animation: slideIn 0.3s ease;
    `;
    notification.textContent = message;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Add animation styles
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);
