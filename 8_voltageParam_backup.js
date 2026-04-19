'use client';
import React, { useState } from 'react';

const Spinner = () => (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center">
        <div className="w-48 h-48 border-[6px] border-blue-500 border-t-transparent rounded-full animate-spin"></div>
    </div>
);

let alterInputOutPutConstraints = {
    'V': '0.1',
    '0.1V': '0.1',
    '0.01V': '0.01',
    '1x20ms': '20',
    '0.01Hz': '0.01',
    'Hz': '0.01',
    '0.01S': '0.01',
    '0.1%Hz': '0.1',
    '0.1A': '0.1',
    '10xmSec': '10',
    '0.01C': '0.01',
    '0.1Kohm': '0.1'
}

export default function VoltageParam({ data, macId, version }) {
    console.log('version', version);
    const [values, setValues] = useState({});
    const [statuses, setStatuses] = useState({});
    const [selectedVars, setSelectedVars] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [readOnlyVars, setReadOnlyVars] = useState([]);


    const toggleSelectAll = () => {
        if (selectedVars.length === data.length) {
            setSelectedVars([]);
        } else {
            setSelectedVars(data.map(item => item.key));
        }
    };

    const handleValueChange = (varName, value) => {
        setValues(prev => ({ ...prev, [varName]: value }));
        setReadOnlyVars(prev => prev.filter(v => v !== varName));
    };

    const handleCheckboxChange = (varName, isChecked) => {
        setSelectedVars(prev =>
            isChecked ? [...prev, varName] : prev.filter(v => v !== varName)
        );
    };

    const handleReadAll = async () => {
        if (selectedVars.length === 0) {
            alert('Please select at least one variable to read');
            return;
        }

        setIsLoading(true);
        setStatuses({});

        try {
            const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/process-variables`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    variables: selectedVars.map(v => ({ variable: v })),
                    macId: macId,
                    version: version 
                
                }),
            });

            const result = await response.json();

            if (result.success) {
                const newValues = {};
                const newStatuses = {};

                result.details.forEach(detail => {
                    const value = detail.response?.[detail.variable];
                    if (value !== undefined) {
                        newValues[detail.variable] = value;
                        let unit = data.find(item => item.key === detail.variable)?.unit || '';
                        if (alterInputOutPutConstraints[unit]) {
                            newValues[detail.variable] = parseFloat(value) * parseFloat(alterInputOutPutConstraints[unit]);
                        }
                     
                        newStatuses[detail.variable] = 'success';
                    } else {
                        newValues[detail.variable] = 'No value';
                        newStatuses[detail.variable] = 'failed';
                    }
                });

                setValues(prev => ({ ...prev, ...newValues }));
                setStatuses(newStatuses);
                setReadOnlyVars(selectedVars);
            } else {
                alert('Error reading variables: ' + (result.error || 'Unknown error'));
            }
        } catch (error) {
            console.error(error);
            alert('Failed to connect to server');
        } finally {
            setSelectedVars([]);
            setIsLoading(false);
        }
    };

    const handleWriteAll = async () => {
        if (selectedVars.length === 0) {
            alert('Please select at least one variable to write');
            return;
        }

        const missingValues = selectedVars.filter(v => values[v] === undefined || values[v] === '');
        if (missingValues.length > 0) {
            alert(`Please enter values for: ${missingValues.join(', ')}`);
            return;
        }

        setIsLoading(true);
        setStatuses({});

        console.log('sv', selectedVars);
        console.log('values', values);
        

        const updatedValues = Object.fromEntries(
            Object.entries(values).map(([key, value]) => {
                let unit = data.find(item => item.key === key)?.unit || '';
                console.log('unit', unit);
                if (unit && alterInputOutPutConstraints[unit]) {
                    console.log('unit', unit);
                    return [key, (parseFloat(value) / parseFloat(alterInputOutPutConstraints[unit])).toString()];
                }
                return [key, value];
            })
        );

        try {
            const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/process-variables`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    variables: selectedVars.map(v => ({
                        variable: v,
                        value: updatedValues[v],
                    })),
                    version: version,
                    macId: macId
                }),
            });

            const result = await response.json();
            console.log('result', result);

            if (result.success) {
                const newStatuses = {};
                result.details.forEach(detail => {
                    newStatuses[detail.variable] = detail.status;
                });
                setStatuses(newStatuses);
                setReadOnlyVars(prev => prev.filter(v => !selectedVars.includes(v)));
            } else {
                alert('Error writing variables: ' + (result.error || 'Unknown error'));
            }
        } catch (error) {
            console.error(error);
            alert('Failed to connect to server');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="space-y-4 overflow-y-auto text-sm">

            <button
                onClick={toggleSelectAll}
                className="px-4 py-2 bg-blue-600 text-white mb-4 rounded hover:bg-blue-700"
            >
                {selectedVars.length === data.length ? 'Unselect All' : 'Select All'}
            </button>

            {
                <>
                    {isLoading && <Spinner />}
                </>

            }

            <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">


                    {data.map(item => (
                        <div key={item.key} className="flex items-center gap-4 p-3 bg-white rounded shadow">
                            <input
                                type="checkbox"
                                checked={selectedVars.includes(item.key)}
                                onChange={e => handleCheckboxChange(item.key, e.target.checked)}
                                className="h-5 w-5"
                            />
                            <div className='flex flex-col'>
                                <label className="w-48 font-medium text-gray-600 mb-2">{item.label}</label>

                                <input
                                    type="text"
                                    value={values[item.key] ?? ''}
                                    placeholder={item.range != 'null' ? item.range : 'Enter value'}
                                    onChange={e => handleValueChange(item.key, e.target.value)}
                                    className={`flex-1 px-3 py-2 border rounded text-gray-600 border-gray-300 ${readOnlyVars.includes(item.key) ? 'bg-gray-100' : 'bg-white'
                                        }`}
                                />

                                {statuses[item.key] && (
                                    <span
                                        className={`w-16 mt-2 px-2 py-1 rounded text-sm ${statuses[item.key] === 'success'
                                            ? 'bg-green-100 text-green-800'
                                            : 'bg-red-100 text-red-800'
                                            }`}
                                    >
                                        {statuses[item.key]}
                                    </span>
                                )}

                            </div>
                            <div className='flex flex-col mt-2'>

                                {
                                    item.unit && item.unit !== 'null' && (
                                        <span className="text-gray-500 text-sm">{item.unit}</span>
                                    )
                                }

                            </div>
                        </div>
                    ))}
                </div>
            </div>

            <div className="mt-6 flex justify-center gap-4">
                <button
                    onClick={handleReadAll}
                    disabled={isLoading}
                    className="px-6 py-2 bg-blue-500 text-white rounded hover:bg-blue-700 disabled:bg-blue-300"
                >
                    {isLoading ? 'Reading...' : 'Read Selected'}
                </button>
                <button
                    onClick={handleWriteAll}
                    disabled={isLoading}
                    className="px-6 py-2 bg-green-500 text-white rounded hover:bg-green-700 disabled:bg-green-300"
                >
                    {isLoading ? 'Writing...' : 'Write Selected'}
                </button>
            </div>
        </div>
    );
}
