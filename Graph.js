import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { getIMEIFromPlant } from '../api/mockApis';
import {url} from '../constants/serverInfo'

// An array of month names for display on the chart's X-axis
const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];



const PowerChart = ({ DEVICE_ID }) => {
    console.log('Rendering PowerChart with DEVICE_ID:', DEVICE_ID);
    const [activeType, setActiveType] = useState('CURRENT');
    const [chartData, setChartData] = useState([]);
    const [loading, setLoading] = useState(true); // Start with loading true initially
    const [error, setError] = useState(null);
    const [IMEI, setIMEI] = useState(null);

    // --- EFFECT 1: Get IMEI from DEVICE_ID ---
    // This effect runs only when DEVICE_ID changes.
    useEffect(() => {
        const getIMEI = async () => {
            if (!DEVICE_ID) {
                setIMEI(null); // Clear IMEI if device id is removed
                return;
            }
            // Set loading state for the IMEI fetch process
            setLoading(true);
            setError(null);
            try {
                console.log('Fetching IMEI for device id:', DEVICE_ID);
                const getRes = await getIMEIFromPlant({ plantId: DEVICE_ID });
                if (getRes.data && getRes.data.length > 0) {
                    const fetchedIMEI = getRes.data[0].IMEI;
                    console.log('Successfully fetched IMEI:', fetchedIMEI);
                    setIMEI(fetchedIMEI);
                } else {
                    throw new Error("No IMEI found for the given device ID.");
                }
            } catch (err) {
                console.error('Error fetching IMEI:', err);
                setError('Could not fetch device details (IMEI).');
                setLoading(false); // Stop loading on error
            }
        };

        getIMEI();

    }, [DEVICE_ID]); 

   useEffect(() => {
    // Helper function to format date
    const formatDate = (date) => date.toISOString().split('T')[0];
    
    // 1. New function to get parameters as a plain object for JSON body
    const getApiParams = () => {
        const now = new Date();
        const params = {
            IMEI: IMEI,         // Pass IMEI
            activeType: activeType, // Pass activeType
            FromDate: null,
            ToDate: null
        };

        // Date logic remains similar, but we store the dates in the object
        switch (activeType) {
            case 'CURRENT':
                params.FromDate = formatDate(now);
                params.ToDate = formatDate(now);
                break;
            case 'DAY':
                const firstDayOfMonth = formatDate(new Date(now.getFullYear(), now.getMonth()-1, 1));
                const lastDayOfMonth = formatDate(new Date(now.getFullYear(), now.getMonth() + 1, 0));
                params.FromDate = firstDayOfMonth;
                params.ToDate = lastDayOfMonth;
                break;
            case 'MONTH':
                const monthS = formatDate(new Date(now.getFullYear(), now.getMonth(), 2));
                const monthE = formatDate(new Date(now.getFullYear(), now.getMonth() + 1, 0));
                params.FromDate = monthS;
                params.ToDate = monthE;
                break;
            default:
                break;
        }
        return params;
    };

    const fetchGraphData = async () => {
        if (!IMEI) {
            if (!DEVICE_ID) {
                setLoading(false);
            }
            return;
        }
        setLoading(true);
        setError(null);

        // 2. CHANGE: Point to your new backend proxy endpoint
        // const PROXY_URL = 'http://eastmanone.com:8000/api/fetch-graph-data';
        
        const USER_AUTH_TOKEN = 'mySuperSecretToken123!@#11'; 

        try {
            let finalData = [];
            let totalGen = '';

            if (activeType === 'YEAR') {
                const currentYear = new Date().getFullYear();
                const yearsToFetch = [currentYear, currentYear - 1, currentYear - 2];

                const promises = yearsToFetch.map(year => {
                    // For YEAR, we still need to calculate year-specific dates
                    const yearParams = {
                        IMEI: IMEI,
                        activeType: 'YEAR',
                        FromDate: `${year}-01-01`,
                        ToDate: `${year}-12-31`
                    };

                    return fetch(`${url}/fetch-graph-data`, {
                        method: 'POST',
                        headers: { 
                            'Content-Type': 'application/json',
                            // Add user authentication header if needed
                            'Authorization': `Bearer ${USER_AUTH_TOKEN}` 
                        },
                        // 4. Send the parameters as JSON
                        body: JSON.stringify(yearParams), 
                    }).then(res => res.json());
                });

                const results = await Promise.all(promises);

                const combinedList = results.flatMap(result => result.List || []);
                finalData = combinedList
                    .map(item => ({ name: item.KEY, power: parseFloat(item.VALUE) }))
                    .sort((a, b) => a.name - b.name);
                
                totalGen = 'N/A';

            } else {
                // 5. For non-YEAR requests, use the calculated parameters
                const params = getApiParams();

                const response = await fetch(`${url}/fetch-graph-data`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${USER_AUTH_TOKEN}`
                    },
                    // 6. Send the parameters as JSON
                    body: JSON.stringify(params),
                });

                if (!response.ok) throw new Error(`HTTP error! Status: ${response.status}`);

                const data = await response.json();
                if (data.success !== "1" || !data.List) throw new Error('API returned an error or invalid data');

                finalData = data.List.map(item => ({
                    // Assuming MONTH_NAMES is available in this scope
                    name: activeType === 'MONTH' ? MONTH_NAMES[item.KEY - 1] : item.KEY,
                    power: parseFloat(item.VALUE),
                }));
                console.log('finalData', finalData);
                totalGen = data.TotalGeneration || '';
            }

            setChartData(finalData);

        } catch (err) {
            console.error('Error fetching graph data:', err);
            setError(err.message);
            setChartData([]);
        } finally {
            setLoading(false);
        }
    };

    fetchGraphData();

}, [IMEI, activeType, DEVICE_ID]); 
    // ... The JSX for rendering the component remains the same ...
    const renderContent = () => {
        if (loading) {
            return <div className="flex justify-center items-center h-full text-gray-500">Loading data... ⏳</div>;
        }
        if (error) {
            return <div className="flex justify-center items-center h-full text-red-500">Error: {error} 😟</div>;
        }
        if (chartData.length === 0) {
            return <div className="flex justify-center items-center h-full text-gray-500">No data available for this period.</div>;
        }
        return (
            <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} label={{ value: 'Generation (kWh)', angle: -90, position: 'insideLeft' }} />
                    <Tooltip
                        contentStyle={{
                            backgroundColor: 'rgba(255, 255, 255, 0.8)',
                            borderRadius: '0.5rem',
                            border: '1px solid #ccc'
                        }}
                    />
                    <Legend />
                    <Bar dataKey="power" name="Power Generation" fill="#4ade80" radius={[4, 4, 0, 0]} />
                </BarChart>
            </ResponsiveContainer>
        );
    };

    const viewTypes = ['CURRENT', 'DAY', 'MONTH', 'YEAR'];

    return (
        <div className="p-4 mt-6 sm:p-6 md:p-8 bg-gray-50 rounded-lg shadow-lg font-sans">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">Power Generation Dashboard 📊</h2>
            
            {/* Conditional rendering for buttons based on having an IMEI */}
            {IMEI && !loading && !error && (
            <>
                <div className="flex flex-wrap gap-2 mb-6">
                    {viewTypes.map((type) => (
                        <button
                            key={type}
                            onClick={() => setActiveType(type)}
                            className={`px-4 py-2 text-sm font-semibold rounded-md transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 ${activeType === type
                                ? 'bg-green-500 text-white shadow'
                                : 'bg-white text-gray-700 hover:bg-gray-100 border'
                                }`}
                        >
                            {type.charAt(0) + type.slice(1).toLowerCase()}
                        </button>
                    ))}
                </div>
            </>
            )}

            <div className="w-full h-[50vh] min-h-[300px] bg-white p-4 rounded-md shadow-inner">
                {renderContent()}
            </div>
            
            {/* {(summary.total || summary.today) && activeType !== 'YEAR' && (
                <div className="mt-4 text-center text-sm text-gray-600">
                    <span><strong>Total Generation:</strong> {summary.total}</span>
                    <span className="mx-4">|</span>
                    <span><strong>Today's Generation:</strong> {summary.today}</span>
                </div>
            )} */}
        </div>
    );
};

export default PowerChart;