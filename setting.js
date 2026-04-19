import React, { useState } from 'react';
import { toast } from 'react-toastify';

// A visually improved Dropdown component
const Dropdown = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [selectedOption, setSelectedOption] = useState(null);

    const options = ['LFP', 'NMC'];

    const handleOptionClick = (option) => {
        setSelectedOption(option);
        setIsOpen(false);
    };

    const toggleDropdown = () => setIsOpen(!isOpen);
    
    // An API call or other logic would go here
    const handleBatteryTypeChange = () => {
        if (selectedOption) {
            console.log('Changing battery type to:', selectedOption);
            toast.success(`Battery type set to ${selectedOption}`);
        } else {
            toast.warn('Please select a battery type first.');
        }
    };

    return (
        <div className="relative w-full text-left flex items-center gap-4">
            {/* Dropdown Button */}
            <div className="flex-grow">
                <button
                    type="button"
                    className="inline-flex items-center justify-between w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-4 py-3 text-sm font-medium text-slate-700 dark:text-slate-200 shadow-sm hover:bg-slate-50 dark:hover:bg-slate-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-100 dark:focus:ring-offset-slate-800 focus:ring-indigo-500 transition-all duration-150"
                    onClick={toggleDropdown}
                    aria-haspopup="true"
                    aria-expanded={isOpen}
                >
                    {selectedOption || 'Select Battery Type'}
                    <svg
                        className={`-mr-1 ml-2 h-5 w-5 text-slate-400 transition-transform duration-200 ${isOpen ? 'transform rotate-180' : ''}`}
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                        aria-hidden="true"
                    >
                        <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                    </svg>
                </button>

                {/* Dropdown Panel */}
                {isOpen && (
                    <div
                        className="origin-top-right absolute right-0 mt-2 w-full rounded-md shadow-lg bg-white dark:bg-slate-800 ring-1 ring-black ring-opacity-5 focus:outline-none z-10"
                        role="menu"
                        aria-orientation="vertical"
                    >
                        <div className="py-1" role="none">
                            {options.map((option) => (
                                <a
                                    href="#"
                                    key={option}
                                    onClick={(e) => {
                                        e.preventDefault();
                                        handleOptionClick(option);
                                    }}
                                    className="block px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-indigo-500 hover:text-white"
                                    role="menuitem"
                                >
                                    {option}
                                </a>
                            ))}
                        </div>
                    </div>
                )}
            </div>

            {/* Change Button for the Dropdown */}
            <button
                onClick={handleBatteryTypeChange}
                className="px-5 py-2.5 bg-indigo-600 text-white font-semibold rounded-lg shadow-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors duration-200 whitespace-nowrap"
            >
                Change
            </button>
        </div>
    );
};


