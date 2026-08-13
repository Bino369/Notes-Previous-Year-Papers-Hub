// Notes & Previous Year Papers Hub - Common Frontend Logic

// Helper function to check if user is logged in and render navigation bar
async function checkAuthentication() {
    try {
        const response = await fetch('/api/auth/me', { credentials: 'same-origin' });
        const data = await response.json();

        const currentPath = window.location.pathname;
        const isAuthPage = currentPath.endsWith('login.html');

        if (data.loggedIn) {
            // User is logged in
            if (isAuthPage) {
                // If logged-in user visits login page, redirect to home page
                window.location.href = '/index.html';
                return;
            }
            renderNavbar(data.user);
            return data.user;
        } else {
            // User is not logged in
            if (!isAuthPage) {
                // If guest tries to access protected pages, redirect to login page
                window.location.href = '/login.html';
                return null;
            }
        }
    } catch (err) {
        console.error('Auth verification error:', err);
    }
}

// Function to dynamically render the navigation bar based on auth state
function renderNavbar(user) {
    const navbarEl = document.getElementById('main-navbar');
    if (!navbarEl) return;

    const currentPath = window.location.pathname;
    
    // Check active tab class helper
    const activeClass = (path) => {
        if (path === '/index.html' && (currentPath === '/' || currentPath.endsWith('index.html'))) return 'active';
        return currentPath.endsWith(path) ? 'active' : '';
    };

    navbarEl.innerHTML = `
        <div class="nav-brand">
            <span>NotesHub</span>
        </div>
        <ul class="nav-links">
            <li><a href="/index.html" class="${activeClass('/index.html')}">Dashboard</a></li>
            <li><a href="/browse.html" class="${activeClass('/browse.html')}">Browse Files</a></li>
            <li><a href="/upload.html" class="${activeClass('/upload.html')}">Upload Document</a></li>
        </ul>
        <div class="nav-user">
            <span>Welcome, <strong>${escapeHTML(user.name)}</strong></span>
            <button onclick="handleLogout()" class="btn-logout">Logout</button>
        </div>
    `;
}

// Global logout handler
async function handleLogout() {
    try {
        const response = await fetch('/api/auth/logout', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'same-origin'
        });

        const data = await response.json();
        if (response.ok) {
            // Clear session redirect
            window.location.href = '/login.html';
        } else {
            alert(data.error || 'Failed to logout.');
        }
    } catch (err) {
        console.error('Logout error:', err);
        alert('An error occurred during logout.');
    }
}

// HTML Escaping Utility for XSS protection
function escapeHTML(str) {
    if (!str) return '';
    return str.replace(/[&<>'"]/g, 
        tag => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            "'": '&#39;',
            '"': '&quot;'
        }[tag] || tag)
    );
}

// Format date helper for displaying upload dates nicely
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// Initialize auth check when script loads
document.addEventListener('DOMContentLoaded', () => {
    checkAuthentication();
});
