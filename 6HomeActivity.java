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
import android.os.Build;
import android.os.Bundle;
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
import androidx.fragment.app.Fragment;
// --- ADD THIS IMPORT ---
import androidx.localbroadcastmanager.content.LocalBroadcastManager;

import com.example.ble_app.DashboardActivity;
import com.example.ble_app.InfoActivity;
import com.example.ble_app.SettingActivity;
import com.example.ble_app.databinding.FragmentHomeBinding;

import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.Locale;
import java.util.UUID;

public class HomeFragment extends Fragment implements DeviceListAdapter.OnDeviceConnectListener {

    private static final String TAG = "BLE_HomeFragment";

    // --- View Binding ---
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
    private String latestJsonData = ""; // Variable to hold the most recent data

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

        binding.dataTextView.setMovementMethod(new ScrollingMovementMethod());

        devicesAdapter = new DeviceListAdapter(requireContext(), scannedDevices, this);
        binding.devicesListView.setAdapter(devicesAdapter);

        binding.scanButton.setOnClickListener(v -> requestPermissions());

        binding.openInfoActivity.setOnClickListener(v -> startActivity(new Intent(getActivity(), InfoActivity.class)));
        binding.openSettingActivity.setOnClickListener(v -> startActivity(new Intent(getActivity(), SettingActivity.class)));

        // This click listener now launches the activity with the *initial* data
        binding.openOtherActivity.setOnClickListener(v -> {
            if (latestJsonData.isEmpty()) {
                Toast.makeText(getContext(), "No data received yet. Connect to a device first.", Toast.LENGTH_LONG).show();
            } else {
                Intent intent = new Intent(getActivity(), DashboardActivity.class);
                intent.putExtra(DashboardActivity.EXTRA_JSON_DATA, latestJsonData);
                startActivity(intent);
            }
        });
    }


    @Override
    public void onConnect(BluetoothDevice device) {
        connectToDevice(device);
    }

    @Override
    public void onDisconnect() {
        disconnectDevice();
    }

    private void requestPermissions() {
        String[] permissions;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            permissions = new String[]{
                    Manifest.permission.BLUETOOTH_SCAN,
                    Manifest.permission.BLUETOOTH_CONNECT,
                    Manifest.permission.ACCESS_FINE_LOCATION
            };
        } else {
            permissions = new String[]{
                    Manifest.permission.ACCESS_FINE_LOCATION,
                    Manifest.permission.BLUETOOTH_ADMIN,
                    Manifest.permission.BLUETOOTH
            };
        }
        permissionLauncher.launch(permissions);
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
    }

    private final ScanCallback scanCallback = new ScanCallback() {
        @Override
        public void onScanResult(int callbackType, @NonNull ScanResult result) {
            BluetoothDevice device = result.getDevice();
            String deviceName = device.getName();
            if (deviceName != null && !deviceName.isEmpty() && !scannedDevices.contains(device)) {
                scannedDevices.add(device);
                devicesAdapter.notifyDataSetChanged();
            }
        }
    };

    private void connectToDevice(BluetoothDevice device) {
        if (bleScanner != null) {
            bleScanner.stopScan(scanCallback);
            binding.scanButton.setEnabled(true);
            binding.scanButton.setText("Scan for Devices");
        }
        appendFormattedData("Connecting to " + device.getName(), "CONNECT");

        if (bluetoothGatt != null) {
            bluetoothGatt.close();
        }
        bluetoothGatt = device.connectGatt(getContext(), false, gattCallback);
    }

    private void disconnectDevice() {
        if (bluetoothGatt != null) {
            appendFormattedData("Disconnecting...", "INFO");
            bluetoothGatt.disconnect();
        }
    }

    private final BluetoothGattCallback gattCallback = new BluetoothGattCallback() {
        @Override
        public void onConnectionStateChange(@NonNull BluetoothGatt gatt, int status, int newState) {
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
                });
                if (bluetoothGatt != null) {
                    bluetoothGatt.close();
                    bluetoothGatt = null;
                }
                connectedDevice = null;
                readWriteCharacteristic = null;
                latestJsonData = ""; // Clear data on disconnect
            }
        }

        @Override
        public void onMtuChanged(@NonNull BluetoothGatt gatt, int mtu, int status) {
            super.onMtuChanged(gatt, mtu, status);
            if (status == BluetoothGatt.GATT_SUCCESS) {
                requireActivity().runOnUiThread(() -> appendFormattedData("✓ MTU set to " + mtu + ". Discovering services...", "INFO"));
                gatt.discoverServices();
            } else {
                requireActivity().runOnUiThread(() -> appendFormattedData("✗ MTU request failed! Status: " + status, "ERROR"));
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
        public void onCharacteristicChanged(@NonNull BluetoothGatt gatt, @NonNull BluetoothGattCharacteristic characteristic) {
            if (characteristic.getUuid().equals(READ_WRITE_CHARACTERISTIC_UUID)) {
                byte[] data = characteristic.getValue();
                if (data != null && data.length > 0) {
                    latestJsonData = new String(data, StandardCharsets.UTF_8);

                    // --- MODIFIED SECTION ---
                    // Broadcast the new data to any interested components (like DashboardActivity)
                    Intent intent = new Intent(DashboardActivity.ACTION_DATA_RECEIVED);
                    intent.putExtra(DashboardActivity.EXTRA_JSON_DATA, latestJsonData);
                    LocalBroadcastManager.getInstance(requireContext()).sendBroadcast(intent);
                    // --- END MODIFIED SECTION ---

                    final String formattedData = String.format("RX ASCII: %s", latestJsonData);
                    requireActivity().runOnUiThread(() -> appendFormattedData(formattedData, "DATA"));
                }
            }
        }
    };

    private void enableNotifications(BluetoothGatt gatt, BluetoothGattCharacteristic characteristic) {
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
            descriptor.setValue(BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE);
            if (!gatt.writeDescriptor(descriptor)) {
                requireActivity().runOnUiThread(() -> appendFormattedData("❌ Failed to start descriptor write operation", "ERROR"));
            } else {
                requireActivity().runOnUiThread(() -> appendFormattedData("Writing to CCCD...", "DEBUG"));
            }
        }, 300);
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

    @Override
    public void onDestroyView() {
        super.onDestroyView();
        binding = null; // Important to prevent memory leaks
    }

    @Override
    public void onDestroy() {
        super.onDestroy();
        if (bluetoothGatt != null) {
            bluetoothGatt.close();
            bluetoothGatt = null;
        }
        delayHandler.removeCallbacksAndMessages(null);
    }
}