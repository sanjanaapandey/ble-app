const express = require('express');
const http = require('http');
const mqtt = require('mqtt');
const cors = require('cors');
const { error, time } = require('console');
require('dotenv').config();

const app = express();
const server = http.createServer(app);

app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  methods: ['GET', 'POST', 'OPTIONS'],
  credentials: true
}));

const pendingRequests = new Map();


let SUBSCRIBE_TOPIC = 'writedatapub';

app.use(express.json());

const mqttClient = mqtt.connect('mqtt://184.168.124.9:1883', {
  clientId: 'abcdef123',
  username: 'Eastman',
  password: 'Eastman@123',
  clean: true,
  reconnectPeriod: 1000
});
//acd929a730f9 
mqttClient.on('connect', () => {
  console.log('Connected to MQTT broker');
  mqttClient.subscribe(SUBSCRIBE_TOPIC, { qos: 1 }, (err) => {
    if (err) console.error('Subscribe error:', err);
    else console.log('Subscribed to topic:', SUBSCRIBE_TOPIC);
  });
});

async function sendMqttRequest(payload, expectedVariables,PUBLISH_TOPIC, timeout = 20000) {
    return new Promise((resolve, reject) => {
        const requestId = Date.now().toString();
        
        const timer = setTimeout(() => {
            pendingRequests.delete(requestId);
            reject(new Error('MQTT response timeout'));
        }, timeout);

        pendingRequests.set(requestId, {
            resolve: (response) => {
                clearTimeout(timer);
                resolve(response);
            },
            remainingVars: [...expectedVariables] // Track which vars we're waiting for
        });

        console.log('ptopic', PUBLISH_TOPIC);
        mqttClient.publish(PUBLISH_TOPIC, JSON.stringify(payload), { qos: 1 }, (err) => {
            if (err) {
                pendingRequests.delete(requestId);
                clearTimeout(timer);
                reject(err);
            }
        });
    });
}

app.post('/user', async (req, res) => {
   try {
        const { variables, macId, version=null } = req.body;
        console.log('vb',variables);
        if (!Array.isArray(variables) || variables.length === 0) {
            return res.status(400).json({ success: false, error: 'No variables provided' });
        }

        const responses = {};
        const details = [];

        for (const item of variables) {
            const { variable, value } = item;

            if (!variable) {
                details.push({
                    variable: null,
                    status: 'failed',
                    response: { error: 'Missing variable name' }
                });
                continue;
            }

            // MACID: '60323b0a1d4a',
            // MACID: "acd929a730f9",
            const type = 'READ';
            const payload = {
                MACID: macId,
                TYPE: type,
                [variable]: ""
            };
            let PUBLISH_TOPIC = 'writedatasub'; // Default topic for writing data

            console.log('version', version);
            if (version && ['TK-02', 'DY-02', 'A1-02', 'A3-02'].includes(version)) {
                PUBLISH_TOPIC = 'writedatasub_v2'; // Use v2 topic for reading data
            }
            
            
            console.log('payload', payload);
            try {
                const response = await sendMqttRequest(payload, [variable], PUBLISH_TOPIC);
                console.log('response', response);

                responses[variable] = {
                    status: 'success',
                    response: { [variable]: response[variable] || (isWrite ? 'Write acknowledged' : 'No value received') }
                };
            } catch (error) {
                console.error('Error processing variable:', variable, error);
                responses[variable] = {
                    status: 'failed',
                    response: { error: error.message }
                };
            }

            details.push({
                variable,
                status: responses[variable].status,
                response: responses[variable].response
            });
        }

        res.status(200).json({
            success: true,
            summary: {
                total: details.length,
                success: details.filter(d => d.status === 'success').length,
                failed: details.filter(d => d.status === 'failed').length
            },
            details
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            error: 'Internal server error',
            detail: error.message
        });
    }
})

