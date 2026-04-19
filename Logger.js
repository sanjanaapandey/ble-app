import React, { useEffect, useState } from 'react';
import { Wifi, Clock, Zap, Settings, HardDrive, MapPin, Code } from 'lucide-react';

const Logger = ({ loggerData }) => {
    // The data object remains unchanged.
    const [data, setData] = useState({});
    const [deviceType, setDeviceType] = useState(null);

    useEffect(() => {
        if (loggerData && loggerData.length > 0) {
            setData(loggerData[0]);
            setDeviceType(loggerData[0]['phase']);
            console.log('deviceType', deviceType);

        }
    }, [loggerData]);


    const formatDateTime = (dateString) => {
        if (!dateString) return 'N/A';
        console.log('datestring', dateString) //2025-10-06T16:21:02.507Z
        let dateStr =  dateString ? dateString.split('T').join(' ') : '-'
        return dateStr;
        // const date = new Date(dateString);
        // return isNaN(date.getTime()) ? 'Invalid Date' : date.toLocaleString();
    };

    const getSignalStrength = (signal) => {
        if (signal >= 70) return { color: 'text-green-500', label: 'Excellent' };
        if (signal >= 50) return { color: 'text-yellow-500', label: 'Good' };
        if (signal >= 30) return { color: 'text-orange-500', label: 'Fair' };
        return { color: 'text-red-500', label: 'Poor' };
    };

    const signalInfo = getSignalStrength(data.SIGNAL);

    // A compact row for displaying a single data point
    const CompactDataRow = ({ label, value, icon: Icon, highlight = false }) => {
        const displayValue = value === null || value === '' ? 'N/A' : value;
        return (
            <div className="flex items-center text-xs py-0.5 px-1 md:py-1">
                <div className="flex items-center w-24 sm:w-28 flex-shrink-0">
                    {Icon && <Icon className="w-3 h-3 text-gray-500 mr-1" />}
                    <span className="font-medium text-gray-600 truncate">{label}:</span>
                </div>
                <span className={`font-mono truncate ${highlight ? 'text-blue-600 font-semibold' : 'text-gray-800'}`}>
                    {displayValue}
                </span>
            </div>
        );
    };

    // A compact card to group related data
    const CompactCard = ({ title, children, icon: Icon, className = "" }) => (
        <div className={`bg-white border border-2 border-orange-300 shadow-2xl backdrop-blur-md  rounded-lg shadow-sm p-2 border border-gray-100 h-full ${className}`}>
            <div className="flex items-center mb-1 border-b pb-1">
                <Icon className="w-4 h-4 text-blue-600 mr-2" />
                <h3 className="text-sm font-semibold text-gray-800 truncate">{title}</h3>
            </div>
            {children}
        </div>
    );

    return (
        // The main container is set to h-screen and overflow-hidden to prevent scrolling.
        <div className="h-screen text-gray-800 flex flex-col font-sans p-2">

            {/* Header */}
            <div className="flex items-center justify-between p-2  rounded-lg shadow-sm mb-2 border border-gray-100">
                <div className="flex items-center space-x-2">
                    <h1 className="text-sm md:text-md font-bold text-gray-900 truncate">
                        Grid-Tie Inverter Logger
                    </h1>
                    <span className="text-xs text-blue-600 bg-blue-100 rounded-full px-2 py-0.5 font-semibold hidden sm:inline">
                        ID: {data.id}
                    </span>
                    <span className="text-xs text-green-600 bg-green-100 rounded-full px-2 py-0.5 font-semibold hidden sm:inline">
                        {data.phase}
                    </span>
                </div>
                <div className="text-right text-xs text-gray-600 truncate">
                    <p className="font-semibold">Last Updated</p>
                    <p className="font-mono">{formatDateTime(data.server_datetime)}</p>
                </div>
            </div>

            {/* Quick Stats - made more compact */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-2">
                <div className="flex flex-col items-center justify-center p-2 bg-orange-100 rounded-lg shadow-sm border border-gray-100 text-center">
                    <Wifi className={`w-5 h-5 ${signalInfo.color}`} />
                    <span className="text-xs font-semibold mt-1 truncate">{data.SIGNAL}%</span>
                    <span className="text-xs text-gray-500 leading-none truncate">{signalInfo.label}</span>
                </div>
                <div className="flex flex-col items-center justify-center p-2 bg-blue-100 rounded-lg shadow-sm border border-gray-100 text-center">
                    <Clock className="w-5 h-5 text-blue-500" />
                    <span className="text-xs font-semibold mt-1 truncate">{data.INTRVL}s</span>
                    <span className="text-xs text-gray-500 leading-none truncate">Interval</span>
                </div>
                <div className="flex flex-col items-center justify-center p-2 bg-purple-100 rounded-lg shadow-sm border border-gray-100 text-center">
                    <Zap className="w-5 h-5 text-purple-500" />
                    <span className="text-xs font-semibold mt-1 truncate">{data.INVTRSRNO || 'N/A'}</span>
                    <span className="text-xs text-gray-500 leading-none truncate">Inverter S/N</span>
                </div>
                <div className="flex flex-col items-center justify-center p-2 bg-green-100 rounded-lg shadow-sm border border-gray-100 text-center">
                    <HardDrive className="w-5 h-5 text-indigo-500" />
                    <span className="text-xs font-semibold mt-1 truncate">{data.MAC}</span>
                    <span className="text-xs text-gray-500 leading-none truncate">MAC Address</span>
                </div>
            </div>

            {/* Main Content Grid - using a denser layout */}
            <div className="flex-1 overflow-auto p-1 -m-1"> {/* This div allows for internal scrolling if needed on very small screens, while the outer container prevents it */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2">
                    {/* Network & Device */}
                    <CompactCard title="Network & Device" icon={HardDrive}>
                        <CompactDataRow label="ID" value={data.id} />
                        <CompactDataRow label="MAC" value={data.MAC} highlight />
                        <CompactDataRow label="SSID" value={data.SSID} />
                        <CompactDataRow label="Signal" value={`${data.SIGNAL}%`} />
                        <CompactDataRow label="Interval" value={`${data.INTRVL}s`} />
                        <CompactDataRow label="Model" value={data.phase} />
                    </CompactCard>

                    {/* Firmware Versions */}
                     {deviceType && deviceType === "ThinkPower_1_3" && (
                        // deviceType &&(

                        <CompactCard title="Firmware" icon={Code}>
                            <CompactDataRow label="Protocol Ver" value={data.PROVER} />
                            <CompactDataRow label="Controller Form Ver" value={data.CNTFWVR} />
                            <CompactDataRow label="Hardware Ver" value={data.HARDVR} />
                            {/* <CompactDataRow label="Model" value={data.MODEL} /> */}
                        </CompactCard>
                    )
                    }


                    {deviceType && deviceType === "GTI_Abore_3phase" && (
                        // deviceType &&(

                        <CompactCard title="Firmware" icon={Code}>
                            <CompactDataRow label="INV Hardware Ver" value={data.INVHWDVR} />
                            <CompactDataRow label="INV Protocol Ver" value={data.INVPROTVR} />
                            <CompactDataRow label="INV Master Ver" value={data.INVMSTRFWVR} />
                            <CompactDataRow label="INV Slave Ver" value={data.INVSLAVFWVR} />
                            <CompactDataRow label="INV HMI Ver" value={data.INVHMISOFT} />
                            <CompactDataRow label="INV CPCL Ver" value={data.INVCPLDSOFT} />
                            {/* <CompactDataRow label="Model" value={data.MODEL} /> */}
                        </CompactCard>
                    )
                    }

                    {deviceType && deviceType === "GTI_1_3" && (
                        // deviceType &&(

                        <CompactCard title="Firmware" icon={Code}>
                            <CompactDataRow label="Protocol Ver" value={data.PROVER} />
                            <CompactDataRow label="Controller Ver" value={data.CNTFWVR} />
                            <CompactDataRow label="Communication Ver" value={data.COMFWVR} />
                            
                            {/* <CompactDataRow label="Model" value={data.MODEL} /> */}
                        </CompactCard>
                    )
                    }

                    {/* Inverter Details */}
                    {/* <CompactCard title="Inverter Details" icon={Zap}>
                        <CompactDataRow label="S/N" value={data.INVTRSRNO} highlight />
                        <CompactDataRow label="Firmware" value={data.INVTRFRMVE} />
                        <CompactDataRow label="Hardware" value={data.INVHWDVR} />
                        <CompactDataRow label="Protocol" value={data.INVPROTVR} />
                        <CompactDataRow label="Master FW" value={data.INVMSTRFWVR} />
                        <CompactDataRow label="Slave FW" value={data.INVSLAVFWVR} />
                    </CompactCard> */}

                    {/* Advanced Firmware Details */}
                    {/* <CompactCard title="Advanced FW" icon={Settings}>
                        <CompactDataRow label="HMI Soft" value={data.INVHMISOFT} />
                        <CompactDataRow label="CPLD Soft" value={data.INVCPLDSOFT} />
                        <CompactDataRow label="PR FW" value={data.PRFWVER} />
                        <CompactDataRow label="PR BD Ver" value={data.PRBDVER} />
                        <CompactDataRow label="SB FW" value={data.SBFWVER} />
                        <CompactDataRow label="SB BD Ver" value={data.SBBDVER} />
                        <CompactDataRow label="CM FW" value={data.CMFWVER} />
                        <CompactDataRow label="CM BD Ver" value={data.CMBLDVER} />
                    </CompactCard> */}

                    {/* Timestamps & Location */}
                    {/* <CompactCard title="Timestamps & Location" icon={Clock}>
                        <CompactDataRow label="GSM" value={formatDateTime(data.gsm_datetime)} />
                        <CompactDataRow label="Server" value={formatDateTime(data.server_datetime)} />
                        <CompactDataRow label="Lat" value={data.lat} />
                        <CompactDataRow label="Lon" value={data.lon} />
                    </CompactCard> */}
                </div>
            </div>
        </div>
    );
};

export default Logger;