// Main Settings Component with improved styling
const Setting = ({ volatage, temp, current, cell, cells, batteryAh, setVoltage, setTemp, setCurrent, setCell, setCells, setBatteryAh }) => {

    const voltageFields = [
        { key: 'cellOverVoltage', label: 'Cell Overvoltage', min: 1000, max: 5001, unit: 'mV' },
        { key: 'cellUnderVoltage', label: 'Cell Undervoltage', min: 1000, max: 5001, unit: 'mV' },
        { key: 'packOverVoltage', label: 'Pack Overvoltage', min: 0, max: 999, unit: 'V' },
        { key: 'packUnderVoltage', label: 'Pack Undervoltage', min: 0, max: 999, unit: 'V' }
    ];
    
    // A reusable button component for consistency
    const ActionButton = ({ onClick, children }) => (
        <button
            onClick={onClick}
            className="ml-4 px-5 py-2 bg-indigo-600 text-white font-semibold rounded-lg shadow-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors duration-200"
        >
            {children || 'Change'}
        </button>
    );

    // A reusable input field for consistency
    const InputField = ({ type = "number", value, onChange, placeholder, min, max }) => (
        <input
            type={type}
            min={min}
            max={max}
            value={value}
            onChange={onChange}
            placeholder={placeholder}
            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
        />
    );

    // ... (Your handler functions like handleSubmit, handleSubmitTemp, etc. remain unchanged)
    
    // Placeholder functions for handlers to make the component runnable
    const handleSubmit = (key) => toast.info(`Submitting ${key}...`);
    const handleSubmitTemp = (key) => toast.info(`Submitting ${key}...`);
    const handleSubmitMainCurrent = (key) => toast.info(`Submitting ${key}...`);
    const handleSubmitCurrent = (key) => toast.info(`Submitting ${key}...`);
    const handleNumOfSellSet = () => toast.info(`Setting number of cells to ${cells}`);
    const handleBatteryAh = () => toast.info(`Setting battery AH to ${batteryAh}`);


    return (
        // Main container with a subtle background color
        <div className="bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 font-sans p-4">
            <div className="max-w-4xl mx-auto p-4 md:p-6 my-8">
                <h1 className="text-2xl font-bold text-slate-900 dark:text-white mb-8 text-center">BMS Configuration</h1>

                {/* Card for each settings group */}
                <div className="bg-white dark:bg-slate-800/50 rounded-xl shadow-lg border border-transparent dark:border-slate-700 p-6 mb-8">
                    <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-6 border-b border-slate-200 dark:border-slate-700 pb-3">Battery Settings</h2>
                    {/* Using grid for a cleaner, responsive layout */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
                        <div>
                            <label className="block text-sm font-medium mb-2">Number of Cells</label>
                            <div className="flex items-center">
                                <InputField
                                    value={cells}
                                    onChange={(e) => setCells(e.target.value)}
                                    placeholder="e.g., 16"
                                    min="1"
                                />
                                <ActionButton onClick={handleNumOfSellSet} />
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium mb-2">Battery Capacity (Ah)</label>
                            <div className="flex items-center">
                                <InputField
                                    value={batteryAh}
                                    onChange={(e) => setBatteryAh(e.target.value)}
                                    placeholder="e.g., 100"
                                    min="0"
                                />
                                <ActionButton onClick={handleBatteryAh} />
                            </div>
                        </div>
                        <div className="md:col-span-2">
                             <label className="block text-sm font-medium mb-2">Battery Chemistry</label>
                             <Dropdown />
                        </div>
                    </div>
                </div>

                {/* MOSFET Temperature Settings Card */}
                <div className="bg-white dark:bg-slate-800/50 rounded-xl shadow-lg border border-transparent dark:border-slate-700 p-6 mb-8">
                    <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-6 border-b border-slate-200 dark:border-slate-700 pb-3">MOSFET Temperature Settings</h2>
                    <div className="space-y-6">
                        {[
                            { key: 'maxTemp', label: 'Max Charge Temperature' },
                            { key: 'maxDisTemp', label: 'Max Discharge Temperature' },
                            { key: 'minTemp', label: 'Min Temperature' }
                        ].map(item => (
                            <div key={item.key}>
                                <div className="flex justify-between items-center mb-2">
                                    <span className="text-sm font-medium">{item.label}</span>
                                    <span className="font-semibold text-indigo-600 dark:text-indigo-400">{temp[item.key]}°C</span>
                                </div>
                                <div className='flex items-center'>
                                    <input
                                        type="range" min="-10" max="80" step="1"
                                        value={temp[item.key]}
                                        onChange={(e) => setTemp(prev => ({ ...prev, [item.key]: e.target.value }))}
                                        className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                                    />
                                    <ActionButton onClick={() => handleSubmitTemp(item.key)} />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Voltage Settings Card */}
                <div className="bg-white dark:bg-slate-800/50 rounded-xl shadow-lg border border-transparent dark:border-slate-700 p-6 mb-8">
                    <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-6 border-b border-slate-200 dark:border-slate-700 pb-3">Voltage Settings</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
                        {voltageFields.map((field) => (
                            <div key={field.key}>
                                <label className="block text-sm font-medium mb-2">{field.label}</label>
                                <div className="flex items-center">
                                    <div className="relative flex-grow">
                                        <InputField
                                            value={volatage[field.key]}
                                            onChange={(e) => setVoltage(prev => ({ ...prev, [field.key]: e.target.value }))}
                                            min={field.min}
                                            max={field.max}
                                        />
                                        <span className="absolute inset-y-0 right-3 flex items-center text-sm text-slate-500 dark:text-slate-400">{field.unit}</span>
                                    </div>
                                    <ActionButton onClick={() => handleSubmit(field.key)} />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Current Settings & Balance Settings can be styled similarly */}

            </div>
        </div>
    );
};

export default Setting;