app.post('/process-variables', async (req, res) => {
    try {
        const { variables, macId, version=null } = req.body;
        console.log('vb',variables);
        if (!Array.isArray(variables) || variables.length === 0) {
            return res.status(400).json({ success: false, error: 'No variables provided' });
        }

        const responses = {};
        const details = [];

        for (const item of variables) {
            const { variable, value } = item;

            if (!variable) {
                details.push({
                    variable: null,
                    status: 'failed',
                    response: { error: 'Missing variable name' }
                });
                continue;
            }

            // MACID: '60323b0a1d4a',
            // MACID: "acd929a730f9",
            const isWrite = value !== undefined && value !== null;
            const type = isWrite ? 'WRITE' : 'READ';
            const payload = {
                MACID: macId,
                TYPE: type,
                [variable]: isWrite ? value : ""
            };
            let PUBLISH_TOPIC = 'writedatasub'; // Default topic for writing data

            console.log('version', version);
            if (version && ['TK-02', 'DY-02', 'A1-02', 'A3-02'].includes(version)) {
                PUBLISH_TOPIC = 'writedatasub_v2'; // Use v2 topic for reading data
            }
            
            
            console.log('payload', payload);
            try {
                const response = await sendMqttRequest(payload, [variable], PUBLISH_TOPIC);
                console.log('response', response);

                responses[variable] = {
                    status: 'success',
                    response: { [variable]: response[variable] || (isWrite ? 'Write acknowledged' : 'No value received') }
                };
            } catch (error) {
                console.error('Error processing variable:', variable, error);
                responses[variable] = {
                    status: 'failed',
                    response: { error: error.message }
                };
            }

            details.push({
                variable,
                status: responses[variable].status,
                response: responses[variable].response
            });
        }

        res.status(200).json({
            success: true,
            summary: {
                total: details.length,
                success: details.filter(d => d.status === 'success').length,
                failed: details.filter(d => d.status === 'failed').length
            },
            details
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            error: 'Internal server error',
            detail: error.message
        });
    }
});


mqttClient.on('message', (topic, message) => {
    try {
        const msg = message.toString();
        console.log('Received message on topic:', topic, msg);
        
        const parsed = JSON.parse(msg);
        console.log('Parsed message:', parsed);
        const { SRNO, ...variables } = parsed;
        
        // Extract variables (e.g., { GRVUPLI3: "2950.00" })

        console.log(pendingRequests.entries())

        // Find the pending request that matches this MACID
        for (const [requestId, { resolve, remainingVars }] of pendingRequests.entries()) {
            const receivedVar = Object.keys(variables)[0]; // e.g., "GRVUPLI3"
            
            // If this variable was expected, remove it from remainingVars
            if (true) {
                remainingVars.splice(remainingVars.indexOf(receivedVar), 1);
                
                // Store the received value
                resolve({
                    ...variables,
                    remaining: remainingVars
                });

                // If all variables are received, delete the request
                if (true) {
                    pendingRequests.delete(requestId);
                }
                break;
            }
        }
    } catch (err) {
        console.log('Error processing MQTT message', err);
    }
});

mqttClient.on('error', (err) => {
  console.log('MQTT client error:', err);
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});const express = require('express');
const http = require('http');
const mqtt = require('mqtt');
const cors = require('cors');
const { error, time } = require('console');
require('dotenv').config();

//acd929a73109

//

const app = express();
const server = http.createServer(app);

app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  methods: ['GET', 'POST', 'OPTIONS'],
  credentials: true
}));

const pendingRequests = new Map();


let SUBSCRIBE_TOPIC = 'writedatapub';

app.use(express.json());

const mqttClient = mqtt.connect('mqtt://184.168.124.9:1883', {
  clientId: 'abcdef123',
  username: 'Eastman',
  password: 'Eastman@123',
  clean: true,
  reconnectPeriod: 1000
});
//acd929a730f9 
mqttClient.on('connect', () => {
  console.log('Connected to MQTT broker');
  mqttClient.subscribe(SUBSCRIBE_TOPIC, { qos: 1 }, (err) => {
    if (err) console.error('Subscribe error:', err);
    else console.log('Subscribed to topic:', SUBSCRIBE_TOPIC);
  });
});

