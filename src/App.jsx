
import React, { useEffect, useState } from "react";
import "./App.css";

const API_URL = "http://localhost:5002";

const departments = [
  "Computer Science",
  "Information Technology",
  "Electronics",
  "Mechanical",
  "Civil",
  "Commerce"
];

function App() {
  const [page, setPage] = useState("home");

  // Registration form states
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [department, setDepartment] = useState("");

  // Student list states
  const [students, setStudents] = useState([]);
  const [selectedDepartment, setSelectedDepartment] =
    useState("All Departments");

  // Message and loading states
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");
  const [loading, setLoading] = useState(false);

  // Read backend response safely
  const handleResponse = async (response) => {
    const text = await response.text();

    let data = {};
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        throw new Error("Invalid response from server");
      }
    }

    if (!response.ok) {
      throw new Error(data.message || "Something went wrong");
    }

    return data;
  };

  // Register student
  const registerStudent = async (e) => {
    e.preventDefault();

    const studentName = name.trim();
    const studentEmail = email.trim();
    const studentDepartment = department.trim();

console.log("FRONTEND VALUES:", {
    name: studentName,
    email: studentEmail,
    department: studentDepartment
});

if (!studentName || !studentEmail || !studentDepartment) {
    setMessage("FRONTEND ERROR: A field is empty");
    setMessageType("error");
    return;
}
    try {
      setMessage("");
      console.log("Sending student data:", {
        name: studentName,
        email: studentEmail,
        department: studentDepartment
      });

      const response = await fetch(`${API_URL}/students`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          name: studentName,
          email: studentEmail,
          department: studentDepartment
        })
      });

      const data = await handleResponse(response);

      setName("");
      setEmail("");
      setDepartment("");

      setSelectedDepartment(studentDepartment);
      setMessage(
        `Student registered successfully! Roll Number: ${data.roll_number}`
      );
      setMessageType("success");
      setPage("list");

    } catch (error) {
      console.error("Registration error:", error);
      setMessage(error.message);
      setMessageType("error");
    }
  };

  // Get students from backend
  const getStudents = async () => {
    try {
      setLoading(true);

      const query =
        selectedDepartment === "All Departments"
          ? ""
          : `?department=${encodeURIComponent(selectedDepartment)}`;

      const response = await fetch(`${API_URL}/students${query}`);
      const data = await handleResponse(response);

      setStudents(Array.isArray(data) ? data : []);

    } catch (error) {
      console.error("Fetch students error:", error);
      setStudents([]);
      setMessage(error.message);
      setMessageType("error");
    } finally {
      setLoading(false);
    }
  };

  // Load students when opening the list or changing department
  useEffect(() => {
    if (page === "list") {
      getStudents();
    }
  }, [page, selectedDepartment]);

  // Delete student
  const deleteStudent = async (id) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this student?"
    );

    if (!confirmDelete) return;

    try {
      const response = await fetch(`${API_URL}/students/${id}`, {
        method: "DELETE"
      });

      const data = await handleResponse(response);

      setMessage(data.message || "Student deleted successfully");
      setMessageType("success");

      await getStudents();

    } catch (error) {
      console.error("Delete error:", error);
      setMessage(error.message);
      setMessageType("error");
    }
  };

  // Group students department-wise
  const groupedStudents = students.reduce((groups, student) => {
    const dept = student.department;

    if (!groups[dept]) {
      groups[dept] = [];
    }

    groups[dept].push(student);
    return groups;
  }, {});

  return (
    <div className="app-container">

      {/* Header */}
      <header className="header">
        <h1>🎓 Student Management System</h1>
        <p>Manage student registration and department records</p>

        <nav className="navigation">
          <button onClick={() => {
            setMessage("");
            setPage("home");
          }}>
            Home
          </button>

          <button onClick={() => {
            setMessage("");
            setPage("register");
          }}>
            Register Students
          </button>

          <button onClick={() => {
            setMessage("");
            setPage("list");
          }}>
            Students List
          </button>
        </nav>
      </header>

      {/* Home Page */}
      {page === "home" && (
        <main className="home-page">
          <h2>Welcome to Student Management System</h2>
          <p>Choose an option to continue</p>

          <div className="home-cards">
            <div className="home-card">
              <h2>📝</h2>
              <h3>Student Registration</h3>
              <p>Register new students with automatic roll number generation.</p>

              <button onClick={() => {
                setMessage("");
                setPage("register");
              }}>
                Register Student
              </button>
            </div>

            <div className="home-card">
              <h2>📚</h2>
              <h3>Students List</h3>
              <p>View and manage students department-wise.</p>

              <button onClick={() => {
                setMessage("");
                setPage("list");
              }}>
                View Students
              </button>
            </div>
          </div>
        </main>
      )}

      {/* Registration Page */}
      {page === "register" && (
        <main className="registration-page">

          <div className="page-heading">
            <h1>Student Registration</h1>
            <p>Enter the student details below</p>
          </div>

          <form className="registration-form" onSubmit={registerStudent}>

            <div className="form-group">
              <label>Student Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter student name"
                required
              />
            </div>

            <div className="form-group">
              <label>Email Address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter email address"
                required
              />
            </div>

            <div className="form-group">
              <label>Department</label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                required
              >
                <option value="">Select Department</option>

                {departments.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>

            

            <button type="submit" className="register-btn">
              Register Student
            </button>

            {message && (
              <p className={`message ${messageType}`}>
                {message}
              </p>
            )}

          </form>
        </main>
      )}

      {/* Students List Page */}
      {page === "list" && (
        <main className="students-page">

          <div className="page-heading">
            <h1>Students List</h1>
            <p>View students by department</p>
          </div>

          {/* Department Filter */}
          <div className="department-filter">
            <label>Select Department</label>

            <select
              value={selectedDepartment}
              onChange={(e) => {
                setSelectedDepartment(e.target.value);
                setMessage("");
              }}
            >
              <option value="All Departments">
                All Departments
              </option>

              {departments.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>

          {message && (
            <p className={`message ${messageType}`}>
              {message}
            </p>
          )}

          {loading ? (
            <p className="loading">Loading students...</p>
          ) : students.length === 0 ? (
            <div className="empty-state">
              <h2>📚 No Students Found</h2>
              <p>No students registered in this department.</p>

              <button onClick={() => {
                setMessage("");
                setPage("register");
              }}>
                Register Student
              </button>
            </div>
          ) : (
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Name</th>
                    <th>Roll Number</th>
                    <th>Email</th>
                    <th>Department</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {Object.entries(groupedStudents).map(
                    ([dept, deptStudents]) => (
                      <React.Fragment key={dept}>

                        {selectedDepartment === "All Departments" && (
                          <tr className="department-row">
                            <td colSpan="6">
                              🎓 {dept} — {deptStudents.length} Students
                            </td>
                          </tr>
                        )}

                        {deptStudents.map((student) => (
                          <tr key={student.id}>
                            <td>{student.id}</td>
                            <td>{student.name}</td>
                            <td>
                              <strong>{student.roll_number}</strong>
                            </td>
                            <td>{student.email}</td>
                            <td>{student.department}</td>
                            <td>
                              <button
                                className="delete-btn"
                                onClick={() => deleteStudent(student.id)}
                              >
                                Delete
                              </button>
                            </td>
                          </tr>
                        ))}

                      </React.Fragment>
                    )
                  )}
                </tbody>
              </table>
            </div>
          )}

        </main>
      )}

      {/* Footer */}
      <footer className="footer">
        <p>© 2026 Student Management System</p>
      </footer>

    </div>
  );
}

export default App;
