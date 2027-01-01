
/* ==========================================
   WORKTRACK - FRONTEND / BACKEND CONNECTION
   Frontend: HTML, CSS, JavaScript
   Backend: Python Flask
   Database: MySQL
========================================== */

const API_URL = "https://xspine.onrender.com";

let data = {
    clients: [],
    users: [],
    projects: [],
    jobs: []
};

let currentUser = null;

// ==========================================
// API CONNECTION
// ==========================================

async function apiRequest(endpoint, options = {}) {
    const response = await fetch(`${API_URL}/api${endpoint}`, {
        ...options,
        credentials: "include",
        headers: {
            "Content-Type": "application/json",
            ...(options.headers || {})
        }
    });

    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(result.message || `Request failed: ${response.status}`);
    }

    return result;
}

function showError(error) {
    console.error(error);
    alert(error.message || "Something went wrong. Please try again.");
}

// ==========================================
// DATA LOADING
// ==========================================

async function loadAllData() {
    const [clients, projects, jobs, users] = await Promise.all([
        apiRequest("/clients"),
        apiRequest("/projects"),
        apiRequest("/jobs"),
        apiRequest("/users")
    ]);

    data.clients = clients.map(c => ({
        id: c.client_id,
        name: c.client_name,
        contact: c.contact_person || "",
        email: c.email || ""
    }));

    data.projects = projects.map(p => ({
        id: p.project_id,
        name: p.project_name,
        clientId: p.client_id,
        client: p.client_name
    }));

    data.users = users.map(u => ({
        id: u.user_id,
        name: u.full_name,
        username: u.username,
        role: u.role
    }));

    data.jobs = jobs.map(j => ({
        id: j.job_id,
        projectId: j.project_id,
        project: j.project_name,
        client: j.client_name,
        job: j.job_name,
        assignedBy: j.assigned_by_name || "",
        assignedById: j.assigned_by,
        assignedTo: j.assigned_to_name || "",
        assignedToId: j.assigned_to,
        assignedOn: j.assigned_on,
        deliveryDate: j.delivery_date,
        status: j.status,
        remarks: j.remarks || ""
    }));

    renderAll();
}

// ==========================================
// LOGIN
// ==========================================

async function login() {
    const username = document.getElementById("loginUsername").value.trim();
    const password = document.getElementById("loginPassword").value;

    const errorElement = document.getElementById("loginError");
    errorElement.textContent = "";

    if (!username || !password) {
        errorElement.textContent = "Enter username and password.";
        return;
    }

    try {
        const result = await apiRequest("/login", {
            method: "POST",
            body: JSON.stringify({ username, password })
        });

        currentUser = {
            id: result.user.user_id,
            name: result.user.full_name,
            username: result.user.username,
            role: result.user.role
        };

        await loadAllData();

        document.getElementById("profileInitials").textContent =
            currentUser.name.split(" ")
                .map(word => word[0])
                .join("")
                .slice(0, 2)
                .toUpperCase();

        document.getElementById("loggedName").textContent = currentUser.name;
        document.getElementById("loggedRole").textContent = currentUser.role;
        document.getElementById("sideUser").textContent =
            `${currentUser.name} (${currentUser.role})`;

        document.getElementById("loginPage").classList.add("hidden");
        document.getElementById("app").classList.remove("hidden");

        applyPermissions();
        showPage("dashboard");

    } catch (error) {
        errorElement.textContent = error.message;
    }
}

// ==========================================
// LOGOUT
// ==========================================

async function logout() {
    try {
        await apiRequest("/logout", { method: "POST" });
    } catch (error) {
        console.error(error);
    }

    currentUser = null;

    document.getElementById("app").classList.add("hidden");
    document.getElementById("loginPage").classList.remove("hidden");
    document.getElementById("loginUsername").value = "";
    document.getElementById("loginPassword").value = "";
    document.getElementById("loginError").textContent = "";
}

// ==========================================
// ROLE PERMISSIONS
// ==========================================

function isSuperAdmin() {
    return currentUser?.role === "Super Admin";
}

