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
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.graphics.PorterDuff;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.text.method.ScrollingMovementMethod;
import android.util.Log;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Toast;

import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.core.content.ContextCompat;
import androidx.core.content.FileProvider;
import androidx.fragment.app.Fragment;
import androidx.localbroadcastmanager.content.LocalBroadcastManager;

import com.example.ble_app.DashboardActivity;
import com.example.ble_app.InfoActivity;
import com.example.ble_app.R;
import com.example.ble_app.SettingActivity;
import com.example.ble_app.databinding.FragmentHomeBinding;
import com.example.ble_app.ui.activities.ParameterSetting;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.io.FileWriter;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.Locale;
import java.util.UUID;

public class HomeFragment extends Fragment implements DeviceListAdapter.OnDeviceConnectListener {

    private static final String TAG = "BLE_HomeFragment";

    private FragmentHomeBinding binding;

    // --- BLE Member Variables ---
    private BluetoothAdapter bluetoothAdapter;
    private BluetoothLeScanner bleScanner;
    private BluetoothGatt bluetoothGatt;
    private BluetoothDevice connectedDevice;
    private BluetoothGattCharacteristic readWriteCharacteristic;

    // --- UUIDs ---
    private static final UUID CUSTOM_SERVICE_UUID = UUID.fromString("00010203-0405-0607-0809-0A0B0C0D1910");
    private static final UUID READ_WRITE_CHARACTERISTIC_UUID = UUID.fromString("00010203-0405-0607-0809-0A0B0C0D2b10");
    private static final UUID CCCD_UUID = UUID.fromString("00002902-0000-1000-8000-00805F9B34FB");

    // --- UI & State Management ---
    private DeviceListAdapter devicesAdapter;
    private final ArrayList<BluetoothDevice> scannedDevices = new ArrayList<>();
    private ActivityResultLauncher<String[]> permissionLauncher;
    private final SimpleDateFormat timeFormat = new SimpleDateFormat("HH:mm:ss", Locale.getDefault());
    private final Handler delayHandler = new Handler(Looper.getMainLooper());
    private String latestJsonData = "";

    // --- ✨ MODIFIED: Logger Member Variables ---
    private boolean isLogging = false;
    private boolean isHeaderWritten = false; // Flag to write header only once
    private FileWriter csvWriter;
    private File logFile;
    // ------------------------------------

