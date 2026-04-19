package com.example.ble_app.ui.home;

import android.Manifest;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothDevice;
import android.bluetooth.BluetoothGatt;
import android.bluetooth.BluetoothGattCallback;
import android.bluetooth.BluetoothGattCharacteristic;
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

import java.util.ArrayList;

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

        bleScanner.startScan(scanCallback);

        new Handler().postDelayed(() -> {
            bleScanner.stopScan(scanCallback);
            Toast.makeText(getContext(), "Scan stopped", Toast.LENGTH_SHORT).show();
        }, 10000);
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
                requireActivity().runOnUiThread(() -> dataTextView.append("[Connected]\n"));
            } else if (newState == android.bluetooth.BluetoothProfile.STATE_DISCONNECTED) {
                Log.i(TAG, "Disconnected from GATT server.");
                requireActivity().runOnUiThread(() -> dataTextView.append("[Disconnected]\n"));
            }
        }

        @Override
        public void onServicesDiscovered(@NonNull BluetoothGatt gatt, int status) {
            if (status == BluetoothGatt.GATT_SUCCESS) {
                for (BluetoothGattService service : gatt.getServices()) {
                    for (BluetoothGattCharacteristic characteristic : service.getCharacteristics()) {
                        int props = characteristic.getProperties();
                        if ((props & BluetoothGattCharacteristic.PROPERTY_NOTIFY) > 0) {
                            gatt.setCharacteristicNotification(characteristic, true);
                            requireActivity().runOnUiThread(() -> dataTextView.append("[Notification Enabled: " + characteristic.getUuid() + "]\n"));
                        }
                    }
                }
            }
        }

        @Override
        public void onCharacteristicChanged(@NonNull BluetoothGatt gatt, @NonNull BluetoothGattCharacteristic characteristic) {
            byte[] data = characteristic.getValue();
            String received = new String(data);
            Log.d(TAG, "Notification: " + received);
            requireActivity().runOnUiThread(() -> dataTextView.append(received + "\n"));
        }
    };

    @Override
    public void onDestroy() {
        super.onDestroy();
        if (bluetoothGatt != null) {
            bluetoothGatt.disconnect();
            bluetoothGatt.close();
        }
    }
}
