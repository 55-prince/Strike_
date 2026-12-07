import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { BookOpen, ArrowRight } from "lucide-react";

const articles = [
  {
    title: "Two Pointers & Sliding Window Patterns",
    category: "Arrays & Strings",
    readTime: "8 min read",
    summary:
      "Recognize when to shrink or expand a window in O(n) time instead of brute-forcing nested loops.",
  },
  {
    title: "Linked List Pointer Manipulation Guide",
    category: "LinkedList",
    readTime: "10 min read",
    summary:
      "Master dummy heads, fast/slow pointers, and in-place k-group reversals without losing node references.",
  },
  {
    title: "Dynamic Programming From Memo to Tabulation",
    category: "Dynamic Programming",
    readTime: "12 min read",
    summary:
      "Break overlapping subproblems into clean state transitions and space-optimized iterative tables.",
  },
];

export default function Articles() {
  return (
    <section id="articles" className="scroll-mt-16 py-20 bg-[#0d1117] text-white px-4">
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-semibold uppercase tracking-wider mb-4">
            <BookOpen size={14} /> DSA Guides & Articles
          </div>
          <h2 className="text-4xl md:text-5xl font-bold mb-4">Deep-Dive Engineering Reads</h2>
          <p className="text-gray-400 text-lg max-w-2xl mx-auto">
            Concise problem-solving blueprints to sharpen your intuition before jumping into the code editor
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {articles.map((article, idx) => (
            <motion.article
              key={article.title}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: idx * 0.1 }}
              whileHover={{ y: -6 }}
              className="bg-[#161b22] rounded-2xl p-6 border border-gray-800 hover:border-blue-500 transition-all duration-300 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between text-xs mb-4">
                  <span className="px-2.5 py-1 rounded-md bg-blue-500/10 border border-blue-500/20 text-blue-300 font-medium">
                    {article.category}
                  </span>
                  <span className="text-gray-500">{article.readTime}</span>
                </div>
                <h3 className="text-xl font-bold mb-3 text-white">{article.title}</h3>
                <p className="text-gray-400 text-sm leading-relaxed mb-6">{article.summary}</p>
              </div>

              <Link
                to="/practice"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-400 hover:text-blue-300 transition-colors"
              >
                Practice related problems <ArrowRight size={15} />
              </Link>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
