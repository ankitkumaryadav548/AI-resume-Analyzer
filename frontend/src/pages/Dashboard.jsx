import { useState, useContext, useRef, useEffect } from 'react';
import { AuthContext } from '../context/AuthContext';
import axios from '../api/axios';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FaCloudUploadAlt, FaSignOutAlt, FaUserCircle, FaChartLine, FaTrophy, FaHistory, FaBullseye } from 'react-icons/fa';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from 'chart.js';
import { Line, Doughnut } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
);

const Dashboard = () => {
    const { user, logout } = useContext(AuthContext);
    const [file, setFile] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [stats, setStats] = useState(null);
    const fileInputRef = useRef(null);
    const navigate = useNavigate();

    useEffect(() => {
        fetchStats();
    }, []);

    const fetchStats = async () => {
        try {
            const res = await axios.get('/analytics/stats');
            setStats(res.data);
        } catch (err) {
            console.error('Error fetching stats:', err);
        }
    };

    const handleFileChange = (e) => {
        if (e.target.files && e.target.files[0]) {
            setFile(e.target.files[0]);
        }
    };

    const handleUpload = async () => {
        if (!file) return;
        setLoading(true);
        setError('');

        const formData = new FormData();
        formData.append('resume', file);

        try {
            // Upload Resume
            const resumeRes = await axios.post('/resume/upload', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });

            // Start Session
            const sessionRes = await axios.post('/interview/start', {
                resumeId: resumeRes.data.resumeId
            });

            // Navigate to interview with state
            navigate(`/interview/${sessionRes.data.sessionId}`, {
                state: { 
                    role: sessionRes.data.role,
                    nextQuestion: sessionRes.data.nextQuestion
                }
            });

        } catch (err) {
            setError(err.response?.data?.message || 'Failed to process resume');
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-bg-dark p-6">
            <nav className="flex justify-between items-center mb-12 max-w-6xl mx-auto glass rounded-2xl p-4 px-6">
                <div className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary to-secondary flex items-center gap-2">
                    <FaUserCircle className="text-2xl text-primary" />
                    Hi, {user?.name.split(' ')[0]}
                </div>
                <button onClick={logout} className="text-red-400 hover:text-red-300 flex items-center gap-2 transition">
                    <FaSignOutAlt /> Logout
                </button>
            </nav>

            <main className="max-w-6xl mx-auto flex flex-col items-center">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 w-full mb-12">
                    {/* Left Column: Upload */}
                    <div className="lg:col-span-1 space-y-8">
                        <motion.div 
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            className="glass p-8 rounded-3xl border border-gray-700 relative overflow-hidden group h-full flex flex-col"
                        >
                            <h2 className="text-xl font-bold text-white mb-6 text-left">New Interview</h2>
                            
                            {error && <div className="bg-red-500/20 text-red-300 p-3 rounded mb-6 text-sm">{error}</div>}

                            <div 
                                onClick={() => fileInputRef.current.click()}
                                className={`border-2 border-dashed ${file ? 'border-secondary bg-secondary/5' : 'border-gray-600 hover:border-primary bg-gray-800/50'} rounded-2xl p-6 cursor-pointer transition flex flex-col items-center justify-center flex-1 min-h-[200px]`}
                            >
                                <input 
                                    type="file" 
                                    className="hidden" 
                                    accept=".pdf,.txt,.doc,.docx" 
                                    onChange={handleFileChange}
                                    ref={fileInputRef}
                                />
                                <FaCloudUploadAlt className={`text-4xl mb-4 ${file ? 'text-secondary' : 'text-gray-500 group-hover:text-primary transition'}`} />
                                
                                {file ? (
                                    <div className="text-emerald-400 font-semibold text-sm break-all">{file.name}</div>
                                ) : (
                                    <p className="text-gray-400 text-sm">Upload Resume</p>
                                )}
                            </div>

                            <button 
                                onClick={handleUpload}
                                disabled={!file || loading}
                                className={`mt-6 w-full py-3 rounded-xl font-bold transition shadow-lg ${
                                    !file || loading 
                                    ? 'bg-gray-700 text-gray-500 cursor-not-allowed' 
                                    : 'bg-primary hover:bg-indigo-500 text-white shadow-[0_0_15px_rgba(79,70,229,0.3)]'
                                }`}
                            >
                                {loading ? 'Analyzing...' : 'Start Interview'}
                            </button>
                        </motion.div>
                    </div>

                    {/* Right Column: Stats */}
                    <div className="lg:col-span-2 space-y-8">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <StatCard icon={<FaHistory />} label="Total Interviews" value={stats?.hasData ? stats.totalInterviews : 0} />
                            <StatCard icon={<FaChartLine />} label="Avg Score" value={stats?.hasData ? `${stats.avgScore}/10` : 'N/A'} color="text-secondary" />
                            <StatCard icon={<FaTrophy />} label="Best Score" value={stats?.hasData ? `${stats.bestScore}/10` : 'N/A'} color="text-yellow-400" />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            <div className="glass p-6 rounded-3xl border border-gray-700 min-h-[300px]">
                                <h3 className="text-gray-400 text-sm font-medium mb-6 uppercase tracking-wider">Score Improvement</h3>
                                {stats?.hasData ? (
                                    <Line 
                                        data={{
                                            labels: stats.scoreHistory.map(h => h.date),
                                            datasets: [{
                                                label: 'Score',
                                                data: stats.scoreHistory.map(h => h.score),
                                                borderColor: '#6366f1',
                                                backgroundColor: 'rgba(99, 102, 241, 0.2)',
                                                tension: 0.4,
                                                fill: true
                                            }]
                                        }}
                                        options={{
                                            responsive: true,
                                            maintainAspectRatio: false,
                                            plugins: { legend: { display: false } },
                                            scales: {
                                                y: { min: 0, max: 10, grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#9ca3af' } },
                                                x: { grid: { display: false }, ticks: { color: '#9ca3af' } }
                                            }
                                        }}
                                    />
                                ) : (
                                    <div className="h-full flex items-center justify-center text-gray-600">No data yet</div>
                                )}
                            </div>

                            <div className="glass p-6 rounded-3xl border border-gray-700 min-h-[300px]">
                                <h3 className="text-gray-400 text-sm font-medium mb-6 uppercase tracking-wider">Interview Domains</h3>
                                {stats?.hasData ? (
                                    <Doughnut 
                                        data={{
                                            labels: stats.roleBreakdown.map(r => r.name),
                                            datasets: [{
                                                data: stats.roleBreakdown.map(r => r.value),
                                                backgroundColor: ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'],
                                                borderWidth: 0
                                            }]
                                        }}
                                        options={{
                                            responsive: true,
                                            maintainAspectRatio: false,
                                            plugins: { legend: { position: 'bottom', labels: { color: '#9ca3af', usePointStyle: true, padding: 20 } } }
                                        }}
                                    />
                                ) : (
                                    <div className="h-full flex items-center justify-center text-gray-600">No data yet</div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
};

const StatCard = ({ icon, label, value, color = "text-primary" }) => (
    <motion.div 
        whileHover={{ y: -5 }}
        className="glass p-6 rounded-2xl border border-gray-700 flex items-center gap-4"
    >
        <div className={`text-2xl ${color} bg-gray-800/50 p-3 rounded-xl`}>
            {icon}
        </div>
        <div>
            <div className="text-gray-500 text-xs uppercase tracking-wider font-bold">{label}</div>
            <div className="text-xl font-bold text-white">{value}</div>
        </div>
    </motion.div>
);

export default Dashboard;