function canManageWork() {
    return currentUser?.role === "Super Admin" ||
           currentUser?.role === "Admin";
}

function applyPermissions() {
    document.getElementById("users").classList.toggle(
        "hidden", !isSuperAdmin()
    );

    document.getElementById("addUserButton").classList.toggle(
        "hidden", !isSuperAdmin()
    );

    document.getElementById("addClientButton").classList.toggle(
        "hidden", !canManageWork()
    );

    document.getElementById("addJobButton").classList.toggle(
        "hidden", !canManageWork()
    );

    document.querySelectorAll(".sidebar nav button").forEach(button => {
        if (button.textContent.includes("Users")) {
            button.classList.toggle("hidden", !isSuperAdmin());
        }
    });
}

// ==========================================
// PAGE NAVIGATION
// ==========================================

function showPage(page) {
    if (page === "users" && !isSuperAdmin()) return;

    document.querySelectorAll(".page").forEach(section => {
        section.classList.add("hidden");
    });

    document.getElementById(page).classList.remove("hidden");

    const titles = {
        dashboard: "Dashboard",
        clients: "Client Management",
        projects: "Project Management",
        jobs: "Job Management",
        users: "Users & Roles"
    };

    document.getElementById("pageTitle").textContent = titles[page];

    renderAll();
}

// ==========================================
// COMMON FUNCTIONS
// ==========================================

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

function formatDate(date) {
    if (!date) return "-";

    const value = String(date).slice(0, 10);
    const parts = value.split("-");

    return parts.length === 3
        ? `${parts[2]}/${parts[1]}/${parts[0]}`
        : value;
}

function visibleJobs() {
    if (canManageWork()) return data.jobs;

    return data.jobs.filter(job =>
        Number(job.assignedToId) === Number(currentUser.id)
    );
}

function renderAll() {
    renderDashboard();
    renderClients();
    renderProjects();
    renderJobs();
    renderUsers();
}

// ==========================================
// DASHBOARD
// ==========================================

function renderDashboard() {
    const jobs = visibleJobs();
    const today = new Date().toISOString().slice(0, 10);

    document.getElementById("totalClients").textContent =
        data.clients.length;

    const projectIds = new Set(jobs.map(job => job.projectId));

    document.getElementById("totalProjects").textContent =
        canManageWork() ? data.projects.length : projectIds.size;

    document.getElementById("totalJobs").textContent = jobs.length;

    document.getElementById("progressJobs").textContent =
        jobs.filter(j => j.status === "Work in Progress").length;

    document.getElementById("completedJobs").textContent =
        jobs.filter(j => ["Completed", "Approved"].includes(j.status)).length;

    document.getElementById("overdueJobs").textContent =
        jobs.filter(j =>
            String(j.deliveryDate).slice(0, 10) < today &&
            !["Completed", "Approved"].includes(j.status)
        ).length;

    document.getElementById("recentJobsTable").innerHTML =
        jobs.slice().reverse().slice(0, 8).map((job, index) => `
            <tr>
                <td>${index + 1}</td>
                <td>${escapeHTML(job.client)}</td>
                <td>${escapeHTML(job.project)}</td>
                <td>${escapeHTML(job.job)}</td>
                <td>${escapeHTML(job.assignedTo)}</td>
                <td>${formatDate(job.deliveryDate)}</td>
                <td>${statusBadge(job.status)}</td>
            </tr>
        `).join("") ||
        `<tr><td colspan="7">No jobs available.</td></tr>`;
}

// ==========================================
// CLIENT MANAGEMENT
// ==========================================

function openClientModal(id = null) {
    if (!canManageWork()) return;

    document.getElementById("clientForm").reset();
    document.getElementById("clientId").value = "";

    if (id !== null) {
        const client = data.clients.find(c => c.id === id);
        if (!client) return;

        document.getElementById("clientModalTitle").textContent = "Edit Client";
        document.getElementById("clientId").value = client.id;
        document.getElementById("clientName").value = client.name;
        document.getElementById("clientContact").value = client.contact;
        document.getElementById("clientEmail").value = client.email;
    } else {
        document.getElementById("clientModalTitle").textContent = "Add Client";
    }

    document.getElementById("clientModal").classList.remove("hidden");
}

