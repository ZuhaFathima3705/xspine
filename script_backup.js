
const STORAGE_KEY = "worktrack_data";

const defaultData = {
    clients: [
        { id: 1, name: "ABCD", contact: "Mr. X", email: "abcd@example.com" },
        { id: 2, name: "Creative Studio", contact: "Mr. Z", email: "creative@example.com" }
    ],
    users: [
        { id: 1, name: "Super Admin", username: "superadmin", password: "1234", role: "Super Admin" },
        { id: 2, name: "Admin", username: "admin", password: "1234", role: "Admin" },
        { id: 3, name: "Employee", username: "employee", password: "1234", role: "User" },
        { id: 4, name: "Mr. X", username: "mrx", password: "1234", role: "User" },
        { id: 5, name: "Mr. Y", username: "mry", password: "1234", role: "User" }
    ],
    jobs: [
        {
            id: 1,
            client: "ABCD",
            project: "New Year Social Media",
            job: "New Year Poster Creation",
            assignedBy: "Mr. X",
            assignedTo: "Mr. Y",
            assignedOn: "2026-12-29",
            deliveryDate: "2027-01-02",
            status: "Work in Progress",
            remarks: "Poster design is ongoing."
        },
        {
            id: 2,
            client: "Creative Studio",
            project: "Website Design",
            job: "Homepage Development",
            assignedBy: "Admin",
            assignedTo: "Employee",
            assignedOn: "2026-12-28",
            deliveryDate: "2027-01-05",
            status: "Not Started",
            remarks: "Waiting for initial design."
        }
    ]
};

let data = loadData();
let currentUser = null;

function loadData() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
        try {
            return JSON.parse(saved);
        } catch {
            localStorage.removeItem(STORAGE_KEY);
        }
    }
    return JSON.parse(JSON.stringify(defaultData));
}

function saveData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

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
    const parts = date.split("-");
    return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : date;
}

function login() {
    const username = document.getElementById("loginUsername").value.trim();
    const password = document.getElementById("loginPassword").value;

    const user = data.users.find(
        u => u.username === username && u.password === password
    );

    if (!user) {
        document.getElementById("loginError").textContent =
            "Invalid username or password.";
        return;
    }

    currentUser = user;
    document.getElementById("profileInitials").textContent =
    user.name.split(" ").map(word => word[0]).join("").slice(0, 2).toUpperCase();
    document.getElementById("loginPage").classList.add("hidden");
    document.getElementById("app").classList.remove("hidden");

    document.getElementById("loggedName").textContent = user.name;
    document.getElementById("loggedRole").textContent = user.role;
    document.getElementById("sideUser").textContent =
        `${user.name} (${user.role})`;

    applyPermissions();
    renderAll();
    showPage("dashboard");
}

function logout() {
    currentUser = null;
    document.getElementById("app").classList.add("hidden");
    document.getElementById("loginPage").classList.remove("hidden");
    document.getElementById("loginUsername").value = "";
    document.getElementById("loginPassword").value = "";
    document.getElementById("loginError").textContent = "";
}

function isSuperAdmin() {
    return currentUser?.role === "Super Admin";
}

function canManageWork() {
    return currentUser?.role === "Super Admin" ||
           currentUser?.role === "Admin";
}

function applyPermissions() {
    document.getElementById("users").classList.toggle("hidden", !isSuperAdmin());
    document.getElementById("addUserButton").classList.toggle("hidden", !isSuperAdmin());
    document.getElementById("addClientButton").classList.toggle("hidden", !canManageWork());
    document.getElementById("addJobButton").classList.toggle("hidden", !canManageWork());

    document.querySelectorAll(".sidebar nav button").forEach(button => {
        if (button.textContent.includes("Users")) {
            button.classList.toggle("hidden", !isSuperAdmin());
        }
    });
}


function showPage(page) {

    if (page === "users" && !isSuperAdmin()) return;

    // Hide all pages
    document.querySelectorAll(".page").forEach(section => {
        section.classList.add("hidden");
    });

    // Display selected page
    document.getElementById(page).classList.remove("hidden");

    // Update page heading
    const titles = {
        dashboard: "Dashboard",
        clients: "Client Management",
        projects: "Project Management",
        jobs: "Job Management",
        users: "Users & Roles"
    };

    document.getElementById("pageTitle").textContent = titles[page];

    // Refresh page content
    renderAll();
}


