import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";

const navItems = [
  { name: "Home", type: "scroll", anchor: "home" },
  { name: "Courses", type: "scroll", anchor: "courses" },
  { name: "Practice", type: "route", path: "/practice" },
  { name: "Articles", type: "scroll", anchor: "articles" },
];

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated } = useSelector((state) => state.auth);

  const scrollToAnchor = (anchor) => {
    const element = document.getElementById(anchor);
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "start" });
    } else if (anchor === "home") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleNavClick = (e, item) => {
    setIsOpen(false);

    if (item.type === "route") {
      return;
    }

    e.preventDefault();

    if (location.pathname !== "/") {
      navigate("/");
      setTimeout(() => scrollToAnchor(item.anchor), 100);
    } else {
      scrollToAnchor(item.anchor);
    }
  };

  const handleBrandClick = (e) => {
    setIsOpen(false);
    if (location.pathname === "/") {
      e.preventDefault();
      scrollToAnchor("home");
    }
  };

  const handleGetStarted = () => {
    setIsOpen(false);
    navigate(isAuthenticated ? "/practice" : "/login");
  };

  return (
    <nav className="fixed w-full z-50 bg-[#161b22]/95 backdrop-blur-md text-white border-b border-gray-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link
            to="/"
            onClick={handleBrandClick}
            className="text-2xl font-bold text-white tracking-tight hover:text-blue-400 transition-colors"
          >
            STRIKE
          </Link>

          {/* Desktop Menu */}
          <div className="hidden md:flex space-x-6">
            {navItems.map((item) =>
              item.type === "route" ? (
                <Link
                  key={item.name}
                  to={item.path}
                  onClick={() => setIsOpen(false)}
                  className="hover:text-blue-400 transition-colors duration-200 cursor-pointer"
                >
                  {item.name}
                </Link>
              ) : (
                <a
                  key={item.name}
                  href={`#${item.anchor}`}
                  onClick={(e) => handleNavClick(e, item)}
                  className="hover:text-blue-400 transition-colors duration-200 cursor-pointer"
                >
                  {item.name}
                </a>
              )
            )}
          </div>

          <button
            type="button"
            onClick={handleGetStarted}
            className="hidden md:block bg-blue-600 hover:bg-blue-700 px-6 py-2 rounded-full font-medium hover:scale-105 transition-all cursor-pointer"
          >
            Get Started
          </button>

          {/* Mobile Menu Button */}
          <button
            type="button"
            aria-label={isOpen ? "Close navigation menu" : "Open navigation menu"}
            className="md:hidden cursor-pointer"
            onClick={() => setIsOpen(!isOpen)}
          >
            {isOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden bg-[#161b22]/95 border-t border-gray-800"
          >
            <div className="px-4 py-4 space-y-3">
              {navItems.map((item) =>
                item.type === "route" ? (
                  <Link
                    key={item.name}
                    to={item.path}
                    className="block py-2 hover:text-blue-400 transition-colors"
                    onClick={() => setIsOpen(false)}
                  >
                    {item.name}
                  </Link>
                ) : (
                  <a
                    key={item.name}
                    href={`#${item.anchor}`}
                    onClick={(e) => handleNavClick(e, item)}
                    className="block py-2 hover:text-blue-400 transition-colors cursor-pointer"
                  >
                    {item.name}
                  </a>
                )
              )}
              <button
                type="button"
                onClick={handleGetStarted}
                className="w-full bg-blue-600 hover:bg-blue-700 px-6 py-3 rounded-full font-medium mt-4 cursor-pointer"
              >
                Get Started
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