document.getElementById("clientForm").addEventListener("submit", async event => {
    event.preventDefault();

    if (!canManageWork()) return;

    const id = Number(document.getElementById("clientId").value);

    const clientData = {
        client_name: document.getElementById("clientName").value.trim(),
        contact_person: document.getElementById("clientContact").value.trim(),
        email: document.getElementById("clientEmail").value.trim()
    };

    if (!clientData.client_name) {
        alert("Enter a client name.");
        return;
    }

    try {
        if (id) {
            await apiRequest(`/clients/${id}`, {
                method: "PUT",
                body: JSON.stringify(clientData)
            });
        } else {
            await apiRequest("/clients", {
                method: "POST",
                body: JSON.stringify(clientData)
            });
        }

        await loadAllData();
        closeModal("clientModal");

        alert(id ? "Client updated successfully." : "Client added successfully.");

    } catch (error) {
        showError(error);
    }
});

function renderClients() {
    document.getElementById("clientsTable").innerHTML =
        data.clients.map((client, index) => `
            <tr>
                <td>${index + 1}</td>
                <td>${escapeHTML(client.name)}</td>
                <td>${escapeHTML(client.contact)}</td>
                <td>${escapeHTML(client.email)}</td>
                <td>
                    ${canManageWork() ? `
                        <button class="action-btn edit-btn"
                            onclick="openClientModal(${client.id})">Edit</button>

                        <button class="action-btn delete-btn"
                            onclick="deleteClient(${client.id})">Delete</button>
                    ` : "-"}
                </td>
            </tr>
        `).join("") ||
        `<tr><td colspan="5">No clients added.</td></tr>`;
}

async function deleteClient(id) {
    if (!canManageWork()) return;

    if (!confirm("Are you sure you want to delete this client?")) return;

    try {
        await apiRequest(`/clients/${id}`, { method: "DELETE" });
        await loadAllData();
        alert("Client deleted successfully.");
    } catch (error) {
        showError(error);
    }
}

// ==========================================
// PROJECT MANAGEMENT
// ==========================================

function renderProjects() {
    const projectsToShow = canManageWork()
        ? data.projects
        : data.projects.filter(project =>
            visibleJobs().some(job =>
                Number(job.projectId) === Number(project.id)
            )
        );

    document.getElementById("projectContainer").innerHTML =
        projectsToShow.map(project => {
            const projectJobs = visibleJobs().filter(job =>
                Number(job.projectId) === Number(project.id)
            );

            return `
                <div class="project-card">
                    <h3>${escapeHTML(project.name)}</h3>

                    <p><strong>Client:</strong>
                        ${escapeHTML(project.client)}</p>

                    <p><strong>Total Jobs:</strong>
                        ${projectJobs.length}</p>

                    <p><strong>Completed:</strong>
                        ${projectJobs.filter(j =>
                            ["Completed", "Approved"].includes(j.status)
                        ).length}</p>

                    <button onclick="filterProjectJobs(${project.id})">
                        View Jobs
                    </button>
                </div>
            `;
        }).join("") || "<p>No projects available.</p>";
}

function filterProjectJobs(projectId) {
    showPage("jobs");

    document.getElementById("jobSearch").value = "";
    document.getElementById("statusFilter").value = "";

    renderJobs();

    document.querySelectorAll("#jobsTable tr").forEach(row => {
        row.classList.toggle(
            "hidden",
            Number(row.dataset.projectId) !== Number(projectId)
        );
    });
}

// ==========================================
// PROJECT CREATION
// ==========================================

async function findOrCreateProject(clientId, projectName) {
    let project = data.projects.find(p =>
        Number(p.clientId) === Number(clientId) &&
        p.name.toLowerCase() === projectName.toLowerCase()
    );

    if (project) return project.id;

    const result = await apiRequest("/projects", {
        method: "POST",
        body: JSON.stringify({
            client_id: Number(clientId),
            project_name: projectName
        })
    });

    await loadAllData();

    const createdProject = data.projects.find(p =>
        Number(p.clientId) === Number(clientId) &&
        p.name.toLowerCase() === projectName.toLowerCase()
    );

    if (createdProject) return createdProject.id;

    return result.project_id;
}

