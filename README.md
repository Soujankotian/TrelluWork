# TrelluWork

A web-based project management platform for organizing tasks, managing workflows, and tracking project progress.

## About the Project

TrelluWork is a project management application that helps users organize their work through organizations, boards, and tasks. It provides a simple interface to create and manage tasks, update their status, and track progress.

## Features

- User registration and login
- JWT-based authentication
- Create and manage organizations
- Create boards within organizations
- Create, edit, and delete tasks
- Organize tasks into different workflow stages
- Drag-and-drop task status updates
- PostgreSQL database integration

## Technologies Used

**Frontend**
- HTML
- CSS
- JavaScript

**Backend**
- Node.js
- Express.js
- JWT
- bcrypt

**Database**
- PostgreSQL (Neon)

## Project Structure

```text
trelloapp/
├── backend/
│   ├── server.js
│   ├── middleware.js
│   ├── models.js
│   ├── package.json
│   └── package-lock.json
│
├── frontend/
│   ├── index.html
│   ├── style.css
│   ├── script.js
│   ├── dashboard.html
│   ├── dashboard.css
│   ├── dashboard.js
│   ├── organization.html
│   ├── organization.css
│   ├── organization.js
│   ├── board.html
│   ├── board.css
│   └── board.js
│
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites

- Node.js
- npm
- PostgreSQL database

### Installation

1. Clone the repository:

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

2. Navigate to the backend folder:

```bash
cd TrelluWork/backend
```

3. Install dependencies:

```bash
npm install
```

4. Create a `.env` file inside the backend folder:

```env
DATABASE_URL=your_postgresql_connection_string
JWT_SECRET=your_secret_key
PORT=3000
```

5. Start the backend server:

```bash
npm run dev
```

6. Open the frontend using VS Code Live Server.

## Future Improvements

- Additional team collaboration features
- Improved user interface and responsiveness
- Deployment and production configuration

## Author

Soujan Poojary