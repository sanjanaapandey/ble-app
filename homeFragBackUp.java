// File: HomeFragment.java (cleaned)
package com.example.ble_app.ui.home;

import android.Manifest;
import android.bluetooth.*;
import android.bluetooth.le.*;
import android.content.Context;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.util.Log;
import android.view.*;
import android.widget.*;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.annotation.NonNull;
import androidx.core.content.ContextCompat;
import androidx.fragment.app.Fragment;

import com.example.ble_app.R;

import java.util.*;

public class HomeFragment extends Fragment {
    private static final String TAG = "BLE_Clean";

    private BluetoothAdapter bluetoothAdapter;
    private BluetoothLeScanner bleScanner;
    private BluetoothGatt bluetoothGatt;

    private ArrayAdapter<String> deviceAdapter;
    private ArrayList<BluetoothDevice> selectedDevices = new ArrayList<>();
    private int currentConnectedIndex = -1;
    private boolean isConnecting = false;


    private ListView deviceListView;
    private TextView logTextView;
    private final ArrayList<BluetoothDevice> deviceList = new ArrayList<>();

    private final Handler handler = new Handler();
    private ActivityResultLauncher<String[]> permissionLauncher;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        BluetoothManager manager = (BluetoothManager) requireContext().getSystemService(Context.BLUETOOTH_SERVICE);
        bluetoothAdapter = manager.getAdapter();
        bleScanner = bluetoothAdapter.getBluetoothLeScanner();

        permissionLauncher = registerForActivityResult(
                new ActivityResultContracts.RequestMultiplePermissions(),
                result -> startBLEScan()
        );
    }

    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, ViewGroup container, Bundle savedInstanceState) {
        View view = inflater.inflate(R.layout.fragment_home, container, false);

        deviceListView = view.findViewById(R.id.devicesListView);
        logTextView = view.findViewById(R.id.dataTextView);

        deviceAdapter = new ArrayAdapter<>(requireContext(), android.R.layout.simple_list_item_1);
        deviceListView.setAdapter(deviceAdapter);

        view.findViewById(R.id.scanButton).setOnClickListener(v -> requestPermissions());

        deviceListView.setOnItemClickListener((parent, v, pos, id) -> connectToDevice(deviceList.get(pos)));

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
        deviceList.clear();
        deviceAdapter.clear();
        log("Scanning for BLE devices...");

        if (bleScanner == null) {
            log("BLE scanner not available");
            return;
        }

        bleScanner.startScan(scanCallback);
        handler.postDelayed(() -> {
            bleScanner.stopScan(scanCallback);
            log("Scan complete");
        }, 10000);
    }

    private final ScanCallback scanCallback = new ScanCallback() {
        @Override
        public void onScanResult(int callbackType, ScanResult result) {
            BluetoothDevice device = result.getDevice();
            if (device.getName() != null && !deviceList.contains(device)) {
                deviceList.add(device);
                deviceAdapter.add(device.getName() + "\n" + device.getAddress());
            }
        }
    };

    private void connectToDevice(BluetoothDevice device) {
        log("Connecting to " + device.getName());
        if (bluetoothGatt != null) {
            bluetoothGatt.disconnect();
            bluetoothGatt.close();
        }
        bluetoothGatt = device.connectGatt(getContext(), false, gattCallback);
    }

    private final BluetoothGattCallback gattCallback = new BluetoothGattCallback() {
        @Override
        public void onConnectionStateChange(@NonNull BluetoothGatt gatt, int status, int newState) {
            if (newState == BluetoothProfile.STATE_CONNECTED) {
                log("Connected. Discovering services...");
                gatt.discoverServices();
            } else if (newState == BluetoothProfile.STATE_DISCONNECTED) {
                log("Disconnected");
            }
        }

        @Override
        public void onServicesDiscovered(@NonNull BluetoothGatt gatt, int status) {
            for (BluetoothGattService service : gatt.getServices()) {
                log("Service: " + service.getUuid());
                for (BluetoothGattCharacteristic characteristic : service.getCharacteristics()) {
                    log("  Char: " + characteristic.getUuid());

                    if ((characteristic.getProperties() & BluetoothGattCharacteristic.PROPERTY_READ) > 0) {
                        gatt.readCharacteristic(characteristic);
                    }

                    if ((characteristic.getProperties() & BluetoothGattCharacteristic.PROPERTY_NOTIFY) > 0) {
                        gatt.setCharacteristicNotification(characteristic, true);
                        BluetoothGattDescriptor cccd = characteristic.getDescriptor(UUID.fromString("00002902-0000-1000-8000-00805f9b34fb"));
                        if (cccd != null) {
                            cccd.setValue(BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE);
                            gatt.writeDescriptor(cccd);
                        }
                    }
                }
            }
        }

        @Override
        public void onCharacteristicRead(@NonNull BluetoothGatt gatt, @NonNull BluetoothGattCharacteristic characteristic, int status) {
            if (status == BluetoothGatt.GATT_SUCCESS) {
                log("Read from " + characteristic.getUuid() + ": " + bytesToHex(characteristic.getValue()));
            }
        }

        @Override
        public void onCharacteristicChanged(@NonNull BluetoothGatt gatt, @NonNull BluetoothGattCharacteristic characteristic) {
            log("Notify from " + characteristic.getUuid() + ": " + bytesToHex(characteristic.getValue()));
        }
    };

    private String bytesToHex(byte[] bytes) {
        if (bytes == null) return "";
        StringBuilder sb = new StringBuilder();
        for (byte b : bytes) sb.append(String.format("%02X ", b));
        return sb.toString().trim();
    }

    private void log(String msg) {
        requireActivity().runOnUiThread(() -> {
            logTextView.append(msg + "\n");
            logTextView.post(() -> {
                int scrollAmount = logTextView.getLayout().getLineTop(logTextView.getLineCount()) - logTextView.getHeight();
                if (scrollAmount > 0) logTextView.scrollTo(0, scrollAmount);
            });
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
