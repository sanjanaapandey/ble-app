import { Battery, Zap, Gauge, Thermometer, RefreshCcwIcon, AlertTriangle, Activity, Upload, Sun, Power, BatteryWarning, Settings, Calendar1, SquareSigmaIcon, Radio, Clock, Info, Download } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import ParamGraph from './ParamGraph';
import AnimatedPowerFlow from './AnimatedPower';
import { downloadInverterDataCSV } from '../api/mockApis';
const typeMapper = {
  'ThinkPower_1_3': 'thinkpower',
  'GTI_1_3': 'deye',
  'GTI_Abore_3phase': 'afor3phase',
  'GTI_Abore_1phase': 'afor1phase'

}
let GTI_Abore_3phase = {
  "0": "Initial power on",
  "1": "Standby",
  "2": "Start",
  "3": "Grid Connected",
  "4": "Off-grid",
  "5": "DG Mode",
  "6": "From grid to off-grid",
  "7": "From Off-grid to grid",
  "8": "Power failure processing",
  "9": "Shutdown",
  "10": "Fault",
  "11": "Upgrading"
}
let GTI_1_3 = {
  "0": "Stand by",
  "1": "Self test",
  "2": "Normal",
  "3": "Alerm",
  "4": "Fault"
}
let ThinkPowe_1_3 = {
  "0": "Stand by",
  "1": "Grid Connected",
  "2": "Off Grid backup",
  "3": "Fault"
}
const Inverter = ({ inverterData, version, mac=null, onRefresh }) => {


  const [isDownloading, setIsDownloading] = useState(false);
  const [type, setType] = useState([]);
  const [softVer, setVersion] = useState(null)
  const [macId, setMacId] = useState(null)
  const [power, setPower] = useState({ inputActivePower: null, outputActivePower: null })
  useState(() => {
    if (inverterData && inverterData.length > 0) {
      setType(inverterData[0].phase)
      setVersion(version);
      console.log('mac in inverter', inverterData[0].MAC)
      if(inverterData && inverterData.length >0 && inverterData[0].MAC){
        setMacId(inverterData[0].MAC);
      }
      if(mac){
        setMacId(mac);
      }
      // setMacId(inverterData[0].MAC);
    }
  }, [inverterData, version, mac])
  // const type = (inverterData && inverterData.length >0) ? inverterData[0].phase : null;
  const [data, setData] = useState({});
  const handleDownload = async () => {
    if (!macId) {
      alert('No MAC ID available for download');
      return;
    }

    setIsDownloading(true);
    try {
      await downloadInverterDataCSV(macId);
      console.log('Download completed successfully');
    } catch (error) {
      console.error('Download failed:', error);
      alert('Failed to download data. Please try again.');
    } finally {
      setIsDownloading(false);
    }
  };
  useEffect(() => {
    if (inverterData && inverterData.length > 0) {
      setData(inverterData[0]);
      // Assign inputActivePower and outputActivePower based on inverter type
      let inputActivePower = null;
      let outputActivePower = null;

      if (inverterData[0].phase === "GTI_1_3") {
        inputActivePower = inverterData[0].INATPW;
        outputActivePower = inverterData[0].OTATPW;
      } else if (inverterData[0].phase === "GTI_Abore_3phase") {
        inputActivePower = (Number(inverterData[0].INATPW) / 1000).toFixed(2);
        outputActivePower = (Number(inverterData[0].TTATPW) / 1000).toFixed(2);
      } else if (inverterData[0].phase === "ThinkPower_1_3") {
        inputActivePower = inverterData[0].INATPW;
        outputActivePower = inverterData[0].OTATPW;
      }

      setPower({
        inputActivePower,
        outputActivePower
      });
    }
  }, [inverterData]);
  const handleRefreshClick = () => {
    if (onRefresh) {
      onRefresh();
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    console.log('datestring', dateString) //2025-10-06T16:21:02.507Z
    let dateStr = dateString ? dateString.split('T').join(' ') : '-'
    return dateStr;
    // const date = new Date(dateString);
    // return isNaN(date.getTime()) ? 'Invalid Date' : date.toLocaleString();
  };

  const formatTitle = (key) => key.replace(/([A-Z])/g, ' $1').trim();

  const renderDataSection = (title, items) => (
    <div className="border border-orange-300 border-2 rounded-lg p-3 text-sm text-black bg-white">
      <h3 className="font-bold  mb-2">{title}</h3>
      <div className="grid grid-cols-1 gap-x-4 gap-y-1">
        {items.map((item, index) => (
          <div key={index} className="flex justify-between items-center">
            <span className="text-black text-[12px]">{formatTitle(item.key)}</span>
            <span className="font-semibold text-[12px] text-gray-800">{item.value !== null ? `${item.value ? item.value : '-'} ${item.value ? item.unit : '-'}` : 'N/A'}</span>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className=" px-2 font-sans overflow-hidden">
      <div className="mx-auto">
        <div className="mb-2 ml-4 flex items-center justify-between gap-12">

          <div>
            <p className="text-xs text-black mt-1">ID: {data.id} | MAC: {data.MAC}</p>
          </div>
          <div className="text-right"></div>

          <div>
            <p className="text-xs text-black mt-1">Updated: {formatDate(data.server_datetime)}</p>
          </div>
          <div>

          </div>
          <div className='flex gap-2 self-end'>

            <button
              className='px-2 bg-white rounded-md py-1 text-sm text-gray-600 shadow-md border border-gray-300 disabled:opacity-50 disabled:cursor-not-allowed'
              title="Download all logs as CSV"
              onClick={handleDownload}
              disabled={isDownloading}
            >
              <div className='flex items-center justify-center text-center gap-1'>
                {isDownloading ? (
                  <span className="h-4 w-4 text-gray-400">⏳</span>
                ) : (
                  <Download className='h-6 w-6 text-gray-400' />
                )}
              </div>
            </button>


            <button
              className='px-2 bg-white rounded-md py-1 text-sm text-gray-600 shadow-md border border-gray-300 disabled:opacity-50 disabled:cursor-not-allowed'
              title="configuration"
            >
              <a
                href={`http://eastmanone.com:3002/?macId=${macId}&inverterSerialNo=${macId}&Type=${typeMapper[data.phase]}&Version=${softVer}`}
                target="_blank"
                rel="noopener noreferrer"
                className="button-link"
              >
                <div className='flex items-center justify-center text-center gap-1'>
                  <Settings className='h-4 w-4 text-gray-400' />
                  {/* <span className='text-sm text-gray-500'>config</span> */}
                </div>
              </a>
            </button>
            <button
              className='px-2 bg-white rounded-md py-1 text-sm text-gray-600 shadow-md border border-gray-300 disabled:opacity-50 disabled:cursor-not-allowed'
              title="Upload"
            >
              <a
                href='#'
                // href={`http://eastmanone.com:3002/?macId=${macId}&inverterSerialNo=${macId}&Type=${typeMapper[data.phase]}&Version=${softVer}`}
                target="_blank"
                rel="noopener noreferrer"
                className="button-link"
              >
                <div className='flex items-center justify-center text-center gap-1'>
                  <Upload className='h-4 w-4 text-gray-400' />
                </div>
              </a>
            </button>
            <button
              className='px-2 bg-white rounded-md py-1 text-sm text-gray-600 shadow-md border border-gray-300 disabled:opacity-50 disabled:cursor-not-allowed'
              title="Refresh"
              onClick={handleRefreshClick}
            // onClick={() => window.location.reload()}
            >
              <div className='flex items-center justify-center text-center gap-1'>
                <RefreshCcwIcon className='h-4 w-4 text-gray-400' />
                {/* <span className='text-sm text-gray-500'>refresh</span> */}
              </div>
            </button>
          </div>

        </div>

        {/* Key Metrics Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-4">
          <div
            className="bg-yellow-100 rounded-lg p-2 text-center 
             transition-all duration-300 ease-in-out 
             hover:bg-yellow-100 hover:scale-[1.03] cursor-pointer"
          >
            <Calendar1 size={16} className="text-yellow-600 mx-auto mb-1" />
            <p className="text-xs font-medium text-gray-600">Today's Gen</p>
            <p className="text-sm font-bold text-gray-800">{data.TODYGEN} kWh</p>
          </div>
          <div className="bg-green-100 rounded-lg p-2 text-center transition-all duration-300 ease-in-out 
             hover:bg-green-100 hover:scale-[1.03] cursor-pointer">
            <SquareSigmaIcon size={16} className="text-green-600 mx-auto mb-1" />
            <p className="text-xs font-medium text-gray-600">Total Gen</p>
            <p className="text-sm font-bold text-gray-800">{data.CUMGEN} kWh</p>
          </div>
          <div className="bg-blue-100 rounded-lg p-2 text-center transition-all duration-300 ease-in-out 
             hover:bg-blue-100 hover:scale-[1.03] cursor-pointer">
            <Zap size={16} className="text-blue-600 mx-auto mb-1" />
            <p className="text-xs font-medium text-gray-600">Input Active Power</p>
            {
              type == "GTI_1_3" &&
              (
                <p className="text-sm font-bold text-gray-800">{data.INATPW} kW</p>
              )
            }
            {
              type == "GTI_Abore_3phase" &&
              (
                <p className="text-sm font-bold text-gray-800">{(Number(data.INATPW) / 1000).toFixed(2)} kW</p>
              )
            }
            {
              type == "ThinkPower_1_3" &&
              (
                <p className="text-sm font-bold text-gray-800">{(data.INATPW)} kW</p>
              )
            }
          </div>
          <div className="bg-purple-100 rounded-lg p-2 text-center transition-all duration-300 ease-in-out 
             hover:bg-purple-100 hover:scale-[1.03] cursor-pointer">
            <Zap size={16} className="text-purple-600 mx-auto mb-1" />
            <p className="text-xs font-medium text-gray-600">Output Active Power</p>
            {
              (type == "GTI_1_3") && (
                <p className="text-sm font-bold text-gray-800">{data.OTATPW} kWh</p>
              )
            }

            {
              (type == "GTI_Abore_3phase") && (
                <p className="text-sm font-bold text-gray-800">{(Number(data.TTATPW) / 1000).toFixed(2)} kW</p>
              )
            }
            {
              (type == "ThinkPowe_1_3") && (
                <p className="text-sm font-bold text-gray-800">{data.OTATPW} kWh</p>
              )
            }
          </div>


        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-4">

          <div className="bg-purple-100 rounded-lg p-2 text-center transition-all duration-300 ease-in-out 
             hover:bg-purple-100 hover:scale-[1.03] cursor-pointer">
            <Radio size={16} className="text-purple-600 mx-auto mb-1" />
            <p className="text-xs font-medium text-gray-600">Grid Freq</p>
            <p className="text-sm font-bold text-gray-800">{data.GRIDFREQ || data.GRDFQA} Hz</p>
          </div>
          <div className="bg-yellow-100 rounded-lg p-2 text-center transition-all duration-300 ease-in-out 
             hover:bg-yellow-100 hover:scale-[1.03] cursor-pointer">
            <Clock size={16} className="text-green-600 mx-auto mb-1" />
            <p className="text-xs font-medium text-gray-600">Total Working Time</p>
            <p className="text-sm font-bold text-gray-800">{(Number(data.TOTWRKTM) / 60).toFixed(0)} hrs</p>
          </div>
          <div className="bg-green-100 rounded-lg p-2 text-center transition-all duration-300 ease-in-out 
             hover:bg-green-100 hover:scale-[1.03] cursor-pointer">
            <Info size={16} className="text-blue-600 mx-auto mb-1" />
            <p className="text-xs font-medium text-gray-600">Run status</p>
            {
              (<p className="text-sm font-bold text-gray-800">
                {
                  data.phase === "GTI_Abore_3phase" && GTI_Abore_3phase[data.RUNSTATE]
                  || data.phase === "GTI_1_3" && GTI_1_3[data.RUNSTATE]
                  || data.phase === "ThinkPower_1_3" && ThinkPowe_1_3[data.RUNSTATE]
                  || "-"
                }
              </p>)
            }
          </div>
          <div className="bg-blue-100 rounded-lg p-2 text-center transition-all duration-300 ease-in-out 
             hover:bg-blue-100 hover:scale-[1.03] cursor-pointer">
            <BatteryWarning size={16} className="text-blue-600 mx-auto mb-1" />
            <p className="text-xs font-medium text-gray-600">Fault</p>
            <p className="text-sm font-bold text-gray-800">{data.FAULT}</p>
          </div>

        </div>

        {/* Detailed Data Sections */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
          {renderDataSection("DC Voltage", [
            { key: "voltage 1", value: data.DCVOLT1, unit: 'V' },
            { key: "voltage 2", value: data.DCVOLT2, unit: 'V' },
            { key: "voltage 3", value: data.DCVOLT3, unit: 'V' },
            { key: "voltage 4", value: data.DCVOLT4, unit: 'V' },

          ])}

          {renderDataSection("DC Current", [

            { key: "current 1", value: data.DCCURR1, unit: 'A' },
            { key: "current 2", value: data.DCCURR2, unit: 'A' },
            { key: "current 3", value: data.DCCURR3, unit: 'A' },
            { key: "current 4", value: data.DCCURR4, unit: 'A' },

          ])}

          {renderDataSection("DC Power", [

            { key: "power 1", value: data.DCP1, unit: 'kW' },
            { key: "power 2", value: data.DCP2, unit: 'kW' },
            { key: "power 3", value: data.DCP3, unit: 'kW' },
            { key: "power 4", value: data.DCP4, unit: 'kW' },
            // { key: "MPPTPHS", value: data.MPPTPHS, unit: '' },
          ])}


        </div>

        <div className='grid grid-cols-2 md:grid-cols-3 gap-2 mt-2'>
          {

            type == "GTI_Abore_3phase" ? (
              renderDataSection("AC grid A output", [
                { key: "grid voltage ", value: data.GRIDVOLTA, unit: 'V' },
                { key: "grid current ", value: data.GRIDCURRA, unit: 'A' },
                { key: "grid power ", value: data.GRDPWL1, unit: 'W' },
                { key: "grid Frequency ", value: data.GRDFQA, unit: 'Hz' },

              ])
            ) : (
              renderDataSection("AC grid A output", [
                { key: "grid voltage ", value: data.GRIDVOLTA, unit: 'V' },
                { key: "grid current ", value: data.GRIDCURRA, unit: 'A' },
                { key: "grid power ", value: data.GRDPWL1 || data.OTATPW, unit: 'W' },
                { key: "grid Frequency ", value: data.GRIDFREQ, unit: 'Hz' },

              ])
            )
          }
          {
            type == "GTI_Abore_3phase" ? (
              renderDataSection("AC grid B output", [

                { key: "grid voltage ", value: data.GRIDVOLTB, unit: 'V' },
                { key: "grid current ", value: data.GRIDCURRB, unit: 'A' },
                { key: "grid power ", value: data.GRDPWL2, unit: 'W' },
                { key: "grid Frequency ", value: data.GRDFQB, unit: 'Hz' },
              ])
            ) :
              (
                renderDataSection("AC grid B output", [

                  { key: "grid voltage ", value: data.GRIDVOLTB, unit: 'V' },
                  { key: "grid current ", value: data.GRIDCURRB, unit: 'A' },
                  { key: "grid power ", value: data.GRDPWL2 || data.OTATPW, unit: 'W' },
                ])
              )
          }
          {
            type == "GTI_Abore_3phase" ? (
              renderDataSection("AC grid C output", [

                { key: "grid voltage ", value: Number(data.GRIDVOLTC).toFixed(2), unit: 'V' },
                { key: "grid current ", value: data.GRIDCURRC, unit: 'A' },
                { key: "grid power ", value: data.GRDPWL3, unit: 'W' },
                { key: "grid Frequency ", value: data.GRDFQC, unit: 'Hz' },
              ])
            ) :
              (
                renderDataSection("AC grid C output", [

                  { key: "grid voltage ", value: data.GRIDVOLTC, unit: 'V' },
                  { key: "grid current ", value: data.GRIDCURRC, unit: 'A' },
                  { key: "grid power ", value: data.GRDPWL3 || data.OTATPW, unit: 'W' },
                ])
              )
          }
          {/* {renderDataSection("AC grids  output", [
          
            { key: "grid voltage AB", value: data.GRDVAB, unit: 'V' },
            { key: "grid voltage BC", value: data.GRDVBC, unit: 'V' },
            { key: "grid voltage AC", value: data.GRDVAC, unit: 'V' },
           
          ])} */}

        </div>

        <AnimatedPowerFlow inputActivePower={power.inputActivePower || 'N/A'}
          outPutActivePower={power.outputActivePower || "N/A"}
        />
        {
          !macId ? (<p className="text-red-500 text-sm mt-2">Unable to find MAC ID. Please Reload the page.</p>
          ) : (
            <ParamGraph mac={macId}/>
          )
        }
        {/* <ParamGraph mac={macId}/> */}


      </div>
    </div>
  );
};

export default Inverter;