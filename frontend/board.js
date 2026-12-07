
const API_URL = "https://trelluwork.onrender.com";

const token = localStorage.getItem("token");
const boardId = localStorage.getItem("selectedBoardId");

const statuses = [
    "BACKLOG",
    "TODO",
    "IN_PROGRESS",
    "IN_REVIEW",
    "DONE"
];

const statusLabels = {
    BACKLOG: "Backlog",
    TODO: "To Do",
    IN_PROGRESS: "In Progress",
    IN_REVIEW: "In Review",
    DONE: "Done"
};


// HTML elements
const boardName = document.getElementById("boardName");
const boardDescription = document.getElementById("boardDescription");

const usernameElement = document.getElementById("username");
const userAvatar = document.getElementById("userAvatar");

const messageElement = document.getElementById("message");

const issueFormSection = document.getElementById("issueFormSection");
const issueForm = document.getElementById("issueForm");

const openIssueFormButton =
    document.getElementById("openIssueFormButton");

const closeIssueFormButton =
    document.getElementById("closeIssueFormButton");

const cancelIssueButton =
    document.getElementById("cancelIssueButton");

const createIssueButton =
    document.getElementById("createIssueButton");

const logoutButton = document.getElementById("logoutButton");


// Store the issues currently loaded from the backend
let issues = [];
let draggedIssueId = null;

// --------------------------------------------------
// 1. CHECK LOGIN
// --------------------------------------------------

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

        if (!response.ok) {
            localStorage.removeItem("token");
            window.location.href = "index.html";
            return false;
        }

        const data = await response.json();

        const user = data.user || data;

        usernameElement.textContent = user.username || "User";

        userAvatar.textContent =
            (user.username || "U").charAt(0).toUpperCase();

        return true;

    } catch (error) {

        console.error("Authentication error:", error);

        showMessage(
            "Unable to connect to the server. Please check your backend.",
            "error"
        );

        return false;
    }
}


// --------------------------------------------------
// 2. SHOW MESSAGE
// --------------------------------------------------

function showMessage(message, type) {

    messageElement.textContent = message;

    messageElement.className = `message ${type}`;

    messageElement.classList.remove("hidden");

    // Hide the message after 4 seconds
    setTimeout(() => {
        messageElement.classList.add("hidden");
    }, 4000);
}


// --------------------------------------------------
// 3. API RESPONSE HELPER
// --------------------------------------------------

async function readResponse(response) {

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(
            data.message || `Request failed with status ${response.status}`
        );
    }

    return data;
}


// --------------------------------------------------
// 4. LOAD BOARD DETAILS
// --------------------------------------------------

async function loadBoard() {

    try {

        const response = await fetch(
            `${API_URL}/boards/${encodeURIComponent(boardId)}`,
            {
                method: "GET",
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            }
        );

        const data = await readResponse(response);

        const board = data.board || data;

        boardName.textContent = board.name || "Untitled Board";

        boardDescription.textContent =
            board.description || "No description available.";

    } catch (error) {

        console.error("Error loading board:", error);

        showMessage(error.message, "error");
    }
}


// --------------------------------------------------
// 5. LOAD ISSUES
// --------------------------------------------------

async function loadIssues() {

    try {

        const response = await fetch(
            `${API_URL}/boards/${encodeURIComponent(boardId)}/issues`,
            {
                method: "GET",
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            }
        );

        const data = await readResponse(response);

        issues = Array.isArray(data)
            ? data
            : (data.issues || []);

        renderIssues();

    } catch (error) {

        console.error("Error loading issues:", error);

        showMessage(error.message, "error");
    }
}


// --------------------------------------------------
// 6. DISPLAY ISSUES IN KANBAN COLUMNS
// --------------------------------------------------