    private final BroadcastReceiver bleDataReceiver = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            if (ParameterSetting.ACTION_SEND_BLE_DATA.equals(intent.getAction())) {
                String dataToSend = intent.getStringExtra(ParameterSetting.EXTRA_BLE_DATA);
                if (dataToSend != null && !dataToSend.isEmpty()) {
                    Log.d(TAG, "Received broadcast to send data: " + dataToSend);
                    sendDataToDevice(dataToSend);
                }
            }
        }
    };

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        BluetoothManager bluetoothManager = (BluetoothManager) requireContext().getSystemService(Context.BLUETOOTH_SERVICE);
        bluetoothAdapter = bluetoothManager.getAdapter();
        if (bluetoothAdapter != null) {
            bleScanner = bluetoothAdapter.getBluetoothLeScanner();
        }

        permissionLauncher = registerForActivityResult(
                new ActivityResultContracts.RequestMultiplePermissions(),
                result -> {
                    boolean allGranted = result.values().stream().allMatch(isGranted -> isGranted);
                    if (allGranted) {
                        startBLEScan();
                    } else {
                        Toast.makeText(getContext(), "All permissions are required to scan for devices.", Toast.LENGTH_SHORT).show();
                    }
                }
        );
    }

    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, ViewGroup container, Bundle savedInstanceState) {
        binding = FragmentHomeBinding.inflate(inflater, container, false);
        return binding.getRoot();
    }

    @Override
    public void onViewCreated(@NonNull View view, @Nullable Bundle savedInstanceState) {
        super.onViewCreated(view, savedInstanceState);

        IntentFilter filter = new IntentFilter(ParameterSetting.ACTION_SEND_BLE_DATA);
        LocalBroadcastManager.getInstance(requireContext()).registerReceiver(bleDataReceiver, filter);

        binding.dataTextView.setMovementMethod(new ScrollingMovementMethod());
        devicesAdapter = new DeviceListAdapter(requireContext(), scannedDevices, this);
        binding.devicesListView.setAdapter(devicesAdapter);

        binding.startLogger.setOnClickListener(v -> toggleLogging());
        binding.scanButton.setOnClickListener(v -> requestPermissions());
        binding.openInfoActivity.setOnClickListener(v -> startActivity(new Intent(getActivity(), InfoActivity.class)));
        binding.openSettingActivity.setOnClickListener(v -> startActivity(new Intent(getActivity(), SettingActivity.class)));
        binding.openOtherActivity.setOnClickListener(v -> {
            if (latestJsonData.isEmpty()) {
                Toast.makeText(getContext(), "No data received yet.", Toast.LENGTH_LONG).show();
            } else {
                Intent intent = new Intent(getActivity(), DashboardActivity.class);
                intent.putExtra(DashboardActivity.EXTRA_JSON_DATA, latestJsonData);
                startActivity(intent);
            }
        });
    }

    private final BluetoothGattCallback gattCallback = new BluetoothGattCallback() {

        @Override
        public void onCharacteristicChanged(@NonNull BluetoothGatt gatt, @NonNull BluetoothGattCharacteristic characteristic) {
            if (characteristic.getUuid().equals(READ_WRITE_CHARACTERISTIC_UUID)) {
                byte[] data = characteristic.getValue();
                if (data != null && data.length > 0) {
                    latestJsonData = new String(data, StandardCharsets.UTF_8);

                    // --- ✨ MODIFIED: Write flattened JSON to CSV if logging is active ---
                    if (isLogging && csvWriter != null) {
                        try {
                            JSONObject jsonObject = new JSONObject(latestJsonData);

                            // Write header only on the first valid data packet
                            if (!isHeaderWritten) {
                                String header = generateCsvHeader(jsonObject);
                                csvWriter.append(header).append("\n");
                                isHeaderWritten = true;
                            }

                            // Write the data row
                            String csvRow = convertJsonToCsvRow(jsonObject);
                            csvWriter.append(csvRow).append("\n");
                            //redirect to dashboard activity



                        } catch (IOException | JSONException e) {
                            Log.e(TAG, "Error writing to CSV file", e);
                        }
                    }
                    // -----------------------------------------------------------------

                    Intent intent = new Intent(DashboardActivity.ACTION_DATA_RECEIVED);
                    intent.putExtra(DashboardActivity.EXTRA_JSON_DATA, latestJsonData);
                    LocalBroadcastManager.getInstance(requireContext()).sendBroadcast(intent);

                    final String formattedData = String.format("⬇️ RX: %s", latestJsonData);
                    requireActivity().runOnUiThread(() -> appendFormattedData(formattedData, "DATA"));
                }
            }
        }

        // --- No changes in other gattCallback methods ---
        @Override
        public void onConnectionStateChange(@NonNull BluetoothGatt gatt, int status, int newState) {
            try {
                if (newState == android.bluetooth.BluetoothProfile.STATE_CONNECTED) {
                    connectedDevice = gatt.getDevice();
                    requireActivity().runOnUiThread(() -> {
                        appendFormattedData("✓ Connected. Requesting MTU...", "CONNECT");
                        devicesAdapter.setConnectedDevice(connectedDevice);
                    });
                    delayHandler.postDelayed(() -> gatt.requestMtu(512), 300);
                } else if (newState == android.bluetooth.BluetoothProfile.STATE_DISCONNECTED) {
                    requireActivity().runOnUiThread(() -> {
                        appendFormattedData("✗ Disconnected", "DISCONNECT");
                        devicesAdapter.setConnectedDevice(null);
                        if (isLogging) {
                            stopLogging();
                        }
                    });
                    if (bluetoothGatt != null) {
                        bluetoothGatt.close();
                        bluetoothGatt = null;
                    }
                    connectedDevice = null;
                    readWriteCharacteristic = null;
                    latestJsonData = "";
                }
            } catch (SecurityException e) {
                Log.e(TAG, "Permission missing in onConnectionStateChange", e);
            }
        }
        @Override
        public void onMtuChanged(@NonNull BluetoothGatt gatt, int mtu, int status) {
            super.onMtuChanged(gatt, mtu, status);
            try {
                if (status == BluetoothGatt.GATT_SUCCESS) {
                    requireActivity().runOnUiThread(() -> appendFormattedData("✓ MTU set to " + mtu + ". Discovering services...", "INFO"));
                    gatt.discoverServices();
                } else {
                    requireActivity().runOnUiThread(() -> appendFormattedData("✗ MTU request failed! Status: " + status, "ERROR"));
                }
            } catch (SecurityException e) {
                Log.e(TAG, "Permission missing for discoverServices", e);
            }
        }
        @Override
        public void onServicesDiscovered(@NonNull BluetoothGatt gatt, int status) {
            if (status == BluetoothGatt.GATT_SUCCESS) {
                requireActivity().runOnUiThread(() -> appendFormattedData("✓ Services Discovered", "SERVICE"));
                BluetoothGattService service = gatt.getService(CUSTOM_SERVICE_UUID);
                if (service == null) {
                    requireActivity().runOnUiThread(() -> appendFormattedData("❌ Custom service not found!", "ERROR"));
                    return;
                }
                readWriteCharacteristic = service.getCharacteristic(READ_WRITE_CHARACTERISTIC_UUID);
                if (readWriteCharacteristic == null) {
                    requireActivity().runOnUiThread(() -> appendFormattedData("❌ R/W characteristic not found!", "ERROR"));
                    return;
                }
                enableNotifications(gatt, readWriteCharacteristic);
            } else {
                requireActivity().runOnUiThread(() -> appendFormattedData("Service discovery failed with status: " + status, "ERROR"));
            }
        }
        @Override
        public void onDescriptorWrite(@NonNull BluetoothGatt gatt, @NonNull BluetoothGattDescriptor descriptor, int status) {
            if (descriptor.getUuid().equals(CCCD_UUID) && status == BluetoothGatt.GATT_SUCCESS) {
                requireActivity().runOnUiThread(() -> appendFormattedData("✓ Notifications enabled successfully!", "NOTIFY"));
                Log.i(TAG, "Device is ready to send data.");
            } else {
                requireActivity().runOnUiThread(() -> appendFormattedData("✗ Notification setup failed (status=" + status + ")", "ERROR"));
            }
        }
        @Override
        public void onCharacteristicWrite(BluetoothGatt gatt, BluetoothGattCharacteristic characteristic, int status) {
            super.onCharacteristicWrite(gatt, characteristic, status);
            String writtenValue = new String(characteristic.getValue(), StandardCharsets.UTF_8);
            if (status == BluetoothGatt.GATT_SUCCESS) {
                Log.i(TAG, "Write successful for: " + writtenValue);
                requireActivity().runOnUiThread(() -> appendFormattedData("✓ Write ACK for '" + writtenValue + "' received!", "INFO"));
            } else {
                Log.w(TAG, "Write failed with status: " + status);
                requireActivity().runOnUiThread(() -> appendFormattedData("❌ Write failed for '" + writtenValue + "'! Status: " + status, "ERROR"));
            }
        }
    };


    // --- ✨ ALL LOGGER METHODS MODIFIED FOR FLATTENED JSON ---
    private void toggleLogging() {
        if (isLogging) {
            stopLogging();
        } else {
            if (bluetoothGatt != null && connectedDevice != null) {
                startLogging();
            } else {
                Toast.makeText(getContext(), "Must be connected to a device to start logging.", Toast.LENGTH_SHORT).show();
            }
        }
    }

    private void startLogging() {
        isLogging = true;
        isHeaderWritten = false; // Reset header flag
        Toast.makeText(getContext(), "Logging started...", Toast.LENGTH_SHORT).show();
        binding.startLogger.setColorFilter(ContextCompat.getColor(requireContext(), android.R.color.holo_red_light), PorterDuff.Mode.SRC_IN);

        try {
            File documentsDir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOCUMENTS);
            if (!documentsDir.exists()) {
                documentsDir.mkdirs();
            }

            // Use the requested filename format
            String timestamp = new SimpleDateFormat("ddMMyyyy-HHmmss", Locale.getDefault()).format(new Date());
            String fileName = timestamp + ".csv";
            logFile = new File(documentsDir, fileName);

            csvWriter = new FileWriter(logFile);
            Log.i(TAG, "CSV logging started. File: " + logFile.getAbsolutePath());

        } catch (IOException e) {
            Log.e(TAG, "Error starting logger", e);
            Toast.makeText(getContext(), "Error: Could not start logger.", Toast.LENGTH_SHORT).show();
            isLogging = false;
            binding.startLogger.clearColorFilter();
        }
    }

    private void stopLogging() {
        isLogging = false;
        Toast.makeText(getContext(), "Logging stopped.", Toast.LENGTH_SHORT).show();
        binding.startLogger.clearColorFilter();

        if (csvWriter != null) {
            try {
                csvWriter.flush();
                csvWriter.close();
                Toast.makeText(getContext(), "CSV file saved to Documents folder.", Toast.LENGTH_LONG).show();
                shareLogFile();
            } catch (IOException e) {
                Log.e(TAG, "Error closing CSV writer", e);
            }
        }
        csvWriter = null;
        logFile = null;
    }

    private void shareLogFile() {
        if (logFile == null || !logFile.exists()) {
            Toast.makeText(getContext(), "Log file not found.", Toast.LENGTH_SHORT).show();
            return;
        }

        try {
            Context context = requireContext();
            Uri fileUri = FileProvider.getUriForFile(context, context.getPackageName() + ".provider", logFile);

            Intent shareIntent = new Intent(Intent.ACTION_VIEW);
            shareIntent.setDataAndType(fileUri, "text/csv");
            shareIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);

            Intent chooser = Intent.createChooser(shareIntent, "Open CSV File With...");
            if (shareIntent.resolveActivity(context.getPackageManager()) != null) {
                startActivity(chooser);
            } else {
                Toast.makeText(context, "No app found to open CSV files.", Toast.LENGTH_LONG).show();
            }
        } catch (Exception e) {
            Log.e(TAG, "Error sharing file", e);
            Toast.makeText(getContext(), "Could not open file. Is FileProvider configured?", Toast.LENGTH_LONG).show();
        }
    }

    /** ✨ NEW HELPER: Generates a dynamic CSV header from the JSON object. */
    private String generateCsvHeader(JSONObject jsonObject) throws JSONException {
        StringBuilder header = new StringBuilder();
        header.append("Timestamp,SOH,SOC,Cycle,Pack_Voltage(mV),Current,Mosfet,Fault,Charge_Status,");

        JSONArray cellsArray = jsonObject.getJSONArray("C");
        for (int i = 0; i < cellsArray.length(); i++) {
            header.append("C").append(i + 1).append(",");
        }

        JSONArray tempsArray = jsonObject.getJSONArray("T");
        for (int i = 0; i < tempsArray.length(); i++) {
            header.append("T").append(i + 1);
            if (i < tempsArray.length() - 1) {
                header.append(",");
            }
        }
        return header.toString();
    }

    /** ✨ NEW HELPER: Converts the JSON object into a single flattened CSV data row. */
    private String convertJsonToCsvRow(JSONObject jsonObject) throws JSONException {
        StringBuilder row = new StringBuilder();

        // Use the requested timestamp format for the data column
        String timestamp = new SimpleDateFormat("ddMMyyyy-HH:mm:ss", Locale.getDefault()).format(new Date());
        row.append(timestamp).append(",");

        row.append(jsonObject.optInt("H")).append(",");
        row.append(jsonObject.optInt("S")).append(",");
        row.append(jsonObject.optInt("c")).append(",");
        row.append(jsonObject.optInt("P")).append(",");
        row.append(jsonObject.optInt("I")).append(",");
        row.append(jsonObject.optInt("M")).append(",");
        row.append(jsonObject.optInt("F")).append(",");

        int current = jsonObject.optInt("I");
        if (current < 0) {
            row.append("Charging,");
        } else if (current > 0) {
            row.append("Discharging,");
        } else {
            row.append("Idle,");
        }

        JSONArray cellsArray = jsonObject.getJSONArray("C");
        for (int i = 0; i < cellsArray.length(); i++) {
            row.append(cellsArray.getInt(i)).append(",");
        }

        JSONArray tempsArray = jsonObject.getJSONArray("T");
        for (int i = 0; i < tempsArray.length(); i++) {
            row.append(tempsArray.getInt(i));
            if (i < tempsArray.length() - 1) {
                row.append(",");
            }
        }
        return row.toString();
    }
    // ------------------------------------

    @Override
    public void onDestroyView() {
        LocalBroadcastManager.getInstance(requireContext()).unregisterReceiver(bleDataReceiver);
        super.onDestroyView();
        binding = null;
    }

    @Override
    public void onDestroy() {
        if (isLogging) {
            stopLogging();
        }
        super.onDestroy();
        if (bluetoothGatt != null) {
            try {
                bluetoothGatt.close();
            } catch (SecurityException e) {
                Log.e(TAG, "Permission missing in onDestroy", e);
            }
            bluetoothGatt = null;
        }
        delayHandler.removeCallbacksAndMessages(null);
    }

    // --- Other existing methods (no changes needed) ---
    @Override
    public void onConnect(BluetoothDevice device) {
        connectToDevice(device);
    }

    @Override
    public void onDisconnect() {
        disconnectDevice();
    }

    private void requestPermissions() {
        ArrayList<String> permissions = new ArrayList<>();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            permissions.add(Manifest.permission.BLUETOOTH_SCAN);
            permissions.add(Manifest.permission.BLUETOOTH_CONNECT);
        } else {
            permissions.add(Manifest.permission.BLUETOOTH);
            permissions.add(Manifest.permission.BLUETOOTH_ADMIN);
        }
        permissions.add(Manifest.permission.ACCESS_FINE_LOCATION);

        // WRITE_EXTERNAL_STORAGE is only needed for API <= 28 (Pie) for public directories
        if (Build.VERSION.SDK_INT <= Build.VERSION_CODES.P) {
            permissions.add(Manifest.permission.WRITE_EXTERNAL_STORAGE);
        }
        permissionLauncher.launch(permissions.toArray(new String[0]));
    }

    private void startBLEScan() {
        if (bluetoothAdapter == null || !bluetoothAdapter.isEnabled()) {
            Toast.makeText(getContext(), "Please enable Bluetooth", Toast.LENGTH_SHORT).show();
            return;
        }
        scannedDevices.clear();
        devicesAdapter.notifyDataSetChanged();

        appendFormattedData("Starting BLE scan...", "INFO");
        if (bleScanner == null) {
            bleScanner = bluetoothAdapter.getBluetoothLeScanner();
        }
        try {
            bleScanner.startScan(scanCallback);
            binding.scanButton.setEnabled(false);
            binding.scanButton.setText("Scanning…");

            delayHandler.postDelayed(() -> {
                if (bleScanner != null) {
                    bleScanner.stopScan(scanCallback);
                    appendFormattedData("BLE scan completed", "INFO");
                    binding.scanButton.setEnabled(true);
                    binding.scanButton.setText("Scan Again");
                }
            }, 15000); // Stop scan after 15 seconds
        } catch (SecurityException e) {
            Log.e(TAG, "Permission missing for startScan", e);
            Toast.makeText(getContext(), "Bluetooth permission denied.", Toast.LENGTH_SHORT).show();
        }
    }

    private final ScanCallback scanCallback = new ScanCallback() {
        @Override
        public void onScanResult(int callbackType, @NonNull ScanResult result) {
            BluetoothDevice device = result.getDevice();
            try {
                String deviceName = device.getName();
                if (deviceName != null && !deviceName.isEmpty() && !scannedDevices.contains(device)) {
                    scannedDevices.add(device);
                    devicesAdapter.notifyDataSetChanged();
                }
            } catch (SecurityException e) {
                Log.e(TAG, "Permission missing for device.getName()", e);
            }
        }
    };

    private void connectToDevice(BluetoothDevice device) {
        if (bleScanner != null) {
            try {
                bleScanner.stopScan(scanCallback);
            } catch (SecurityException e) {
                Log.e(TAG, "Permission missing for stopScan", e);
            }
            binding.scanButton.setEnabled(true);
            binding.scanButton.setText("Scan for Devices");
        }
        try {
            appendFormattedData("Connecting to " + device.getName(), "CONNECT");

            if (bluetoothGatt != null) {
                bluetoothGatt.close();
            }
            bluetoothGatt = device.connectGatt(getContext(), false, gattCallback);
        } catch (SecurityException e) {
            Log.e(TAG, "Permission missing for connectToDevice", e);
            appendFormattedData("❌ Connection failed: Missing Permission", "ERROR");
        }
    }

    private void disconnectDevice() {
        if (bluetoothGatt != null) {
            appendFormattedData("Disconnecting...", "INFO");
            try {
                bluetoothGatt.disconnect();
            } catch (SecurityException e) {
                Log.e(TAG, "Permission missing for disconnectDevice", e);
                appendFormattedData("❌ Disconnect failed: Missing Permission", "ERROR");
            }
        }
    }

    private void sendDataToDevice(String data) {
        if (bluetoothGatt == null || readWriteCharacteristic == null) {
            String msg = "Cannot send data: Not connected to a device.";
            Toast.makeText(getContext(), msg, Toast.LENGTH_SHORT).show();
            appendFormattedData("❌ " + msg, "ERROR");
            return;
        }

        int properties = readWriteCharacteristic.getProperties();
        if ((properties & (BluetoothGattCharacteristic.PROPERTY_WRITE | BluetoothGattCharacteristic.PROPERTY_WRITE_NO_RESPONSE)) == 0) {
            String msg = "Cannot send data: Characteristic is not writable.";
            Toast.makeText(getContext(), msg, Toast.LENGTH_SHORT).show();
            appendFormattedData("❌ " + msg, "ERROR");
            return;
        }

        byte[] dataBytes = data.getBytes(StandardCharsets.UTF_8);
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                bluetoothGatt.writeCharacteristic(readWriteCharacteristic, dataBytes, BluetoothGattCharacteristic.WRITE_TYPE_DEFAULT);
            } else {
                readWriteCharacteristic.setValue(dataBytes);
                readWriteCharacteristic.setWriteType(BluetoothGattCharacteristic.WRITE_TYPE_DEFAULT);
                bluetoothGatt.writeCharacteristic(readWriteCharacteristic);
            }
            appendFormattedData("⬆️ TX: " + data, "DATA");
            Log.i(TAG, "Initiated write for: " + data);
        } catch (SecurityException e) {
            Log.e(TAG, "Permission missing for writeCharacteristic", e);
            appendFormattedData("❌ Write failed: Missing Permission", "ERROR");
        }
    }

    private void enableNotifications(BluetoothGatt gatt, BluetoothGattCharacteristic characteristic) {
        try {
            int props = characteristic.getProperties();
            if ((props & BluetoothGattCharacteristic.PROPERTY_NOTIFY) == 0) {
                requireActivity().runOnUiThread(() -> appendFormattedData("❌ Characteristic does not support NOTIFY", "ERROR"));
                return;
            }
            if (!gatt.setCharacteristicNotification(characteristic, true)) {
                requireActivity().runOnUiThread(() -> appendFormattedData("❌ Failed to enable local notifications", "ERROR"));
                return;
            }
            delayHandler.postDelayed(() -> {
                BluetoothGattDescriptor descriptor = characteristic.getDescriptor(CCCD_UUID);
                if (descriptor == null) {
                    requireActivity().runOnUiThread(() -> appendFormattedData("❌ CCCD descriptor not found!", "ERROR"));
                    return;
                }
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                    gatt.writeDescriptor(descriptor, BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE);
                } else {
                    descriptor.setValue(BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE);
                    gatt.writeDescriptor(descriptor);
                }
                requireActivity().runOnUiThread(() -> appendFormattedData("Writing to CCCD...", "DEBUG"));
            }, 300);
        } catch (SecurityException e) {
            Log.e(TAG, "Permission missing in enableNotifications", e);
        }
    }

    private void appendFormattedData(String data, String type) {
        if (Looper.myLooper() != Looper.getMainLooper() || binding == null) {
            new Handler(Looper.getMainLooper()).post(() -> appendFormattedData(data, type));
            return;
        }
        String timestamp = timeFormat.format(new Date());
        String prefix = "•"; // Default
        switch (type) {
            case "CONNECT":    prefix = "🔗"; break;
            case "DISCONNECT": prefix = "❌"; break;
            case "SERVICE":    prefix = "⚙️"; break;
            case "NOTIFY":     prefix = "📡"; break;
            case "DATA":       prefix = "📊"; break;
            case "ERROR":      prefix = "❌"; break;
            case "INFO":       prefix = "ℹ️"; break;
            case "DEBUG":      prefix = "⚙️"; break;
        }
        String formattedMessage = String.format("[%s] %s %s\n", timestamp, prefix, data);
        binding.dataTextView.append(formattedMessage);
        binding.dataTextView.post(() -> {
            final int scrollAmount = binding.dataTextView.getLayout().getLineTop(binding.dataTextView.getLineCount()) - binding.dataTextView.getHeight();
            if (scrollAmount > 0) {
                binding.dataTextView.scrollTo(0, scrollAmount);
            } else {
                binding.dataTextView.scrollTo(0, 0);
            }
        });
    }
}