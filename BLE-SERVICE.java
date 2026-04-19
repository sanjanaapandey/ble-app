package com.example.ble_app;

import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothDevice;
import android.bluetooth.BluetoothGatt;
import android.bluetooth.BluetoothGattCallback;
import android.bluetooth.BluetoothGattCharacteristic;
import android.bluetooth.BluetoothProfile;
import android.content.Context;
import android.util.Log;

public class BluetoothService {
    private static final String TAG = "BluetoothService";
    private BluetoothGatt bluetoothGatt;
    private ConnectionListener connectionListener;

    public interface ConnectionListener {
        void onConnectionStateChange(int status, int newState);
        void onServicesDiscovered(BluetoothGatt gatt, int status);
        void onCharacteristicRead(BluetoothGatt gatt, BluetoothGattCharacteristic characteristic, int status);
    }

    public BluetoothService(ConnectionListener listener) {
        this.connectionListener = listener;
    }

    public void connect(Context context, BluetoothDevice device) {
        if (bluetoothGatt != null) {
            bluetoothGatt.close();
        }
        bluetoothGatt = device.connectGatt(context, false, gattCallback);
    }

    public void disconnect() {
        if (bluetoothGatt != null) {
            bluetoothGatt.disconnect();
            bluetoothGatt.close();
            bluetoothGatt = null;
        }
    }

    private final BluetoothGattCallback gattCallback = new BluetoothGattCallback() {
        @Override
        public void onConnectionStateChange(BluetoothGatt gatt, int status, int newState) {
            super.onConnectionStateChange(gatt, status, newState);
            if (connectionListener != null) {
                connectionListener.onConnectionStateChange(status, newState);
            }

            if (newState == BluetoothProfile.STATE_CONNECTED) {
                Log.i(TAG, "Connected to GATT server.");
                bluetoothGatt.discoverServices();
            } else if (newState == BluetoothProfile.STATE_DISCONNECTED) {
                Log.i(TAG, "Disconnected from GATT server.");
            }
        }

        @Override
        public void onServicesDiscovered(BluetoothGatt gatt, int status) {
            super.onServicesDiscovered(gatt, status);
            if (connectionListener != null) {
                connectionListener.onServicesDiscovered(gatt, status);
            }
        }

        @Override
        public void onCharacteristicRead(BluetoothGatt gatt, BluetoothGattCharacteristic characteristic, int status) {
            super.onCharacteristicRead(gatt, characteristic, status);
            if (connectionListener != null) {
                connectionListener.onCharacteristicRead(gatt, characteristic, status);
            }
        }
    };

    public BluetoothGatt getBluetoothGatt() {
        return bluetoothGatt;
    }
}