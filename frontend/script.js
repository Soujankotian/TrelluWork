
const API_URL = "https://trelluwork.onrender.com";

// Forms
const loginForm = document.getElementById("loginForm");
const signupForm = document.getElementById("signupForm");

// Links
const showSignup = document.getElementById("showSignup");
const showLogin = document.getElementById("showLogin");

// Other elements
const message = document.getElementById("message");
const loggedInView = document.getElementById("loggedInView");
const userInfo = document.getElementById("userInfo");
const logoutButton = document.getElementById("logoutButton");


// ------------------------------------------------
// 1. SWITCH BETWEEN LOGIN AND SIGNUP
// ------------------------------------------------

showSignup.addEventListener("click", function(event) {

    event.preventDefault();

    clearMessage();

    loginForm.classList.add("hidden");
    signupForm.classList.remove("hidden");

});


showLogin.addEventListener("click", function(event) {

    event.preventDefault();

    clearMessage();

    signupForm.classList.add("hidden");
    loginForm.classList.remove("hidden");

});


// ------------------------------------------------
// 2. DISPLAY MESSAGES
// ------------------------------------------------

function showMessage(text, type) {

    message.textContent = text;
    message.className = "message " + type;

}


function clearMessage() {

    message.textContent = "";
    message.className = "message";

}


// ------------------------------------------------
// 3. GET ERROR MESSAGE FROM BACKEND
// ------------------------------------------------

function getErrorMessage(data, fallback) {

    if (data.errors && data.errors.length > 0) {

        return data.errors
            .map(error => error.message)
            .join(", ");

    }

    return data.message || fallback;

}


// ------------------------------------------------
// 4. TOKEN FUNCTIONS
// ------------------------------------------------

function saveToken(token) {

    localStorage.setItem("token", token);

}


function getToken() {

    return localStorage.getItem("token");

}


function removeToken() {

    localStorage.removeItem("token");

}


// ------------------------------------------------
// 5. SIGNUP API
// ------------------------------------------------

signupForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    clearMessage();

    const username = document.getElementById("signupUsername").value.trim();
    const emailid = document.getElementById("signupEmail").value.trim();
    const password = document.getElementById("signupPassword").value;

    const signupButton = document.getElementById("signupButton");

    signupButton.disabled = true;
    signupButton.textContent = "Creating account...";

    try {

        // Create account
        const signupResponse = await fetch(`${API_URL}/signup`, {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                username: username,
                emailid: emailid,
                password: password
            })

        });

        const signupData = await signupResponse.json();

        // Check signup response
        if (!signupResponse.ok) {

            throw new Error(
                getErrorMessage(signupData, "Signup failed")
            );

        }


        // If signup returns a token, use it
        if (signupData.token) {

            saveToken(signupData.token);

        } else {

            // Otherwise, automatically sign in
            const loginResponse = await fetch(`${API_URL}/signin`, {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    emailid: emailid,
                    password: password
                })

            });

            const loginData = await loginResponse.json();

            if (!loginResponse.ok) {

                throw new Error(
                    getErrorMessage(
                        loginData,
                        "Account created, but automatic login failed. Please log in."
                    )
                );

            }

            if (!loginData.token) {

                throw new Error(
                    "Account created, but no login token was received."
                );

            }

            saveToken(loginData.token);

        }


        // Verify token
        const authenticated = await checkAuthentication();

        if (authenticated) {

            window.location.href = "dashboard.html";

        }

    }

    catch(error) {

        showMessage(error.message, "error");

    }

    finally {

        signupButton.disabled = false;
        signupButton.textContent = "Create account";

    }

});


// ------------------------------------------------
// 6. LOGIN API
// ------------------------------------------------

loginForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    clearMessage();

    const emailid = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;

    const loginButton = document.getElementById("loginButton");

    loginButton.disabled = true;
    loginButton.textContent = "Logging in...";

    try {

        // Send login request
        const response = await fetch(`${API_URL}/signin`, {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                emailid: emailid,
                password: password
            })

        });

        const data = await response.json();

        if (!response.ok) {

            throw new Error(
                getErrorMessage(data, "Login failed")
            );

        }

        if (!data.token) {

            throw new Error(
                "Login response did not contain a token"
            );

        }


        // Save JWT token
        saveToken(data.token);


        // Verify token using /me
        const authenticated = await checkAuthentication();


        // Redirect to dashboard
        if (authenticated) {

            window.location.href = "dashboard.html";

        }

    }

    catch(error) {

        showMessage(error.message, "error");

    }

    finally {

        loginButton.disabled = false;
        loginButton.textContent = "Login";

    }

});


// ------------------------------------------------
// 7. AUTHENTICATION CHECK USING /me
// ------------------------------------------------

async function checkAuthentication() {

    const token = getToken();

    if (!token) {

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

            throw new Error(
                data.message || "Invalid or expired token"
            );

        }


        const user = data.user || data;

        // Update logged-in view
        if (userInfo) {

            userInfo.textContent =
                `Welcome, ${user.username || "User"}! You are authenticated.`;

        }

        // Hide login and signup forms
        loginForm.classList.add("hidden");
        signupForm.classList.add("hidden");

        // Show logged-in view
        loggedInView.classList.remove("hidden");

        return true;

    }

    catch(error) {

        removeToken();

        loggedInView.classList.add("hidden");

        signupForm.classList.add("hidden");
        loginForm.classList.remove("hidden");

        showMessage(
            "Your session has expired. Please login again.",
            "error"
        );

        return false;

    }

}


// ------------------------------------------------
// 8. LOGOUT
// ------------------------------------------------

logoutButton.addEventListener("click", function() {

    removeToken();

    localStorage.removeItem("selectedOrgId");
    localStorage.removeItem("selectedBoardId");

    window.location.href = "index.html";

});


// ------------------------------------------------
// 9. CHECK TOKEN WHEN PAGE LOADS
// ------------------------------------------------

document.addEventListener("DOMContentLoaded", async function() {

    const authenticated = await checkAuthentication();

    if (authenticated) {

        window.location.href = "dashboard.html";

    }

});
