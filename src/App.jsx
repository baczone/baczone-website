import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import Layout from "./components/Layout.jsx";
import Home from "./pages/Home.jsx";
import About from "./pages/About.jsx";
import Courses from "./pages/Courses.jsx";
import Course from "./pages/Course.jsx";
import Teachers from "./pages/Teachers.jsx";
import Teacher from "./pages/Teacher.jsx";
import Books from "./pages/Books.jsx";
import Book from "./pages/Book.jsx";
import Cart from "./pages/Cart.jsx";
import Checkout from "./pages/Checkout.jsx";
import Login from "./pages/Login.jsx";
import Portal from "./pages/Portal.jsx";
import NotFound from "./pages/NotFound.jsx";

function Html({ to }) {
  const { search, hash } = useLocation();
  return <Navigate to={to + search + hash} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/portal/*" element={<Portal />} />
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/courses" element={<Courses />} />
        <Route path="/course" element={<Course />} />
        <Route path="/teachers" element={<Teachers />} />
        <Route path="/teacher" element={<Teacher />} />
        <Route path="/books" element={<Books />} />
        <Route path="/book" element={<Book />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/login" element={<Login />} />
        <Route path="/add-course" element={<Navigate to="/portal" replace />} />
        <Route path="/about.html" element={<Html to="/about" />} />
        <Route path="/courses.html" element={<Html to="/courses" />} />
        <Route path="/course.html" element={<Html to="/course" />} />
        <Route path="/teachers.html" element={<Html to="/teachers" />} />
        <Route path="/teacher.html" element={<Html to="/teacher" />} />
        <Route path="/books.html" element={<Html to="/books" />} />
        <Route path="/book.html" element={<Html to="/book" />} />
        <Route path="/cart.html" element={<Html to="/cart" />} />
        <Route path="/checkout.html" element={<Html to="/checkout" />} />
        <Route path="/login.html" element={<Html to="/login" />} />
        <Route path="/index.html" element={<Html to="/" />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
