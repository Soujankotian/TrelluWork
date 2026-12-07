
const API_URL = "https://trelluwork.onrender.com";

const token = localStorage.getItem("token");
const orgId = localStorage.getItem("selectedOrgId");

// HTML Elements
const orgName = document.getElementById("orgName");
const orgDescription = document.getElementById("orgDescription");

const username = document.getElementById("username");
const avatar = document.getElementById("avatar");

const boardList = document.getElementById("boardList");
const boardCount = document.getElementById("boardCount");

const message = document.getElementById("message");

const boardForm = document.getElementById("boardForm");
const createBoardButton = document.getElementById("createBoardButton");
const createBoardForm = document.getElementById("createBoardForm");

const cancelButton = document.getElementById("cancelButton");
const saveBoardButton = document.getElementById("saveBoardButton");

const logoutButton = document.getElementById("logoutButton");

// Display messages
function showMessage(text, type) {
    message.textContent = text;
    message.className = type;
}

function clearMessage() {
    message.textContent = "";
    message.className = "";
}

// Check authentication
async function checkAuthentication() {

    if (!token || !orgId) {
        window.location.href = "index.html";
        return false;
    }

    try {

        const response = await fetch(`${API_URL}/me`, {
            method: "GET",
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error("Authentication failed");
        }

        const user = data.user || data;

        username.textContent = user.username || "User";

        avatar.textContent =
            (user.username || "U").charAt(0).toUpperCase();

        return true;

    } catch (error) {

        localStorage.removeItem("token");
        window.location.href = "index.html";

        return false;
    }
}

// Load organization details
async function loadOrganization() {

    try {

        const response = await fetch(`${API_URL}/organizations`, {
            method: "GET",
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.message || "Could not load organizations"
            );
        }

        const organizations = Array.isArray(data)
            ? data
            : data.organizations || [];

        const organization = organizations.find(function(org) {
            return String(org.id) === String(orgId);
        });

        if (!organization) {
            throw new Error("Organization not found");
        }

        orgName.textContent = organization.name;

        orgDescription.textContent =
            organization.description || "No description provided.";

    } catch (error) {

        showMessage(error.message, "error");
    }
}

// Load boards
async function loadBoards() {

    try {

        boardList.innerHTML =
            '<p class="loading">Loading boards...</p>';

        const response = await fetch(
            `${API_URL}/organizations/${orgId}/boards`,
            {
                method: "GET",
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.message || "Could not load boards"
            );
        }

        const boards = Array.isArray(data)
            ? data
            : data.boards || [];

        boardList.innerHTML = "";

        boardCount.textContent =
            `${boards.length} ${boards.length === 1 ? "Board" : "Boards"}`;

        if (boards.length === 0) {

            boardList.innerHTML = `
                <p class="empty-message">
                    No boards yet. Create your first board!
                </p>
            `;

            return;
        }

        boards.forEach(function(board) {

            // Create card
            const card = document.createElement("div");
            card.className = "board-card";

            // Board icon
            const icon = document.createElement("div");
            icon.className = "board-icon";
            icon.textContent = "▦";

            // Board title
            const title = document.createElement("h3");
            title.textContent = board.name;

            // Board description
            const description = document.createElement("p");

            description.textContent =
                board.description || "No description provided.";

            // Add elements to card
            card.appendChild(icon);
            card.appendChild(title);
            card.appendChild(description);

            // Open board
            card.addEventListener("click", function() {

                localStorage.setItem("selectedBoardId", board.id);

                window.location.href = "board.html";
            });

            boardList.appendChild(card);

        });

    } catch (error) {

        boardList.innerHTML = "";

        showMessage(error.message, "error");
    }
}

// Open create board form
createBoardButton.addEventListener("click", function() {

    clearMessage();

    boardForm.classList.remove("hidden");

    document.getElementById("boardName").focus();
});

// Cancel board form
cancelButton.addEventListener("click", function() {

    boardForm.classList.add("hidden");

    createBoardForm.reset();

    clearMessage();
});

// Create board
createBoardForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    clearMessage();

    const name = document.getElementById("boardName")
        .value.trim();

    const description = document.getElementById("boardDescription")
        .value.trim();

    if (!name) {

        showMessage("Board name is required.", "error");

        return;
    }

    saveBoardButton.disabled = true;
    saveBoardButton.textContent = "Creating...";

    try {

        const response = await fetch(
            `${API_URL}/organizations/${orgId}/boards`,
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },

                body: JSON.stringify({
                    name: name,
                    description: description
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {

            throw new Error(
                data.message || "Board creation failed"
            );
        }

        showMessage("Board created successfully!", "success");

        createBoardForm.reset();

        boardForm.classList.add("hidden");

        await loadBoards();

    } catch (error) {

        showMessage(error.message, "error");

    } finally {

        saveBoardButton.disabled = false;
        saveBoardButton.textContent = "Create Board";
    }
});

// Logout
logoutButton.addEventListener("click", function() {

    localStorage.removeItem("token");
    localStorage.removeItem("selectedOrgId");
    localStorage.removeItem("selectedBoardId");

    window.location.href = "index.html";
});

// Initialize page
async function initializePage() {

    const authenticated = await checkAuthentication();

    if (!authenticated) {
        return;
    }

    await Promise.all([
        loadOrganization(),
        loadBoards()
    ]);
}

initializePage();