function renderIssues() {

    // Clear all five columns
    statuses.forEach(status => {

        const column = document.getElementById(status);

        column.replaceChildren();

    });


    // Reset all task counts
    statuses.forEach(status => {

        document.getElementById(`count-${status}`).textContent = "0";

    });


    // Place each issue in its correct column
    issues.forEach(issue => {

        const status = issue.status;

        // Ignore an issue with an unexpected status
        if (!statuses.includes(status)) {
            console.warn("Unknown issue status:", status, issue);
            return;
        }

        const column = document.getElementById(status);

        const card = createIssueCard(issue);

        column.appendChild(card);

        // Increase the task count
        const countElement = document.getElementById(`count-${status}`);

        const currentCount = Number(countElement.textContent);

        countElement.textContent = currentCount + 1;

    });


    // Show a message when a column is empty
    statuses.forEach(status => {

        const column = document.getElementById(status);

        if (column.children.length === 0) {

            const emptyMessage = document.createElement("p");

            emptyMessage.className = "empty-column";

            emptyMessage.textContent = "No tasks here";

            column.appendChild(emptyMessage);
        }

    });

}


// --------------------------------------------------
// 7. CREATE AN ISSUE CARD
// --------------------------------------------------

function createIssueCard(issue) {

    const card = document.createElement("div");

    card.className = "issue-card";
    card.draggable = true;
card.dataset.issueId = issue.id;


    // Issue title
    const title = document.createElement("h4");

    title.textContent = issue.title || "Untitled issue";


    // Issue description
    const description = document.createElement("p");

    description.className = "issue-description";

    description.textContent =
        issue.description || "No description";


    // Priority and issue ID
    const meta = document.createElement("div");

    meta.className = "issue-meta";


    const priority = document.createElement("span");

    const priorityValue = issue.priority || "MEDIUM";

    priority.className = `priority priority-${priorityValue}`;

    priority.textContent = priorityValue;


    const issueId = document.createElement("span");

    issueId.className = "issue-id";

    issueId.textContent = `#${issue.id}`;


    meta.appendChild(priority);

    meta.appendChild(issueId);


    // Status dropdown
    const actions = document.createElement("div");

    actions.className = "issue-actions";


    const statusSelect = document.createElement("select");

    statusSelect.className = "status-select";

    statusSelect.dataset.issueId = issue.id;

    statusSelect.setAttribute("aria-label", "Change issue status");


    statuses.forEach(status => {

        const option = document.createElement("option");

        option.value = status;

        option.textContent = statusLabels[status];

        if (status === issue.status) {
            option.selected = true;
        }

        statusSelect.appendChild(option);

    });


    // Delete button
    const deleteButton = document.createElement("button");

    deleteButton.className = "delete-button";

    deleteButton.textContent = "Delete issue";

    deleteButton.dataset.issueId = issue.id;

    deleteButton.type = "button";


    actions.appendChild(statusSelect);

    actions.appendChild(deleteButton);


    // Add everything to the card
    card.appendChild(title);

    card.appendChild(description);

    card.appendChild(meta);

    card.appendChild(actions);


    return card;
}


// --------------------------------------------------
// 8. OPEN AND CLOSE CREATE ISSUE FORM
// --------------------------------------------------

function openIssueForm() {

    issueFormSection.classList.remove("hidden");

    document.getElementById("issueTitle").focus();

}


function closeIssueForm() {

    issueFormSection.classList.add("hidden");

    issueForm.reset();

}


openIssueFormButton.addEventListener("click", openIssueForm);

closeIssueFormButton.addEventListener("click", closeIssueForm);

cancelIssueButton.addEventListener("click", closeIssueForm);


// --------------------------------------------------
// 9. CREATE A NEW ISSUE
// --------------------------------------------------

issueForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    const title = document.getElementById("issueTitle").value.trim();

    const description =
        document.getElementById("issueDescription").value.trim();

    const priority =
        document.getElementById("issuePriority").value;


    if (!title) {

        showMessage("Please enter an issue title.", "error");

        return;
    }


    try {

        createIssueButton.disabled = true;

        createIssueButton.textContent = "Creating...";


        const response = await fetch(
            `${API_URL}/boards/${encodeURIComponent(boardId)}/issues`,
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },

                body: JSON.stringify({
                    title: title,
                    description: description,
                    priority: priority
                })
            }
        );


        await readResponse(response);


        closeIssueForm();

        showMessage("Issue created successfully!", "success");


        // Fetch the latest issues from the database
        await loadIssues();


    } catch (error) {

        console.error("Create issue error:", error);

        showMessage(error.message, "error");

    } finally {

        createIssueButton.disabled = false;

        createIssueButton.textContent = "Create Issue";

    }

});