async function sendMqttRequest(payload, expectedVariables,PUBLISH_TOPIC, timeout = 10000) {
    return new Promise((resolve, reject) => {
        const requestId = Date.now().toString();
        
        const timer = setTimeout(() => {
            pendingRequests.delete(requestId);
            reject(new Error('MQTT response timeout'));
        }, timeout);

        pendingRequests.set(requestId, {
            resolve: (response) => {
                clearTimeout(timer);
                resolve(response);
            },
            remainingVars: [...expectedVariables] // Track which vars we're waiting for
        });

        console.log('ptopic', PUBLISH_TOPIC);
        mqttClient.publish(PUBLISH_TOPIC, JSON.stringify(payload), { qos: 1 }, (err) => {
            if (err) {
                pendingRequests.delete(requestId);
                clearTimeout(timer);
                reject(err);
            }
        });
    });
}

app.post('/process-variables', async (req, res) => {
    try {
        const { variables, macId, version=null } = req.body;
        console.log('vb',variables);
        if (!Array.isArray(variables) || variables.length === 0) {
            return res.status(400).json({ success: false, error: 'No variables provided' });
        }

        const responses = {};
        const details = [];

        for (const item of variables) {
            const { variable, value } = item;

            if (!variable) {
                details.push({
                    variable: null,
                    status: 'failed',
                    response: { error: 'Missing variable name' }
                });
                continue;
            }

            // MACID: '60323b0a1d4a',
            // MACID: "acd929a730f9",
            const isWrite = value !== undefined && value !== null;
            const type = isWrite ? 'WRITE' : 'READ';
            const payload = {
                MACID: macId,
                TYPE: type,
                [variable]: isWrite ? value : ""
            };
            let PUBLISH_TOPIC = 'writedatasub'; // Default topic for writing data

            console.log('version', version);
            if (version && ['TK-02', 'DY-02', 'A1-02', 'A3-02'].includes(version)) {
                PUBLISH_TOPIC = 'writedatasub_v2'; // Use v2 topic for reading data
            }
            
            
            console.log('payload', payload);
            try {
                const response = await sendMqttRequest(payload, [variable], PUBLISH_TOPIC);
                console.log('response', response);

                responses[variable] = {
                    status: 'success',
                    response: { [variable]: response[variable] || (isWrite ? 'Write acknowledged' : 'No value received') }
                };
            } catch (error) {
                console.error('Error processing variable:', variable, error);
                responses[variable] = {
                    status: 'failed',
                    response: { error: error.message }
                };
            }

            details.push({
                variable,
                status: responses[variable].status,
                response: responses[variable].response
            });
        }

        res.status(200).json({
            success: true,
            summary: {
                total: details.length,
                success: details.filter(d => d.status === 'success').length,
                failed: details.filter(d => d.status === 'failed').length
            },
            details
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            error: 'Internal server error',
            detail: error.message
        });
    }
});


mqttClient.on('message', (topic, message) => {
    try {
        const msg = message.toString();
        console.log('Received message on topic:', topic, msg);
        
        const parsed = JSON.parse(msg);
        const { SRNO, ...variables } = parsed; // Extract variables (e.g., { GRVUPLI3: "2950.00" })

        // Find the pending request that matches this MACID
        for (const [requestId, { resolve, remainingVars }] of pendingRequests.entries()) {
            const receivedVar = Object.keys(variables)[0]; // e.g., "GRVUPLI3"
            
            // If this variable was expected, remove it from remainingVars
            if (remainingVars.includes(receivedVar)) {
                remainingVars.splice(remainingVars.indexOf(receivedVar), 1);
                
                // Store the received value
                resolve({
                    ...variables,
                    remaining: remainingVars
                });

                // If all variables are received, delete the request
                if (remainingVars.length === 0) {
                    pendingRequests.delete(requestId);
                }
                break;
            }
        }
    } catch (err) {
        console.log('Error processing MQTT message', err);
    }
});

mqttClient.on('error', (err) => {
  console.log('MQTT client error:', err);
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});