// ==========================================
// JOB DROPDOWNS
// ==========================================

function updateJobDropdowns() {
    const clientSelect = document.getElementById("jobClient");
    const bySelect = document.getElementById("assignedBy");
    const toSelect = document.getElementById("assignedTo");

    const oldClient = clientSelect.value;
    const oldTo = toSelect.value;

    clientSelect.innerHTML = data.clients.map(c => `
        <option value="${c.id}">${escapeHTML(c.name)}</option>
    `).join("");

    bySelect.innerHTML = `
        <option value="${currentUser.id}">
            ${escapeHTML(currentUser.name)}
        </option>
    `;

    bySelect.disabled = true;

    toSelect.innerHTML = data.users
        .filter(u => u.role === "User")
        .map(u => `
            <option value="${u.id}">${escapeHTML(u.name)}</option>
        `).join("");

    if (data.clients.some(c => String(c.id) === oldClient)) {
        clientSelect.value = oldClient;
    }

    if (data.users.some(u => String(u.id) === oldTo)) {
        toSelect.value = oldTo;
    }
}

// ==========================================
// JOB MODAL
// ==========================================

function openJobModal(id = null) {
    if (!canManageWork()) return;

    if (!data.clients.length || !data.users.length) {
        alert("Add at least one client and one User before creating a job.");
        return;
    }

    document.getElementById("jobForm").reset();
    document.getElementById("jobId").value = "";

    updateJobDropdowns();

    const today = new Date().toISOString().slice(0, 10);

    document.getElementById("assignedOn").value = today;
    document.getElementById("deliveryDate").value = today;

    if (id !== null) {
        const job = data.jobs.find(j => j.id === id);
        if (!job) return;

        document.getElementById("jobModalTitle").textContent = "Edit Job";
        document.getElementById("jobId").value = job.id;
        document.getElementById("jobClient").value = job.clientId;
        document.getElementById("projectName").value = job.project;
        document.getElementById("jobName").value = job.job;
        document.getElementById("assignedTo").value = job.assignedToId;
        document.getElementById("assignedOn").value =
            String(job.assignedOn).slice(0, 10);
        document.getElementById("deliveryDate").value =
            String(job.deliveryDate).slice(0, 10);
        document.getElementById("jobStatus").value = job.status;
        document.getElementById("jobRemarks").value = job.remarks;
    } else {
        document.getElementById("jobModalTitle").textContent = "Add Job";
    }

    document.getElementById("jobModal").classList.remove("hidden");
}

// ==========================================
// ADD / EDIT JOB
// ==========================================

document.getElementById("jobForm").addEventListener("submit", async event => {
    event.preventDefault();

    if (!canManageWork()) return;

    const id = Number(document.getElementById("jobId").value);

    const clientId = Number(document.getElementById("jobClient").value);
    const projectName = document.getElementById("projectName").value.trim();
    const assignedOn = document.getElementById("assignedOn").value;
    const deliveryDate = document.getElementById("deliveryDate").value;

    if (!projectName) {
        alert("Enter a project name.");
        return;
    }

    if (deliveryDate < assignedOn) {
        alert("Delivery date cannot be earlier than the assigned date.");
        return;
    }

    const jobName = document.getElementById("jobName").value.trim();

    if (!jobName) {
        alert("Enter a job name.");
        return;
    }

    try {
        const projectId = await findOrCreateProject(clientId, projectName);

        const jobData = {
            project_id: Number(projectId),
            job_name: jobName,
            assigned_to: Number(document.getElementById("assignedTo").value),
            assigned_on: assignedOn,
            delivery_date: deliveryDate,
            status: document.getElementById("jobStatus").value,
            remarks: document.getElementById("jobRemarks").value.trim()
        };

        if (id) {
            await apiRequest(`/jobs/${id}`, {
                method: "PUT",
                body: JSON.stringify(jobData)
            });
        } else {
            await apiRequest("/jobs", {
                method: "POST",
                body: JSON.stringify(jobData)
            });
        }

        await loadAllData();
        closeModal("jobModal");

        alert(id ? "Job updated successfully." : "Job added successfully.");

    } catch (error) {
        showError(error);
    }
});