// --------------------------------------------------
// 10. UPDATE ISSUE STATUS
// --------------------------------------------------

async function updateIssueStatus(issueId, newStatus) {

    try {

        const response = await fetch(
            `${API_URL}/issues/${encodeURIComponent(issueId)}/status`,
            {
                method: "PATCH",

                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },

                body: JSON.stringify({
                    status: newStatus
                })
            }
        );


        await readResponse(response);


        showMessage(
            "Issue status updated successfully!",
            "success"
        );


        // Reload issues to show the updated column
        await loadIssues();


    } catch (error) {

        console.error("Update status error:", error);

        showMessage(error.message, "error");

        // Reload to restore the original status in the dropdown
        await loadIssues();

    }

}


// --------------------------------------------------
// 11. DELETE ISSUE
// --------------------------------------------------

async function deleteIssue(issueId) {

    const confirmed = confirm(
        "Are you sure you want to delete this issue?"
    );

    if (!confirmed) {
        return;
    }


    try {

        const response = await fetch(
            `${API_URL}/issues/${encodeURIComponent(issueId)}`,
            {
                method: "DELETE",

                headers: {
                    "Authorization": `Bearer ${token}`
                }
            }
        );


        await readResponse(response);


        showMessage("Issue deleted successfully!", "success");


        // Reload the issues after deletion
        await loadIssues();


    } catch (error) {

        console.error("Delete issue error:", error);

        showMessage(error.message, "error");

    }

}

// DRAG AND DROP

document.addEventListener("dragstart", function(event) {

    const card = event.target.closest(".issue-card");

    if (!card) return;

    draggedIssueId = card.dataset.issueId;

    event.dataTransfer.setData("text/plain", draggedIssueId);

    card.classList.add("dragging");

});

document.addEventListener("dragend", function(event) {

    const card = event.target.closest(".issue-card");

    if (card) {
        card.classList.remove("dragging");
    }

    document.querySelectorAll(".issue-list").forEach(column => {
        column.classList.remove("drag-over");
    });

    draggedIssueId = null;

});

document.querySelectorAll(".issue-list").forEach(column => {

    column.addEventListener("dragover", function(event) {

        event.preventDefault();

        column.classList.add("drag-over");

    });

    column.addEventListener("dragleave", function() {

        column.classList.remove("drag-over");

    });

    column.addEventListener("drop", async function(event) {

        event.preventDefault();

        column.classList.remove("drag-over");

        const issueId =
            event.dataTransfer.getData("text/plain") || draggedIssueId;

        const newStatus = column.id;

        if (!issueId || !statuses.includes(newStatus)) return;

        const issue = issues.find(item =>
            String(item.id) === String(issueId)
        );

        if (!issue || issue.status === newStatus) return;

        await updateIssueStatus(issueId, newStatus);

    });

});


// --------------------------------------------------
// 12. HANDLE STATUS CHANGES AND DELETIONS
// --------------------------------------------------

// Event delegation: handle dropdown changes inside issue cards
document.addEventListener("change", function(event) {

    if (event.target.classList.contains("status-select")) {

        const issueId = event.target.dataset.issueId;

        const newStatus = event.target.value;

        updateIssueStatus(issueId, newStatus);

    }

});


// Handle delete button clicks
document.addEventListener("click", function(event) {

    if (event.target.classList.contains("delete-button")) {

        const issueId = event.target.dataset.issueId;

        deleteIssue(issueId);

    }

});


// --------------------------------------------------
// 13. LOGOUT
// --------------------------------------------------

logoutButton.addEventListener("click", function() {

    localStorage.removeItem("token");

    localStorage.removeItem("selectedOrgId");

    localStorage.removeItem("selectedBoardId");

    window.location.href = "index.html";

});


// --------------------------------------------------
// 14. INITIALIZE BOARD PAGE
// --------------------------------------------------

async function initializeBoard() {

    if (!token) {

        window.location.href = "index.html";

        return;
    }


    if (!boardId) {

        alert("No board selected. Please select a board first.");

        window.location.href = "organization.html";

        return;
    }


    const authenticated = await checkAuthentication();

    if (!authenticated) {
        return;
    }


    await loadBoard();

    await loadIssues();

}


// Run the application
initializeBoard();
