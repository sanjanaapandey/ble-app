package com.example.ble_app.ui.home;

import android.Manifest;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothDevice;
import android.bluetooth.BluetoothGatt;
import android.bluetooth.BluetoothGattCallback;
import android.bluetooth.BluetoothGattCharacteristic;
import android.bluetooth.BluetoothGattDescriptor;
import android.bluetooth.BluetoothGattService;
import android.bluetooth.BluetoothManager;
import android.bluetooth.le.BluetoothLeScanner;
import android.bluetooth.le.ScanCallback;
import android.bluetooth.le.ScanResult;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.util.Log;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.ArrayAdapter;
import android.widget.ImageButton;
import android.widget.ListView;
import android.widget.TextView;
import android.widget.Toast;

import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.annotation.NonNull;
import androidx.core.content.ContextCompat;
import androidx.fragment.app.Fragment;
import androidx.lifecycle.ViewModelProvider;

import com.example.ble_app.InfoActivity;
import com.example.ble_app.OtherActivity;
import com.example.ble_app.R;
import com.example.ble_app.SettingActivity;

import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Date;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

public class HomeFragment extends Fragment {

    private static final String TAG = "BLE_HomeFragment";
    private BluetoothAdapter bluetoothAdapter;
    private BluetoothLeScanner bleScanner;
    private BluetoothGatt bluetoothGatt;

    private HomeViewModel homeViewModel;
    private ArrayAdapter<String> devicesAdapter;
    private TextView dataTextView;

    private final ArrayList<BluetoothDevice> scannedDevices = new ArrayList<>();

    private ActivityResultLauncher<String[]> permissionLauncher;
    private SimpleDateFormat timeFormat = new SimpleDateFormat("HH:mm:ss", Locale.getDefault());

    // Common BLE Service UUIDs for reference
    private static final String BATTERY_SERVICE_UUID = "0000180f-0000-1000-8000-00805f9b34fb";
    private static final String HEART_RATE_SERVICE_UUID = "0000180d-0000-1000-8000-00805f9b34fb";
    private static final String DEVICE_INFO_SERVICE_UUID = "0000180a-0000-1000-8000-00805f9b34fb";

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        BluetoothManager bluetoothManager = (BluetoothManager) requireContext().getSystemService(Context.BLUETOOTH_SERVICE);
        bluetoothAdapter = bluetoothManager.getAdapter();
        bleScanner = bluetoothAdapter.getBluetoothLeScanner();