function renderAll() {
    renderDashboard();
    renderClients();
    renderProjects();
    renderJobs();
    renderUsers();
}

// DASHBOARD

function visibleJobs() {
    if (canManageWork()) return data.jobs;
    return data.jobs.filter(job => job.assignedTo === currentUser.name);
}

function renderDashboard() {
    const jobs = visibleJobs();
    const today = new Date().toISOString().slice(0, 10);

    document.getElementById("totalClients").textContent = data.clients.length;

    const projectNames = new Set(jobs.map(job =>
        `${job.client}|${job.project}`
    ));

    document.getElementById("totalProjects").textContent = projectNames.size;
    document.getElementById("totalJobs").textContent = jobs.length;

    document.getElementById("progressJobs").textContent =
        jobs.filter(j => j.status === "Work in Progress").length;

    document.getElementById("completedJobs").textContent =
        jobs.filter(j => ["Completed", "Approved"].includes(j.status)).length;

    document.getElementById("overdueJobs").textContent =
        jobs.filter(j =>
            j.deliveryDate < today &&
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
        `).join("") || `<tr><td colspan="7">No jobs available.</td></tr>`;
}

// CLIENT MANAGEMENT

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

document.getElementById("clientForm").addEventListener("submit", event => {
    event.preventDefault();
    if (!canManageWork()) return;

    const id = Number(document.getElementById("clientId").value);
    const name = document.getElementById("clientName").value.trim();
    const contact = document.getElementById("clientContact").value.trim();
    const email = document.getElementById("clientEmail").value.trim();

    if (data.clients.some(c =>
        c.name.toLowerCase() === name.toLowerCase() && c.id !== id
    )) {
        alert("This client already exists.");
        return;
    }

    if (id) {
        const client = data.clients.find(c => c.id === id);
        const oldName = client.name;

        client.name = name;
        client.contact = contact;
        client.email = email;

        data.jobs.forEach(job => {
            if (job.client === oldName) job.client = name;
        });
    } else {
        data.clients.push({
            id: Date.now(),
            name,
            contact,
            email
        });
    }

    saveData();
    closeModal("clientModal");
    renderAll();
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
        `).join("") || `<tr><td colspan="5">No clients added.</td></tr>`;
}

function deleteClient(id) {
    if (!canManageWork()) return;

    const client = data.clients.find(c => c.id === id);
    if (!client) return;

    if (data.jobs.some(j => j.client === client.name)) {
        alert("This client has jobs. Delete or reassign those jobs first.");
        return;
    }

    if (confirm("Are you sure you want to delete this client?")) {
        data.clients = data.clients.filter(c => c.id !== id);
        saveData();
        renderAll();
    }
}

// PROJECT MANAGEMENT

function renderProjects() {
    const groups = {};

    visibleJobs().forEach(job => {
        const key = `${job.client}|||${job.project}`;
        if (!groups[key]) {
            groups[key] = {
                client: job.client,
                project: job.project,
                jobs: []
            };
        }
        groups[key].jobs.push(job);
    });

    document.getElementById("projectContainer").innerHTML =
        Object.values(groups).map(group => `
            <div class="project-card">
                <h3>${escapeHTML(group.project)}</h3>
                <p><strong>Client:</strong> ${escapeHTML(group.client)}</p>
                <p><strong>Total Jobs:</strong> ${group.jobs.length}</p>
                <p><strong>Completed:</strong>
                    ${group.jobs.filter(j =>
                        ["Completed", "Approved"].includes(j.status)
                    ).length}
                </p>
                <button onclick="filterProjectJobs(
                    ${JSON.stringify(group.client)},
                    ${JSON.stringify(group.project)}
                )">View Jobs</button>
            </div>
        `).join("") || "<p>No projects available.</p>";
}

function filterProjectJobs(client, project) {
    showPage("jobs");
    document.getElementById("jobSearch").value = "";
    document.getElementById("statusFilter").value = "";
    renderJobs();

    const rows = document.querySelectorAll("#jobsTable tr");
    rows.forEach(row => {
        const matches = row.dataset.client === client &&
                        row.dataset.project === project;
        row.classList.toggle("hidden", !matches);
    });
}

// JOB MANAGEMENT

