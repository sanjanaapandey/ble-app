import React, { useEffect, useState } from 'react';
import { FiInfo, FiRefreshCw, FiWind, FiSunrise, FiSunset, FiCloud, FiCloudRain } from 'react-icons/fi';
import { BsFillCloudSunFill } from 'react-icons/bs';
import { useParams } from 'react-router-dom';
import { fetchPlantInfoFromPlantId } from '../api/mockApis';
import Graph from './Graph';
import {url} from '../constants/serverInfo'

const solarPanelsImage = 'https://images.unsplash.com/photo-1509391366360-2e959784a276?q=80&w=2070&auto=format&fit=crop';

const InfoCard = ({ title, value }) => (
  <div className="flex justify-between items-center py-3 border-b border-gray-200 text-sm">
    <span className="text-gray-500">{title}</span>
    <span className="font-medium text-gray-800">{value}</span>
  </div>
);

const ProductionStat = ({ label, value }) => (
  <div className="bg-gray-50 p-4 rounded-lg text-center lg:text-left">
    <p className="text-sm text-gray-500">{label}</p>
    <p className="font-bold text-lg text-gray-800">{value}</p>
  </div>
);

const ForecastDay = ({ day, date, temp, Icon }) => (
  <div className="flex flex-col items-center gap-2 text-sm">
    <p className="text-gray-500">{day}</p>
    <Icon className="text-blue-400 text-2xl" />
    <p className="font-semibold text-gray-800">{date}</p>
    <p className="text-gray-500">{temp}</p>
  </div>
);

// Skeleton Loader Components
const SkeletonCard = ({ className = "" }) => (
  <div className={` rounded-xl shadow-md animate-pulse ${className}`}>
    <div className="bg-gray-300 h-40 rounded-t-lg"></div>
    <div className="p-5 space-y-4">
      {[...Array(4)].map((_, i) => (
        <div key={i} className="flex justify-between items-center">
          <div className="h-4 bg-gray-200 rounded w-1/3"></div>
          <div className="h-4 bg-gray-200 rounded w-1/4"></div>
        </div>
      ))}
    </div>
  </div>
);

const SkeletonProductionCard = () => (
  <div className=" p-6 rounded-xl shadow-lg border border-gray-100 animate-pulse">
    {/* Header Skeleton */}
    <div className="flex justify-between items-center mb-6 border-b pb-4">
      <div className="h-8 bg-gray-200 rounded w-1/3"></div>
      <div className="h-6 w-6 bg-gray-200 rounded-full"></div>
    </div>
    
    {/* Device Details Skeleton */}
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 p-4 border-b pb-6 mb-6">
      <div className="md:col-span-1 border-r md:pr-6 space-y-3">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-4 bg-gray-200 rounded w-full"></div>
        ))}
      </div>
      <div className="md:col-span-2 flex flex-col justify-center items-start pl-6 space-y-3">
        <div className="h-6 bg-gray-200 rounded w-1/2"></div>
        <div className="h-16 bg-gray-200 rounded w-3/4"></div>
        <div className="h-4 bg-gray-200 rounded w-1/3"></div>
      </div>
    </div>
    
    {/* Production Stats Skeleton */}
    <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-4">
      {[...Array(4)].map((_, i) => (
        <div key={i} className="bg-gray-50 p-4 rounded-lg text-center">
          <div className="h-4 bg-gray-200 rounded w-3/4 mx-auto mb-2"></div>
          <div className="h-6 bg-gray-200 rounded w-1/2 mx-auto"></div>
        </div>
      ))}
    </div>
  </div>
);

const SkeletonGraph = () => (
  <div className=" p-6 rounded-xl shadow-lg border border-gray-100 mt-6 animate-pulse">
    <div className="flex justify-between items-center mb-6">
      <div className="h-6 bg-gray-200 rounded w-1/4"></div>
      <div className="h-10 bg-gray-200 rounded w-32"></div>
    </div>
    <div className="h-64 bg-gray-200 rounded-lg"></div>
  </div>
);

