package com.example.ble_app;


import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import androidx.localbroadcastmanager.content.LocalBroadcastManager;


import android.os.Bundle;
import android.util.Log;
import androidx.appcompat.app.AppCompatActivity;
import androidx.recyclerview.widget.GridLayoutManager;

import com.example.ble_app.databinding.ActivityDashboardBinding;


import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

public class DashboardActivity extends AppCompatActivity {

    public static final String EXTRA_JSON_DATA = "com.example.ble_app.JSON_DATA";
    // --- ADD THIS CONSTANT ---
    public static final String ACTION_DATA_RECEIVED = "com.example.ble_app.ACTION_DATA_RECEIVED";

    private ActivityDashboardBinding binding;

    private final String[] FAULT_NAMES = {
            "Over Voltage", "Under Voltage", "Thermal Temp","Over Charge", "Over Discharge", "Thermal Runaway",
            "Pack Over Volt", "Under Temp Board", "Over temp Board", "Over Temparature",
            "AFE Fault", "Short Circuit", "Under Temparature", "Battery Parallel",
            "Cell Connection", "Cell Difference"
    };

    // --- ADD THE BROADCAST RECEIVER ---
    private final BroadcastReceiver dataUpdateReceiver = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            if (ACTION_DATA_RECEIVED.equals(intent.getAction())) {
                String jsonData = intent.getStringExtra(EXTRA_JSON_DATA);
                if (jsonData != null && !jsonData.isEmpty()) {
                    Log.d("DashboardActivity", "Live data update received.");
                    parseAndDisplayData(jsonData); // Repopulate UI with new data
                }
            }
        }
    };

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        binding = ActivityDashboardBinding.inflate(getLayoutInflater());
        setContentView(binding.getRoot());

        // Get the initial JSON data passed when the activity was started
        String initialJsonData = getIntent().getStringExtra(EXTRA_JSON_DATA);

        // Parse and display the initial data
        if (initialJsonData != null && !initialJsonData.isEmpty()) {
            parseAndDisplayData(initialJsonData);
        } else {
            Log.w("DashboardActivity", "No initial JSON data passed in intent.");
        }
    }

    // --- ADD LIFECYCLE METHODS FOR THE RECEIVER ---
    @Override
    protected void onResume() {
        super.onResume();
        // Register the receiver to listen for broadcasts when the activity is in the foreground
        LocalBroadcastManager.getInstance(this).registerReceiver(
                dataUpdateReceiver, new IntentFilter(ACTION_DATA_RECEIVED)
        );
    }

    @Override
    protected void onPause() {
        super.onPause();
        // Unregister the receiver when the activity is paused to prevent memory leaks
        LocalBroadcastManager.getInstance(this).unregisterReceiver(dataUpdateReceiver);
    }
    // --- END LIFECYCLE METHODS ---

    public static JSONArray processArray(JSONArray inputArray) {
        JSONArray outputArray = new JSONArray();
        for (int i = 0; i < inputArray.length(); i++) {
            String originalString = inputArray.optString(i);
            if (originalString.length() >= 2) {
                String processedString = originalString.substring(0, 2);
                outputArray.put(processedString);
            }
        }
        return outputArray;
    }

    private void parseAndDisplayData(String jsonString) {
        // This method is now re-used for both initial data and live updates
        try {
            JSONObject jsonObject = new JSONObject(jsonString);

            int soc = jsonObject.getInt("S");
            int current = jsonObject.getInt("S"); // Note: You are using "S" for both SOC and Current. This might be a bug.
            int soh = jsonObject.getInt("H");
            int cycle = jsonObject.getInt("c");
            double packVoltage = Double.parseDouble(jsonObject.getString("P"));
            String mosfetStatus = jsonObject.getString("M");

            int fal = jsonObject.getInt("F");
            JSONArray faultsArray = convertDecimalTo16BitArray(fal);
            JSONArray tempsArray = jsonObject.getJSONArray("T");
            JSONArray cellsArray = jsonObject.getJSONArray("C");

            binding.socProgressView.setProgress(soc);
            binding.textViewSoh.setText(String.format(Locale.getDefault(), "%d%%", soh));
            binding.textViewCycleIndex.setText(String.valueOf(cycle));
            binding.textViewVolt.setText(String.format(Locale.getDefault(), "%.2fV", packVoltage));

            if(current <= -1){
                binding.switchChargeCur.setChecked(true);
                binding.switchDischargeCur.setChecked(false);
                binding.switchIdleCur.setChecked(false);
            } else if (current >= 1) {
                binding.switchChargeCur.setChecked(false);
                binding.switchDischargeCur.setChecked(true);
                binding.switchIdleCur.setChecked(false);
            }else{
                binding.switchChargeCur.setChecked(false);
                binding.switchDischargeCur.setChecked(false);
                binding.switchIdleCur.setChecked(true);
            }

            if (mosfetStatus.equals("3")) {
                binding.switchDischargeMos.setChecked(true);
                binding.switchChargeMos.setChecked(true);
            }else if (mosfetStatus.equals("1")){
                binding.switchDischargeMos.setChecked(true);
                binding.switchChargeMos.setChecked(false);
            }else if (mosfetStatus.equals("2")){
                binding.switchDischargeMos.setChecked(false);
                binding.switchChargeMos.setChecked(true);
            }else{
                binding.switchDischargeMos.setChecked(false);
                binding.switchChargeMos.setChecked(false);
            }

            setupFaultsRecyclerView(faultsArray);
            JSONArray tempModifiedArray = processArray(tempsArray);
            setupTemperaturesRecyclerView(tempModifiedArray);
            setupVoltagesRecyclerView(cellsArray);

        } catch (JSONException e) {
            Log.e("DashboardActivity", "Error parsing JSON string", e);
        }
    }

    public static JSONArray convertDecimalTo16BitArray(int decimal) {
        String binaryString = Integer.toBinaryString(decimal);
        String paddedBinaryString = String.format("%16s", binaryString).replace(' ', '0');
        JSONArray binaryJsonArray = new JSONArray();
        for (int i = 0; i < paddedBinaryString.length(); i++) {
            int bit = Character.getNumericValue(paddedBinaryString.charAt(i));
            binaryJsonArray.put(bit);
        }
        return binaryJsonArray;
    }

    private void setupFaultsRecyclerView(JSONArray faultsArray) throws JSONException {
        List<FaultItem> faultItems = new ArrayList<>();
        for (int i = 0; i < faultsArray.length(); i++) {
            boolean isFaultActive = faultsArray.getInt(i) == 0;
            String faultName = (i < FAULT_NAMES.length) ? FAULT_NAMES[i] : "Unknown Fault";
            faultItems.add(new FaultItem(faultName, isFaultActive));
        }
        FaultAdapter adapter = new FaultAdapter(this, faultItems);
        binding.recyclerViewFaults.setLayoutManager(new GridLayoutManager(this, 2));
        binding.recyclerViewFaults.setAdapter(adapter);
    }

    private void setupTemperaturesRecyclerView(JSONArray tempsArray) throws JSONException {
        List<Integer> temperatureList = new ArrayList<>();
        for (int i = 0; i < tempsArray.length(); i++) {
            temperatureList.add(tempsArray.getInt(i));
        }
        TemperatureAdapter adapter = new TemperatureAdapter(temperatureList,
                binding.textViewMax,
                binding.textViewMin,
                binding.textViewDiff);
        binding.recyclerViewTemperatures.setLayoutManager(new GridLayoutManager(this, 3));
        binding.recyclerViewTemperatures.setAdapter(adapter);
    }
    private void setupVoltagesRecyclerView(JSONArray cellsArray) throws JSONException {
        List<Integer> cellVoltageList = new ArrayList<>();
        for (int i = 0; i < cellsArray.length(); i++) {
            cellVoltageList.add(cellsArray.getInt(i));
        }
        CellVoltageAdapter adapter = new CellVoltageAdapter(cellVoltageList, binding.textVoltMax,
                binding.textVoltMin,
                binding.textVoltDiff);
        binding.recyclerViewVoltages.setLayoutManager(new GridLayoutManager(this, 4));
        binding.recyclerViewVoltages.setAdapter(adapter);
    }
}