function updateJobDropdowns() {
    const clientSelect = document.getElementById("jobClient");
    const bySelect = document.getElementById("assignedBy");
    const toSelect = document.getElementById("assignedTo");

    const oldClient = clientSelect.value;
    const oldBy = bySelect.value;
    const oldTo = toSelect.value;

    clientSelect.innerHTML = data.clients.map(c =>
        `<option value="${escapeHTML(c.name)}">${escapeHTML(c.name)}</option>`
    ).join("");

    bySelect.innerHTML = data.users.map(u =>
        `<option value="${escapeHTML(u.name)}">${escapeHTML(u.name)}</option>`
    ).join("");

    toSelect.innerHTML = data.users.map(u =>
        `<option value="${escapeHTML(u.name)}">${escapeHTML(u.name)}</option>`
    ).join("");

    if (data.clients.some(c => c.name === oldClient)) clientSelect.value = oldClient;
    if (data.users.some(u => u.name === oldBy)) bySelect.value = oldBy;
    if (data.users.some(u => u.name === oldTo)) toSelect.value = oldTo;

    if (currentUser) {
        if (data.users.some(u => u.name === currentUser.name)) {
            bySelect.value = currentUser.name;
        }
    }
}

function openJobModal(id = null) {
    if (!canManageWork()) return;

    if (!data.clients.length || !data.users.length) {
        alert("Add at least one client and one user before creating a job.");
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
        document.getElementById("jobClient").value = job.client;
        document.getElementById("projectName").value = job.project;
        document.getElementById("jobName").value = job.job;
        document.getElementById("assignedBy").value = job.assignedBy;
        document.getElementById("assignedTo").value = job.assignedTo;
        document.getElementById("assignedOn").value = job.assignedOn;
        document.getElementById("deliveryDate").value = job.deliveryDate;
        document.getElementById("jobStatus").value = job.status;
        document.getElementById("jobRemarks").value = job.remarks;
    } else {
        document.getElementById("jobModalTitle").textContent = "Add Job";
    }

    document.getElementById("jobModal").classList.remove("hidden");
}

document.getElementById("jobForm").addEventListener("submit", event => {
    event.preventDefault();
    if (!canManageWork()) return;

    const id = Number(document.getElementById("jobId").value);
    const assignedOn = document.getElementById("assignedOn").value;
    const deliveryDate = document.getElementById("deliveryDate").value;

    if (deliveryDate < assignedOn) {
        alert("Delivery date cannot be earlier than the assigned date.");
        return;
    }

    const jobData = {
        client: document.getElementById("jobClient").value,
        project: document.getElementById("projectName").value.trim(),
        job: document.getElementById("jobName").value.trim(),
        assignedBy: document.getElementById("assignedBy").value,
        assignedTo: document.getElementById("assignedTo").value,
        assignedOn,
        deliveryDate,
        status: document.getElementById("jobStatus").value,
        remarks: document.getElementById("jobRemarks").value.trim()
    };

    if (id) {
        const existing = data.jobs.find(j => j.id === id);
        if (existing) Object.assign(existing, jobData);
    } else {
        data.jobs.push({
            id: Date.now(),
            ...jobData
        });
    }

    saveData();
    closeModal("jobModal");
    renderAll();
});

function statusBadge(status) {
    let className = "pending";

    if (status === "Completed" || status === "Approved") className = "completed";
    else if (status === "Work in Progress") className = "progress";
    else if (status === "Shared with Client") className = "shared";
    else if (status === "Correction Required") className = "correction";

    return `<span class="status ${className}">${escapeHTML(status)}</span>`;
}

