import React, { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Activity, Calendar, Clock } from 'lucide-react';
import { url } from '../constants/serverInfo';

const InverterDashboard = ({mac}) => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedParams, setSelectedParams] = useState(['AC Data']);
  const [timeRange, setTimeRange] = useState('week'); // 'today', 'week'
  const [error, setError] = useState(null);

  const parameterGroups = {
    'AC Data': [
      { key: 'GRIDVOLTA', label: 'AC Voltage A', color: '#3b82f6', unit: 'V' },
      { key: 'GRIDCURRA', label: 'AC Current A', color: '#10b981', unit: 'A' },
      { key: 'GRIDFREQ', label: 'Grid Frequency', color: '#8b5cf6', unit: 'Hz' },
      { key: 'OTATPW', label: 'AC Output Power', color: '#f59e0b', unit: 'kW' }
    ],
    'DC Current': [
      { key: 'DCCURR1', label: 'DC Current 1', color: '#ef4444', unit: 'A' },
      { key: 'DCCURR2', label: 'DC Current 2', color: '#06b6d4', unit: 'A' },
      { key: 'DCCURR3', label: 'DC Current 3', color: '#84cc16', unit: 'A' },
      { key: 'DCCURR4', label: 'DC Current 4', color: '#f97316', unit: 'A' }
    ],
    'DC Voltage': [
      { key: 'DCVOLT1', label: 'DC Voltage 1', color: '#ec4899', unit: 'V' },
      { key: 'DCVOLT2', label: 'DC Voltage 2', color: '#14b8a6', unit: 'V' },
      { key: 'DCVOLT3', label: 'DC Voltage 3', color: '#a855f7', unit: 'V' },
      { key: 'DCVOLT4', label: 'DC Voltage 4', color: '#eab308', unit: 'V' }
    ]
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000); // Refresh every 30 seconds
    return () => clearInterval(interval);
  }, [timeRange]); // Refetch when timeRange changes

  const fetchData = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${url}/exampleInv?range=${timeRange}&mac=${mac}`);
      const result = await response.json();
      
      if (result.success) {
        // Format data for chart
        const formattedData = result.data.map(item => ({
          ...item,
          timestamp: formatTimestamp(item.server_datetime, timeRange),
          fullTime: new Date(item.server_datetime).toLocaleString()
        }));
        console.log('Fetched data:', formattedData.length);
        setData(formattedData);
        setError(null);
      } else {
        setError('Failed to fetch data');
      }
    } catch (err) {
      setError('Error connecting to server');
      console.error('Error fetching data:', err);
    } finally {
      setLoading(false);
    }
  };

  const formatTimestamp = (timestamp, range) => {
    const date = new Date(timestamp);
    if (range === 'today') {
      return date.toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit',
        hour12: false 
      });
    } else {
      return date.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric',
        hour: '2-digit'
      });
    }
  };

  const handleParamToggle = (param) => {
    setSelectedParams(prev => 
      prev.includes(param) 
        ? prev.filter(p => p !== param)
        : [...prev, param]
    );
  };

  const getActiveParameters = () => {
    return selectedParams.flatMap(group => parameterGroups[group] || []);
  };

  const getLatestValue = (key) => {
    if (data.length === 0) return 'N/A';
    const latest = data[data.length - 1];
    return latest[key] !== null && latest[key] !== undefined ? latest[key] : 'N/A';
  };
  console.log('data',data[0]);
  return (
    // DARK MODE TO LIGHT MODE CHANGES:
    // 1. Background gradient: from-slate-900 via-slate-800 to-slate-900 -> from-slate-100 via-white to-slate-100
    // 2. Text colors: text-white/text-slate-300/text-slate-400 -> text-gray-800/text-gray-600/text-gray-500
    // 3. Card backgrounds: bg-slate-800/50, border-slate-700 -> bg-white/70, border-gray-300
    // 4. Time range/Parameter buttons (unselected): bg-slate-700/text-slate-300/hover:bg-slate-600 -> bg-gray-200/text-gray-700/hover:bg-gray-300
    // 5. Chart colors: stroke/tick="#94a3b8" (slate-400 equivalent), CartesianGrid="#334155" (slate-700), Tooltip bg/border="#1e293b"/"#334155" (slate-800/slate-700), Legend color="#f1f5f9" (slate-100)
    //    -> stroke/tick="#64748b" (slate-500), CartesianGrid="#cbd5e1" (slate-300), Tooltip bg/border="#f8fafc"/"#cbd5e1" (slate-50/slate-300), Legend color="#334155" (slate-800)
    
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-white to-slate-100 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
   

        {/* Time Range Selection */}
        <div className="bg-white/70 backdrop-blur-sm rounded-xl p-6 mb-6 border border-gray-300 shadow-md">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold text-gray-800"></h2>
            <div className="flex gap-2">
              <button
                onClick={() => setTimeRange('today')}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all duration-200 ${
                  timeRange === 'today'
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30'
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                <Clock className="w-4 h-4" />
                Today
              </button>
              <button
                onClick={() => setTimeRange('week')}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all duration-200 ${
                  timeRange === 'week'
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30'
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                <Calendar className="w-4 h-4" />
                This Week
              </button>
            </div>
          </div>

          {/* Parameter Selection */}
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Select Parameters</h2>
          <div className="flex flex-wrap gap-3">
            {Object.keys(parameterGroups).map(param => (
              <button
                key={param}
                onClick={() => handleParamToggle(param)}
                className={`px-6 py-3 rounded-lg font-medium transition-all duration-200 ${
                  selectedParams.includes(param)
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30 scale-105'
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                {param}
              </button>
            ))}
          </div>
        </div>

        {/* Stats Cards */}
        {selectedParams.length > 0 && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            {getActiveParameters().slice(0, 4).map(param => (
              <div key={param.key} className="bg-white/70 backdrop-blur-sm rounded-xl p-4 border border-gray-300 shadow-md">
                <div className="text-gray-600 text-sm mb-1">{param.label}</div>
                <div className="text-2xl font-bold text-gray-800">
                  {getLatestValue(param.key)}
                  <span className="text-sm text-gray-500 ml-1">{param.unit}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Chart */}
        <div className="bg-white/70 backdrop-blur-sm rounded-xl p-6 border border-gray-300 shadow-md">
          {loading && data.length === 0 ? (
            <div className="flex items-center justify-center h-96">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div> {/* Changed border-blue-400 to 600 */}
                <p className="text-gray-600">Loading data...</p>
              </div>
            </div>
          ) : error ? (
            <div className="flex items-center justify-center h-96">
              <div className="text-center">
                <p className="text-red-600 mb-2">{error}</p> {/* Changed text-red-400 to 600 */}
                <button 
                  onClick={fetchData}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  Retry
                </button>
              </div>
            </div>
          ) : selectedParams.length === 0 ? (
            <div className="flex items-center justify-center h-96">
              <p className="text-gray-600">Please select at least one parameter to display</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={data}>
                <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" />
                <XAxis
                    dataKey="timestamp"
                    stroke="#64748b"
                    tick={{ fill: '#64748b', fontSize: 12, angle: -10, textAnchor: 'end' }}
                    height={60}
                />
                <YAxis
                    stroke="#64748b"
                    tick={{ fill: '#64748b', fontSize: 12 }}
                />
                 
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#f8fafc', // slate-50 equivalent
                    border: '1px solid #cbd5e1', // slate-300 equivalent
                    borderRadius: '8px'
                  }}
                  labelStyle={{ color: '#334155' }} // slate-800 equivalent
                />
                <Legend
                  className='mt-4'
                  iconSize={10}
                  fontSize={10}
                  wrapperStyle={{ color: '#334155', fontSize: '10px' }} // slate-800 equivalent
                />
                {getActiveParameters().map(param => (
                  <Line
                    key={param.key}
                    className={'text-[10px]'}
                    type="monotone"
                    dataKey={param.key}
                    stroke={param.color}
                    name={`${param.label} (${param.unit})`}
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 6 }}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Footer Info */}
        <div className="mt-6 text-center text-gray-500 text-sm">
          <p>Last updated: {data.length > 0 ? data[data.length - 1]?.fullTime : 'N/A'}</p>
          <p>Showing {timeRange === 'today' ? "today's" : "this week's"} data ({data.length} readings)</p>
        </div>
      </div>
    </div>
  );
};

export default InverterDashboard;