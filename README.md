# Student Management System

## Run locally

1. Make sure MySQL is running and `backend/.env` has the connection settings for your database.
2. From this directory, run:

   ```sh
   npm install
   npm run dev
   ```

`npm run dev` starts both the Vite frontend and the Express API. The API requires
the configured database and its `students` and `department_sequences` tables.
