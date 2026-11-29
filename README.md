# AttendEase Frontend

This is the Angular part of AttendEase, a student attendance and academic tracker. It has pages for students, faculty, and administrators.

## Run locally

1. Install a supported Node.js version from `package.json`.
2. Start the backend on `http://localhost:8080` using the backend instructions.
3. Run `npm ci` in this folder.
4. Run `npm start` and open `http://localhost:4200`.

The development server forwards `/api` requests to the local backend using `proxy.conf.json`.

## Pages

- Students can review attendance, use the attendance target calculator, and manage academic tasks.
- Faculty can view assigned classes and record attendance for enrolled students.
- Administrators can manage accounts, subjects, faculty assignments, and student enrollments.

This project is a local mini-project. It does not include a public deployment.