export default function SolarDashboard() {
  console.log('Rendering PlantInfo component');
  const [plantData, setPlantData] = useState(null);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const { plantId } = useParams();
  
  

  useEffect(() => {
    const getPlantData = async (id) => {
      try {
        let plantData = await fetchPlantInfoFromPlantId(id);
        console.log('Plant Data:', plantData);
        setPlantData(plantData?.plants.length > 0 ? plantData.plants[0] : {});
      } catch (error) {
        console.error('Error fetching plant data:', error);
      }
    }

    const fetchDeviceDashboardData = async (plantId) => {
      if (!plantId) {
        console.warn('plantId (device_id) missing. Aborting fetch.');
        setLoading(false);
        return;
      }

      setLoading(true);

      try {
        const params = {
          plantId: plantId,
        };

        const response = await fetch(`${url}/fetch-device-dashboard`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(params),
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.message || `HTTP error! Status: ${response.status}`);
        }

        const data = await response.json();
        console.log('data', data);
        
        if (data && Object.keys(data).length > 0) {
          setData(data);
        } else {
          setData(null);
        }

      } catch (err) {
        console.error('Error fetching dashboard data:', err);
        setData(null);
      } finally {
        setLoading(false);
      }
    };

    const fetchData = async () => {
      setLoading(true);
      if(plantId){
        await getPlantData(plantId);
        await fetchDeviceDashboardData(plantId);
        console.log('Fetching data for plantId:', plantId);
      }
    };

    fetchData();
  }, [plantId]);

  // Show skeleton loader while loading
  if (loading) {
    return (
      <div className="bg-gray-100 min-h-screen p-4 sm:p-6 lg:p-8 font-sans">
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-4 gap-6">
          <SkeletonCard className="lg:col-span-2 xl:col-span-2" />
          {/* Middle Column: Production Skeleton */}
          <SkeletonProductionCard className="lg:col-span-2 xl:col-span-4 w-full" />
        </div>
        
        {/* Graph Skeleton */}
        <SkeletonGraph />
      </div>
    );
  }

  // Show error state if no data
  if (!data) {
    return (
      <div className="bg-gray-100 min-h-screen p-4 sm:p-6 lg:p-8 font-sans flex items-center justify-center">
        <div className=" p-8 rounded-xl shadow-lg text-center">
          <div className="text-6xl mb-4">⚠️</div>
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Unable to Load Data</h2>
          <p className="text-gray-600 mb-4">There was a problem loading the solar dashboard data.</p>
          <button 
            onClick={() => window.location.reload()}
            className="bg-blue-500 hover:bg-blue-600 text-white px-6 py-2 rounded-lg transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  // Render actual data
  return (
    <div className=" min-h-screen p-4 sm:p-6 lg:p-8 font-sans">
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-4 gap-6">

        {/* Left Column: Plant Info */}
        <div className="lg:col-span-2 xl:col-span-2 bg-white p-5 rounded-xl shadow-md">
          <div className="relative mb-4">
            <img src={solarPanelsImage} alt="Solar Panels" className="rounded-lg w-full h-40 object-cover" />
            <span className="absolute top-2 left-2 bg-blue-500 text-white text-xs font-bold px-3 py-1 rounded-full">Cover</span>
          </div>
          <div className="space-y-2">
            <InfoCard title="Address" value={plantData?.Address ? plantData.Address : 'N/A'} />
            <InfoCard title="Plant Type" value={plantData?.ProductType ? plantData.ProductType : 'N/A'} />
            <InfoCard title="System Type" value={plantData?.systemType ? plantData.systemType : 'N/A'} />
            <InfoCard title="Logger Status" value={plantData?.LoggerStatus ? plantData.LoggerStatus : 'N/A'} />
          </div>
        </div>

        {/* Middle Column: Production */}
        <div className="lg:col-span-2 xl:col-span-2 bg-white p-6 rounded-xl shadow-lg border border-gray-100">
            {/* CARD HEADER */}
            <div className="flex justify-between items-center mb-6 border-b pb-4">
              <h2 className="text-2xl font-bold text-gray-800">
                Production Overview
              </h2>
              <FiInfo className="text-gray-400 w-6 h-6 cursor-pointer hover:text-blue-500 transition-colors" />
            </div>

            {/* DEVICE DETAILS & CAPACITY SECTION */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 p-4 border-b pb-6 mb-6">
                
                {/* 1. Device Info Block (Left Column) */}
                <div className="md:col-span-1 border-r md:pr-6">
                    <p className="text-gray-500 text-sm font-medium">Device: <span className="text-gray-800 font-semibold">{data.DeviceID}</span></p>
                    <p className="text-gray-500 text-sm font-medium">Customer: <span className="text-gray-800 font-semibold">{data.ProductName}</span></p>
                    <p className="text-gray-500 text-sm font-medium">Type: <span className="text-gray-800 font-semibold">{data.ProductType}</span></p>
                    <p className="text-gray-500 text-sm font-medium">Installed: <span className="text-gray-800 font-semibold">{data.OperatingDate}</span></p>
                </div>

                {/* 2. Main Capacity/Status Block (Middle/Right Column) */}
                <div className="md:col-span-2 flex flex-col justify-center items-start pl-6">
                    <p className="text-gray-500 text-lg">Installation Capacity</p>
                    <p className="text-5xl font-extrabold text-green-600 mt-1">
                        {plantData?.InstalltionCapacity || 'N/A'} 
                        <span className="text-3xl font-medium ml-2 text-green-500">kWp</span>
                    </p>
                    <p className="text-xs mt-2 text-gray-400">Status: <span className="text-green-500 font-semibold">Online</span></p>
                </div>
            </div>

            {/* PRODUCTION METRICS GRID */}
            <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-4">
                <ProductionStat 
                    label="Today's Generation" 
                    value={data.TodayGeneration || '0.0 KWh'} 
                />
                <ProductionStat 
                    label="Monthly Generation" 
                    value={data.MonthlyGeneration || '0.0 MWh'} 
                />
                <ProductionStat 
                    label="Yearly Generation" 
                    value={data.YearlyGeneration || '0.0 MWh'} 
                />
                <ProductionStat 
                    label="Lifetime Generation" 
                    value={data.LifetimeGeneration || '0.0 MWh'} 
                />
            </div>
        </div>
      </div>

      <Graph DEVICE_ID={plantId} />
    </div>
  );
}