// ==========================================
// JOB STATUS BADGE
// ==========================================

function statusBadge(status) {
    let className = "pending";

    if (status === "Completed" || status === "Approved") {
        className = "completed";
    } else if (status === "Work in Progress") {
        className = "progress";
    } else if (status === "Shared with Client") {
        className = "shared";
    } else if (status === "Correction Required") {
        className = "correction";
    }

    return `<span class="status ${className}">
        ${escapeHTML(status)}
    </span>`;
}

// ==========================================
// DISPLAY JOBS
// ==========================================

function renderJobs() {
    const search = document.getElementById("jobSearch").value.toLowerCase();
    const filter = document.getElementById("statusFilter").value;

    const today = new Date().toISOString().slice(0, 10);

    const jobs = visibleJobs().filter(job => {
        const combined = [
            job.client,
            job.project,
            job.job,
            job.assignedBy,
            job.assignedTo,
            job.remarks
        ].join(" ").toLowerCase();

        return combined.includes(search) &&
               (!filter || job.status === filter);
    });

    document.getElementById("jobsTable").innerHTML =
        jobs.map((job, index) => {
            const overdue =
                String(job.deliveryDate).slice(0, 10) < today &&
                !["Completed", "Approved"].includes(job.status);

            let actions = "-";

            if (canManageWork()) {
                actions = `
                    <button class="action-btn edit-btn"
                        onclick="openJobModal(${job.id})">Edit</button>

                    <button class="action-btn delete-btn"
                        onclick="deleteJob(${job.id})">Delete</button>
                `;
            } else {
                actions = `
                    <button class="action-btn edit-btn"
                        onclick="updateOwnJob(${job.id})">Update</button>
                `;
            }

            return `
                <tr data-client-id="${job.clientId}"
                    data-project-id="${job.projectId}">

                    <td>${index + 1}</td>
                    <td>${escapeHTML(job.client)}</td>
                    <td>${escapeHTML(job.project)}</td>
                    <td>${escapeHTML(job.job)}</td>
                    <td>${escapeHTML(job.assignedBy)}</td>
                    <td>${escapeHTML(job.assignedTo)}</td>
                    <td>${formatDate(job.assignedOn)}</td>

                    <td>
                        ${formatDate(job.deliveryDate)}
                        ${overdue
                            ? '<br><span class="status overdue">Overdue</span>'
                            : ""}
                    </td>

                    <td>${statusBadge(job.status)}</td>
                    <td>${escapeHTML(job.remarks)}</td>
                    <td>${actions}</td>
                </tr>
            `;
        }).join("") ||
        `<tr><td colspan="11">No jobs found.</td></tr>`;
}

// ==========================================
// DELETE JOB
// ==========================================

async function deleteJob(id) {
    if (!canManageWork()) return;

    if (!confirm("Are you sure you want to delete this job?")) return;

    try {
        await apiRequest(`/jobs/${id}`, { method: "DELETE" });
        await loadAllData();
        alert("Job deleted successfully.");
    } catch (error) {
        showError(error);
    }
}

// ==========================================
// USER STATUS UPDATE
// ==========================================

function updateOwnJob(id) {
    alert(
        "Employee status updates are not currently supported by the backend API. " +
        "Please contact your Admin to update this job."
    );
}

// ==========================================
// USER MANAGEMENT
// ==========================================

function openUserModal(id = null) {
    if (!isSuperAdmin()) return;

    document.getElementById("userForm").reset();
    document.getElementById("userId").value = "";

    if (id !== null) {
        const user = data.users.find(u => u.id === id);
        if (!user) return;

        document.getElementById("userModalTitle").textContent = "Edit User";
        document.getElementById("userId").value = user.id;
        document.getElementById("userName").value = user.name;
        document.getElementById("username").value = user.username;

        // Password is not retrieved from the database.
        document.getElementById("userPassword").value = "";

        document.getElementById("userPassword").placeholder =
            "Leave blank to keep current password";

        document.getElementById("userRole").value = user.role;
    } else {
        document.getElementById("userModalTitle").textContent = "Add User";
        document.getElementById("userPassword").placeholder =
            "Enter password";
    }

    document.getElementById("userModal").classList.remove("hidden");
}

