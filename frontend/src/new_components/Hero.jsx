import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";

export default function Hero() {
  const navigate = useNavigate();

  const handleLearnMore = () => {
    const coursesEl = document.getElementById("courses");
    if (coursesEl) {
      coursesEl.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <section id="home" className="scroll-mt-16 min-h-screen flex items-center justify-center bg-[#0d1117] text-white px-4 relative overflow-hidden">
      {/* Background Glow */}
      <div className="absolute inset-0 bg-gradient-to-br from-blue-950/30 to-slate-900/20" />
      
      <motion.div
        initial={{ opacity: 0, y: 50 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="relative z-10 text-center max-w-4xl"
      >
        <h1 className="text-5xl md:text-7xl font-extrabold mb-6">
          Take control of your <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-blue-500 to-cyan-400">
            Future With Strike
          </span>
        </h1>
        
        <p className="text-xl text-gray-300 mb-8 leading-relaxed">
          Powered by Coder Army, Strike is your gateway to endless coding with guided lessons, real projects, and level-up skills.
        </p>
        
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <button
            type="button"
            onClick={() => navigate("/practice")}
            className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-4 rounded-full font-bold text-lg transition transform hover:scale-105 cursor-pointer"
          >
            Join Us
          </button>
          <button
            type="button"
            onClick={handleLearnMore}
            className="border-2 border-gray-700 text-white px-8 py-4 rounded-full font-bold text-lg hover:bg-gray-800 transition cursor-pointer"
          >
            Learn More
          </button>
        </div>

        {/* Stats */}
        <div className="mt-16 grid grid-cols-3 gap-8 max-w-2xl mx-auto">
          {[
            { value: "10K+", label: "Students" },
            { value: "50+", label: "Courses" },
            { value: "95%", label: "Success Rate" }
          ].map((stat, idx) => (
            <div key={idx} className="text-center">
              <div className="text-3xl font-bold text-blue-400">
                {stat.value}
              </div>
              <div className="text-gray-400 text-sm">{stat.label}</div>
            </div>
          ))}
        </div>
      </motion.div>
    </section>
  );
}