        permissionLauncher = registerForActivityResult(
                new ActivityResultContracts.RequestMultiplePermissions(),
                result -> {
                    boolean allGranted = true;
                    for (Boolean granted : result.values()) {
                        allGranted &= granted;
                    }
                    if (allGranted) {
                        startBLEScan();
                    } else {
                        Toast.makeText(getContext(), "Permissions required", Toast.LENGTH_SHORT).show();
                    }
                }
        );
    }

    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, ViewGroup container, Bundle savedInstanceState) {
        View view = inflater.inflate(R.layout.fragment_home, container, false);

        homeViewModel = new ViewModelProvider(this).get(HomeViewModel.class);

        ListView devicesListView = view.findViewById(R.id.devicesListView);
        dataTextView = view.findViewById(R.id.dataTextView);
        devicesAdapter = new ArrayAdapter<>(requireContext(), android.R.layout.simple_list_item_1, new ArrayList<>());
        devicesListView.setAdapter(devicesAdapter);

        view.findViewById(R.id.scanButton).setOnClickListener(v -> requestPermissions());

        ImageButton infoButton = view.findViewById(R.id.openInfoActivity);
        infoButton.setOnClickListener(v -> startActivity(new Intent(getActivity(), InfoActivity.class)));

        ImageButton settingButton = view.findViewById(R.id.openSettingActivity);
        settingButton.setOnClickListener(v -> startActivity(new Intent(getActivity(), SettingActivity.class)));

        ImageButton openOtherActivityButton = view.findViewById(R.id.openOtherActivity);
        openOtherActivityButton.setOnClickListener(v -> startActivity(new Intent(getActivity(), OtherActivity.class)));

        devicesListView.setOnItemClickListener((parent, view1, position, id) -> {
            BluetoothDevice device = scannedDevices.get(position);
            connectToDevice(device);
        });

        // Add clear button functionality
//        view.findViewById(R.id.clearButton)?.setOnClickListener(v -> {
//            dataTextView.setText("");
//            appendFormattedData("Data cleared", "INFO");
//        });

        return view;
    }

    private void requestPermissions() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            permissionLauncher.launch(new String[]{
                    Manifest.permission.BLUETOOTH_SCAN,
                    Manifest.permission.BLUETOOTH_CONNECT,
                    Manifest.permission.ACCESS_FINE_LOCATION
            });
        } else {
            permissionLauncher.launch(new String[]{
                    Manifest.permission.ACCESS_FINE_LOCATION
            });
        }
    }

    private void startBLEScan() {
        scannedDevices.clear();
        devicesAdapter.clear();

        if (bleScanner == null) {
            Toast.makeText(getContext(), "BLE Scanner not available", Toast.LENGTH_SHORT).show();
            return;
        }

        appendFormattedData("Starting BLE scan...", "INFO");
        bleScanner.startScan(scanCallback);

        new Handler().postDelayed(() -> {
            bleScanner.stopScan(scanCallback);
            appendFormattedData("BLE scan completed", "INFO");
            Toast.makeText(getContext(), "Scan stopped", Toast.LENGTH_SHORT).show();
        }, 20000);
    }

    private final ScanCallback scanCallback = new ScanCallback() {
        @Override
        public void onScanResult(int callbackType, @NonNull ScanResult result) {
            BluetoothDevice device = result.getDevice();
            if (device.getName() != null && !scannedDevices.contains(device)) {
                scannedDevices.add(device);
                devicesAdapter.add(device.getName() + "\n" + device.getAddress());
                devicesAdapter.notifyDataSetChanged();
            }
        }
    };

    private void connectToDevice(BluetoothDevice device) {
        Toast.makeText(getContext(), "Connecting to " + device.getName(), Toast.LENGTH_SHORT).show();
        appendFormattedData("Connecting to " + device.getName(), "CONNECT");

        if (bluetoothGatt != null) {
            bluetoothGatt.disconnect();
            bluetoothGatt.close();
        }

        bluetoothGatt = device.connectGatt(getContext(), false, gattCallback);
    }

    private final BluetoothGattCallback gattCallback = new BluetoothGattCallback() {
        @Override
        public void onConnectionStateChange(@NonNull BluetoothGatt gatt, int status, int newState) {
            if (newState == android.bluetooth.BluetoothProfile.STATE_CONNECTED) {
                Log.i(TAG, "Connected to GATT server.");
                gatt.discoverServices();
                requireActivity().runOnUiThread(() ->
                        appendFormattedData("✓ Connected successfully", "CONNECT"));
            } else if (newState == android.bluetooth.BluetoothProfile.STATE_DISCONNECTED) {
                Log.i(TAG, "Disconnected from GATT server.");
                requireActivity().runOnUiThread(() ->
                        appendFormattedData("✗ Disconnected", "DISCONNECT"));
            }
        }
        public String parseProperties(int properties) {
            List<String> props = new ArrayList<>();
            if ((properties & BluetoothGattCharacteristic.PROPERTY_READ) > 0) {
                props.add("READ");
            }
            if ((properties & BluetoothGattCharacteristic.PROPERTY_WRITE) > 0) {
                props.add("WRITE");
            }
            if ((properties & BluetoothGattCharacteristic.PROPERTY_NOTIFY) > 0) {
                props.add("NOTIFY");
            }
            if ((properties & BluetoothGattCharacteristic.PROPERTY_INDICATE) > 0) {
                props.add("INDICATE");
            }
            return String.join(" | ", props);
        }
        @Override
        public void onServicesDiscovered(@NonNull BluetoothGatt gatt, int status) {
            if (status == BluetoothGatt.GATT_SUCCESS) {

                Log.d(TAG, "===== Discovered Services =====");

                for (BluetoothGattService service : gatt.getServices()) {
                    for (BluetoothGattCharacteristic characteristic : service.getCharacteristics()) {
                        int props = characteristic.getProperties();
                        String charName = getCharacteristicName(characteristic.getUuid());

                        if ((props & BluetoothGattCharacteristic.PROPERTY_NOTIFY) > 0) {
                            // Enable notifications
                            gatt.setCharacteristicNotification(characteristic, true);

                            // Write to CCCD descriptor to enable notifications
                            BluetoothGattDescriptor descriptor = characteristic.getDescriptor(
                                    UUID.fromString("00002902-0000-1000-8000-00805f9b34fb")); // CCCD UUID
                            if (descriptor != null) {
                                descriptor.setValue(BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE);
                                gatt.writeDescriptor(descriptor);
                            } else {
                                Log.e(TAG, "CCCD descriptor not found for characteristic: " + charName);
                            }

                            requireActivity().runOnUiThread(() ->
                                    appendFormattedData("📡 Notifications enabled: " + charName, "NOTIFY"));
                        }

                        if ((props & BluetoothGattCharacteristic.PROPERTY_READ) > 0) {
                            gatt.readCharacteristic(characteristic);
                        }
                    }
                }
                Log.d(TAG, "===== End of Services =====");
            } else {
                Log.e(TAG, "Service discovery failed: " + status);
            }


            int serviceCount = gatt.getServices().size();
            requireActivity().runOnUiThread(() ->
                    appendFormattedData("Services discovered: " + serviceCount, "SERVICE"));

            for (BluetoothGattService service : gatt.getServices()) {
                String serviceName = getServiceName(service.getUuid());
                requireActivity().runOnUiThread(() ->
                        appendFormattedData("Service: " + serviceName, "SERVICE"));

                for (BluetoothGattCharacteristic characteristic : service.getCharacteristics()) {
                    int props = characteristic.getProperties();
                    String charName = getCharacteristicName(characteristic.getUuid());

                    if ((props & BluetoothGattCharacteristic.PROPERTY_NOTIFY) > 0) {
                        gatt.setCharacteristicNotification(characteristic, true);
                        requireActivity().runOnUiThread(() ->
                                appendFormattedData("📡 Notifications enabled: " + charName, "NOTIFY"));
                    }

                    if ((props & BluetoothGattCharacteristic.PROPERTY_READ) > 0) {
                        gatt.readCharacteristic(characteristic);
                    }
                }
            }
        }


        @Override
        public void onCharacteristicChanged(@NonNull BluetoothGatt gatt, @NonNull BluetoothGattCharacteristic characteristic) {
            byte[] data = characteristic.getValue();
            Log.d("BLE", "Live data received: " + Arrays.toString(data));

            if (data != null && data.length > 0) {
                String parsedData = parseCharacteristicData(characteristic.getUuid(), data);
                Log.d(TAG, "Notification: " + parsedData);
                requireActivity().runOnUiThread(() ->
                        appendFormattedData(parsedData, "DATA"));
            }
        }

        @Override
        public void onCharacteristicRead(@NonNull BluetoothGatt gatt, @NonNull BluetoothGattCharacteristic characteristic, int status) {
            if (status == BluetoothGatt.GATT_SUCCESS) {
                byte[] data = characteristic.getValue();
                if (data != null && data.length > 0) {
                    String parsedData = parseCharacteristicData(characteristic.getUuid(), data);
                    requireActivity().runOnUiThread(() ->
                            appendFormattedData("Read: " + parsedData, "READ"));
                }
            }
        }
    };

    private String parseCharacteristicData(UUID characteristicUuid, byte[] data) {
        String uuidString = characteristicUuid.toString().toLowerCase();
        String charName = getCharacteristicName(characteristicUuid);

        // Heart Rate Measurement
        if (uuidString.contains("2a37")) {
            return parseHeartRate(data);
        }
        // Battery Level
        else if (uuidString.contains("2a19")) {
            return parseBatteryLevel(data);
        }
        // Temperature
        else if (uuidString.contains("2a1c") || uuidString.contains("2a1e")) {
            return parseTemperature(data);
        }
        // Generic sensor data (assuming float/int values)
        else if (data.length == 4) {
            return parseFloatData(charName, data);
        }
        else if (data.length == 2) {
            return parseIntegerData(charName, data);
        }
        // Try to parse as string first
        else {
            String stringData = tryParseAsString(data);
            if (stringData != null) {
                return charName + ": " + stringData;
            }
            // Fall back to hex representation
            return charName + ": " + bytesToHex(data) + " (hex)";
        }
    }

    private String parseHeartRate(byte[] data) {
        if (data.length >= 2) {
            int heartRate;
            if ((data[0] & 0x01) == 0) {
                // 8-bit heart rate
                heartRate = data[1] & 0xFF;
            } else {
                // 16-bit heart rate
                heartRate = (data[1] & 0xFF) | ((data[2] & 0xFF) << 8);
            }
            return "💓 Heart Rate: " + heartRate + " bpm";
        }
        return "💓 Heart Rate: Invalid data";
    }

    private String parseBatteryLevel(byte[] data) {
        if (data.length >= 1) {
            int batteryLevel = data[0] & 0xFF;
            String batteryIcon = batteryLevel > 75 ? "🔋" : batteryLevel > 25 ? "🔋" : "🪫";
            return batteryIcon + " Battery: " + batteryLevel + "%";
        }
        return "🔋 Battery: Invalid data";
    }

    private String parseTemperature(byte[] data) {
        if (data.length >= 4) {
            // Assuming IEEE-754 32-bit float
            int intBits = (data[0] & 0xFF) | ((data[1] & 0xFF) << 8) |
                    ((data[2] & 0xFF) << 16) | ((data[3] & 0xFF) << 24);
            float temp = Float.intBitsToFloat(intBits);
            return "🌡️ Temperature: " + String.format("%.1f°C", temp);
        }
        return "🌡️ Temperature: Invalid data";
    }

    private String parseFloatData(String charName, byte[] data) {
        if (data.length == 4) {
            int intBits = (data[0] & 0xFF) | ((data[1] & 0xFF) << 8) |
                    ((data[2] & 0xFF) << 16) | ((data[3] & 0xFF) << 24);
            float value = Float.intBitsToFloat(intBits);
            return charName + ": " + String.format("%.3f", value);
        }
        return charName + ": Invalid float data";
    }

    private String parseIntegerData(String charName, byte[] data) {
        if (data.length >= 2) {
            int value = (data[0] & 0xFF) | ((data[1] & 0xFF) << 8);
            return charName + ": " + value;
        } else if (data.length == 1) {
            int value = data[0] & 0xFF;
            return charName + ": " + value;
        }
        return charName + ": Invalid integer data";
    }

    private String tryParseAsString(byte[] data) {
        try {
            String str = new String(data, "UTF-8").trim();
            // Check if string contains mostly printable characters
            if (str.matches("^[\\p{Print}\\s]*$") && str.length() > 0) {
                return str;
            }
        } catch (Exception e) {
            Log.e("parseErr", String.valueOf(e));
            // Fall through to return null
        }
        return null;
    }

    private String bytesToHex(byte[] bytes) {
        StringBuilder result = new StringBuilder();
        for (byte b : bytes) {
            result.append(String.format("%02X ", b));
        }
        return result.toString().trim();
    }

    private String getServiceName(UUID serviceUuid) {
        String uuid = serviceUuid.toString().toLowerCase();
        if (uuid.contains("180f")) return "Battery Service";
        if (uuid.contains("180d")) return "Heart Rate Service";
        if (uuid.contains("180a")) return "Device Information";
        if (uuid.contains("1800")) return "Generic Access";
        if (uuid.contains("1801")) return "Generic Attribute";
        if (uuid.contains("1809")) return "Health Thermometer";
        return "Custom Service (" + serviceUuid.toString().substring(0, 8) + ")";
    }

    private String getCharacteristicName(UUID charUuid) {
        String uuid = charUuid.toString().toLowerCase();
        Log.d("Home",uuid);
        if (uuid.contains("2a37")) return "Heart Rate Measurement";
        if (uuid.contains("2a19")) return "Battery Level";
        if (uuid.contains("2a1c")) return "Temperature Measurement";
        if (uuid.contains("2a29")) return "Manufacturer Name";
        if (uuid.contains("2a24")) return "Model Number";
        if (uuid.contains("2a25")) return "Serial Number";
        if (uuid.contains("2a27")) return "Hardware Revision";
        if (uuid.contains("2a26")) return "Firmware Revision";
        return "Custom Characteristic";
    }

    private void appendFormattedData(String data, String type) {
        String timestamp = timeFormat.format(new Date());
        String prefix;

        switch (type) {
            case "CONNECT":
                prefix = "🔗";
                break;
            case "DISCONNECT":
                prefix = "❌";
                break;
            case "SERVICE":
                prefix = "⚙️";
                break;
            case "NOTIFY":
                prefix = "📡";
                break;
            case "DATA":
                prefix = "📊";
                break;
            case "READ":
                prefix = "📖";
                break;
            case "INFO":
                prefix = "ℹ️";
                break;
            default:
                prefix = "•";
                break;
        }

        String formattedMessage = String.format("[%s] %s %s\n", timestamp, prefix, data);
        dataTextView.append(formattedMessage);

        // Auto-scroll to bottom
        dataTextView.post(() -> {
            int scrollAmount = dataTextView.getLayout().getLineTop(dataTextView.getLineCount()) - dataTextView.getHeight();
            if (scrollAmount > 0) {
                dataTextView.scrollTo(0, scrollAmount);
            }
        });
    }

    @Override
    public void onDestroy() {
        super.onDestroy();
        if (bluetoothGatt != null) {
            bluetoothGatt.disconnect();
            bluetoothGatt.close();
        }
    }
}