// ==========================================
// ADD / EDIT USER
// ==========================================

document.getElementById("userForm").addEventListener("submit", async event => {
    event.preventDefault();

    if (!isSuperAdmin()) return;

    const id = Number(document.getElementById("userId").value);

    const userData = {
        full_name: document.getElementById("userName").value.trim(),
        username: document.getElementById("username").value.trim(),
        password: document.getElementById("userPassword").value,
        role: document.getElementById("userRole").value
    };

    if (!userData.full_name || !userData.username || !userData.role) {
        alert("Please complete all required fields.");
        return;
    }

    if (!id && !userData.password) {
        alert("Enter a password for the new user.");
        return;
    }

    try {
        if (id) {
            await apiRequest(`/users/${id}`, {
                method: "PUT",
                body: JSON.stringify(userData)
            });
        } else {
            await apiRequest("/users", {
                method: "POST",
                body: JSON.stringify(userData)
            });
        }

        await loadAllData();
        closeModal("userModal");
        alert(id ? "User updated successfully." : "User added successfully.");

    } catch (error) {
        showError(error);
    }
});

// ==========================================
// DISPLAY USERS
// ==========================================

function renderUsers() {
    if (!isSuperAdmin()) return;

    document.getElementById("usersTable").innerHTML =
        data.users.map((user, index) => `
            <tr>
                <td>${index + 1}</td>
                <td>${escapeHTML(user.name)}</td>
                <td>${escapeHTML(user.username)}</td>
                <td>${escapeHTML(user.role)}</td>
                <td>
                    <button class="action-btn edit-btn"
                        onclick="openUserModal(${user.id})">Edit</button>

                    ${user.id !== currentUser.id ? `
                        <button class="action-btn delete-btn"
                            onclick="deleteUser(${user.id})">Delete</button>
                    ` : ""}
                </td>
            </tr>
        `).join("") ||
        `<tr><td colspan="5">No users available.</td></tr>`;
}

// ==========================================
// DELETE USER
// ==========================================

async function deleteUser(id) {
    if (!isSuperAdmin()) return;

    if (!confirm("Are you sure you want to delete this user?")) return;

    try {
        await apiRequest(`/users/${id}`, { method: "DELETE" });
        await loadAllData();
        alert("User deleted successfully.");
    } catch (error) {
        showError(error);
    }
}

// ==========================================
// MODAL HELPERS
// ==========================================

function closeModal(id) {
    document.getElementById(id).classList.add("hidden");
}

// ==========================================
// LIGHT / DARK MODE
// ==========================================

function toggleTheme() {
    const currentTheme = document.body.dataset.theme || "light";

    const newTheme = currentTheme === "light" ? "dark" : "light";

    document.body.dataset.theme = newTheme;

    localStorage.setItem("worktrack_theme", newTheme);

    updateThemeButton();
}

function updateThemeButton() {
    const theme = document.body.dataset.theme || "light";

    document.getElementById("themeButton").textContent =
        theme === "light" ? "☾ Dark Mode" : "☀ Light Mode";
}

function initializeTheme() {
    const savedTheme = localStorage.getItem("worktrack_theme") || "light";

    document.body.dataset.theme = savedTheme;

    updateThemeButton();
}

// ==========================================
// CURRENT DATE
// ==========================================

function displayCurrentDate() {
    const today = new Date();

    document.getElementById("currentDate").textContent =
        today.toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
}

// ==========================================
// SEARCH AND FILTER EVENTS
// ==========================================

document.getElementById("jobSearch").addEventListener("input", renderJobs);

document.getElementById("statusFilter").addEventListener("change", renderJobs);

// ==========================================
// INITIAL SETUP
// ==========================================

initializeTheme();
displayCurrentDate();
