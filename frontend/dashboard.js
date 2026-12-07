
const API_URL = "https://trelluwork.onrender.com";

// Get JWT token
const token = localStorage.getItem("token");

// HTML elements
const usernameElement = document.getElementById("username");
const avatarElement = document.getElementById("avatar");

const organizationList = document.getElementById("organizationList");
const organizationCount = document.getElementById("organizationCount");

const createOrgButton = document.getElementById("createOrgButton");
const organizationForm = document.getElementById("organizationForm");

const cancelOrgButton = document.getElementById("cancelOrgButton");
const saveOrgButton = document.getElementById("saveOrgButton");

const logoutButton = document.getElementById("logoutButton");
const message = document.getElementById("message");


// ------------------------------------------------
// 1. DISPLAY MESSAGE
// ------------------------------------------------

function showMessage(text, type) {

    message.textContent = text;
    message.className = type;

}


// ------------------------------------------------
// 2. AUTHENTICATION
// ------------------------------------------------

async function checkAuthentication() {

    if (!token) {

        window.location.href = "index.html";
        return false;

    }

    try {

        const response = await fetch(`${API_URL}/me`, {

            method: "GET",

            headers: {
                "Authorization": `Bearer ${token}`
            }

        });

        const data = await response.json();

        if (!response.ok) {

            throw new Error("Authentication failed");

        }

        const user = data.user || data;

        usernameElement.textContent = user.username || "User";

        avatarElement.textContent =
            (user.username || "U").charAt(0).toUpperCase();

        return true;

    }

    catch(error) {

        localStorage.removeItem("token");

        window.location.href = "index.html";

        return false;

    }

}


// ------------------------------------------------
// 3. GET ORGANIZATIONS
// ------------------------------------------------

async function loadOrganizations() {

    try {

        organizationList.innerHTML =
            '<p class="loading">Loading organizations...</p>';

        const response = await fetch(`${API_URL}/organizations`, {

            method: "GET",

            headers: {
                "Authorization": `Bearer ${token}`
            }

        });

        const data = await response.json();

        if (!response.ok) {

            throw new Error(data.message || "Could not load organizations");

        }

        // Handle either an array or an object containing organizations
        const organizations = Array.isArray(data)
            ? data
            : data.organizations || [];

        organizationCount.textContent = organizations.length;

        organizationList.innerHTML = "";

        if (organizations.length === 0) {

            organizationList.innerHTML =
                '<p class="empty-message">You have not created or joined any organizations yet.</p>';

            return;

        }

        organizations.forEach(function(org) {

            const card = document.createElement("div");

            card.className = "org-card";

            const title = document.createElement("h3");
            title.textContent = org.name;

            const description = document.createElement("p");
            description.textContent =
                org.description || "No description provided.";

            const role = document.createElement("span");
            role.className = "org-role";
            role.textContent = org.role || "Organization";

            card.appendChild(title);
            card.appendChild(description);
            card.appendChild(role);

            // Save selected organization ID for the next page
            card.addEventListener("click", function() {

                localStorage.setItem("selectedOrgId", org.id);

                window.location.href = "organization.html";

            });

            organizationList.appendChild(card);

        });

    }

    catch(error) {

        organizationList.innerHTML = "";

        showMessage(error.message, "error");

    }

}


// ------------------------------------------------
// 4. SHOW CREATE ORGANIZATION FORM
// ------------------------------------------------

createOrgButton.addEventListener("click", function() {

    organizationForm.classList.remove("hidden");

    document.getElementById("orgName").focus();

});


// ------------------------------------------------
// 5. CANCEL ORGANIZATION FORM
// ------------------------------------------------

cancelOrgButton.addEventListener("click", function() {

    organizationForm.classList.add("hidden");

    organizationForm.reset();

});


// ------------------------------------------------
// 6. CREATE ORGANIZATION API
// ------------------------------------------------

organizationForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    const name = document.getElementById("orgName").value.trim();

    const description =
        document.getElementById("orgDescription").value.trim();

    if (!name) {

        showMessage("Organization name is required.", "error");
        return;

    }

    saveOrgButton.disabled = true;
    saveOrgButton.textContent = "Creating...";

    try {

        const response = await fetch(`${API_URL}/organizations`, {

            method: "POST",

            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },

            body: JSON.stringify({
                name: name,
                description: description
            })

        });

        const data = await response.json();

        if (!response.ok) {

            throw new Error(data.message || "Organization creation failed");

        }

        showMessage("Organization created successfully!", "success");

        organizationForm.reset();
        organizationForm.classList.add("hidden");

        // Refresh organization list
        await loadOrganizations();

    }

    catch(error) {

        showMessage(error.message, "error");

    }

    finally {

        saveOrgButton.disabled = false;
        saveOrgButton.textContent = "Create";

    }

});


// ------------------------------------------------
// 7. LOGOUT
// ------------------------------------------------

logoutButton.addEventListener("click", function() {

    localStorage.removeItem("token");
    localStorage.removeItem("selectedOrgId");

    window.location.href = "index.html";

});


// ------------------------------------------------
// 8. INITIALIZE DASHBOARD
// ------------------------------------------------

async function initializeDashboard() {

    const authenticated = await checkAuthentication();

    if (authenticated) {

        await loadOrganizations();

    }

}

initializeDashboard();
