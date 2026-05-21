import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FaMicrophone, FaBrain, FaChartLine } from 'react-icons/fa';

const Landing = () => {
  return (
    <div className="min-h-screen bg-bg-dark text-text-light flex flex-col">
      {/* Navbar */}
      <nav className="w-full p-6 flex justify-between items-center glass sticky top-0 z-50">
        <div className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary to-secondary">
          InterviewAI
        </div>
        <div>
          <Link to="/login" className="px-4 py-2 hover:text-primary transition mr-4">Login</Link>
          <Link to="/register" className="px-5 py-2 bg-primary hover:bg-indigo-500 rounded-full font-semibold transition shadow-[0_0_15px_rgba(79,70,229,0.5)]">Get Started</Link>
        </div>
      </nav>

      {/* Hero */}
      <main className="flex-1 flex flex-col justify-center items-center text-center px-4 py-20">
        <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="max-w-4xl"
        >
          <h1 className="text-5xl md:text-7xl font-extrabold mb-6 leading-tight">
            Master Your Next Interview with <br/>
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-primary via-purple-500 to-secondary">
               AI-Powered Mocks
            </span>
          </h1>
          <p className="text-xl md:text-2xl text-gray-400 mb-10 max-w-2xl mx-auto">
            Upload your resume, speak your answers, and get real-time feedback from our advanced AI interviewer tailored exactly to your dream role.
          </p>
          <Link to="/register">
            <motion.button 
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="px-8 py-4 bg-gradient-to-r from-primary to-secondary rounded-full text-xl font-bold shadow-[0_0_30px_rgba(16,185,129,0.3)] transition"
            >
              Start Practicing Now
            </motion.button>
          </Link>
        </motion.div>

        {/* Features */}
        <div className="grid md:grid-cols-3 gap-8 mt-24 max-w-6xl w-full">
            <FeatureCard 
                icon={<FaBrain className="text-4xl text-primary" />}
                title="Adaptive Intelligence"
                desc="Questions dynamically adapt to your skill level based on your previous answers."
            />
            <FeatureCard 
                icon={<FaMicrophone className="text-4xl text-secondary" />}
                title="Voice Interaction"
                desc="Speak naturally using your microphone just like a real video interview."
            />
            <FeatureCard 
                icon={<FaChartLine className="text-4xl text-purple-500" />}
                title="Detailed Analytics"
                desc="Get an in-depth breakdown of your strengths, weaknesses, and a final score."
            />
        </div>
      </main>
    </div>
  );
};

const FeatureCard = ({ icon, title, desc }) => (
    <motion.div 
        whileHover={{ y: -10 }}
        className="glass p-8 rounded-2xl flex flex-col items-center text-center border border-gray-700 hover:border-primary transition"
    >
        <div className="bg-gray-800 p-4 rounded-full mb-6">{icon}</div>
        <h3 className="text-2xl font-bold mb-4">{title}</h3>
        <p className="text-gray-400">{desc}</p>
    </motion.div>
)

export default Landing;