function renderJobs() {
    const search = document.getElementById("jobSearch").value.toLowerCase();
    const filter = document.getElementById("statusFilter").value;
    const today = new Date().toISOString().slice(0, 10);

    const jobs = visibleJobs().filter(job => {
        const combined = [
            job.client, job.project, job.job,
            job.assignedBy, job.assignedTo, job.remarks
        ].join(" ").toLowerCase();

        return combined.includes(search) &&
               (!filter || job.status === filter);
    });

    document.getElementById("jobsTable").innerHTML =
        jobs.map((job, index) => {
            const overdue = job.deliveryDate < today &&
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
                <tr data-client="${escapeHTML(job.client)}"
                    data-project="${escapeHTML(job.project)}">
                    <td>${index + 1}</td>
                    <td>${escapeHTML(job.client)}</td>
                    <td>${escapeHTML(job.project)}</td>
                    <td>${escapeHTML(job.job)}</td>
                    <td>${escapeHTML(job.assignedBy)}</td>
                    <td>${escapeHTML(job.assignedTo)}</td>
                    <td>${formatDate(job.assignedOn)}</td>
                    <td>
                        ${formatDate(job.deliveryDate)}
                        ${overdue ? '<br><span class="status overdue">Overdue</span>' : ""}
                    </td>
                    <td>${statusBadge(job.status)}</td>
                    <td>${escapeHTML(job.remarks)}</td>
                    <td>${actions}</td>
                </tr>
            `;
        }).join("") || `<tr><td colspan="11">No jobs found.</td></tr>`;
}

function deleteJob(id) {
    if (!canManageWork()) return;

    if (confirm("Are you sure you want to delete this job?")) {
        data.jobs = data.jobs.filter(j => j.id !== id);
        saveData();
        renderAll();
    }
}

function updateOwnJob(id) {
    const job = data.jobs.find(j =>
        j.id === id && j.assignedTo === currentUser.name
    );

    if (!job) return;

    const status = prompt(
        "Enter new status:\nNot Started\nWork in Progress\nCompleted\nShared with Client\nCorrection Required\nApproved",
        job.status
    );

    if (status === null) return;

    const validStatuses = [
        "Not Started",
        "Work in Progress",
        "Completed",
        "Shared with Client",
        "Correction Required",
        "Approved"
    ];

    if (!validStatuses.includes(status)) {
        alert("Please enter one of the listed status options exactly.");
        return;
    }

    const remarks = prompt("Enter remarks:", job.remarks);
    if (remarks === null) return;

    job.status = status;
    job.remarks = remarks.trim();

    saveData();
    renderAll();
}

// USER MANAGEMENT - SUPER ADMIN ONLY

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
        document.getElementById("userPassword").value = user.password;
        document.getElementById("userRole").value = user.role;
    } else {
        document.getElementById("userModalTitle").textContent = "Add User";
    }

    document.getElementById("userModal").classList.remove("hidden");
}

document.getElementById("userForm").addEventListener("submit", event => {
    event.preventDefault();
    if (!isSuperAdmin()) return;

    const id = Number(document.getElementById("userId").value);
    const name = document.getElementById("userName").value.trim();
    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("userPassword").value;
    const role = document.getElementById("userRole").value;

    if (data.users.some(u =>
        u.username.toLowerCase() === username.toLowerCase() && u.id !== id
    )) {
        alert("Username already exists.");
        return;
    }

    if (id) {
        const user = data.users.find(u => u.id === id);
        if (!user) return;

        const oldName = user.name;
        user.name = name;
        user.username = username;
        user.password = password;
        user.role = role;

        data.jobs.forEach(job => {
            if (job.assignedTo === oldName) job.assignedTo = name;
            if (job.assignedBy === oldName) job.assignedBy = name;
        });

        if (currentUser.id === id) {
            currentUser = user;
            document.getElementById("loggedName").textContent = user.name;
            document.getElementById("loggedRole").textContent = user.role;
            document.getElementById("sideUser").textContent =
                `${user.name} (${user.role})`;
        }
    } else {
        data.users.push({
            id: Date.now(),
            name,
            username,
            password,
            role
        });
    }

    saveData();
    closeModal("userModal");
    applyPermissions();
    renderAll();
});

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
        `).join("");
}

function deleteUser(id) {
    if (!isSuperAdmin()) return;

    const user = data.users.find(u => u.id === id);
    if (!user) return;

    if (data.jobs.some(j => j.assignedTo === user.name)) {
        alert("This employee has assigned jobs. Reassign those jobs first.");
        return;
    }

    if (confirm("Delete this user?")) {
        data.users = data.users.filter(u => u.id !== id);
        saveData();
        renderAll();
    }
}

// MODAL HELPERS

function closeModal(id) {
    document.getElementById(id).classList.add("hidden");
}

// INITIAL SETUP

saveData();

// LIGHT AND DARK MODE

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

// SHOW CURRENT DATE

function displayCurrentDate() {
    const today = new Date();

    document.getElementById("currentDate").textContent =
        today.toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
}

initializeTheme();
displayCurrentDate();
